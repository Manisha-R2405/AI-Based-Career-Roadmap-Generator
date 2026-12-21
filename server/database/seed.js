const bcrypt = require('bcryptjs');
const { initializeDatabase } = require('./init');
const { runInTransaction } = require('../config/database');
const { CAREERS } = require('./seedData');

function seedDatabase({ includeDemoUser = true } = {}) {
  const db = initializeDatabase();

  const stats = runInTransaction((conn) => {
    const insertCareer = conn.prepare(`
      INSERT INTO career_roles (career_name, domain, description, responsibilities, learning_areas)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(career_name) DO UPDATE SET
        domain = excluded.domain,
        description = excluded.description,
        responsibilities = excluded.responsibilities,
        learning_areas = excluded.learning_areas
    `);

    const getCareerByName = conn.prepare(`SELECT id FROM career_roles WHERE career_name = ?`);
    const insertSkill = conn.prepare(`
      INSERT OR IGNORE INTO career_skills (career_id, skill_name, skill_category)
      VALUES (?, ?, ?)
    `);
    const countQuestions = conn.prepare(
      `SELECT COUNT(*) AS count FROM interview_questions WHERE career_id = ?`
    );
    const insertQuestion = conn.prepare(`
      INSERT INTO interview_questions (career_id, question, category, difficulty, expected_concepts, sample_tip)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    let skillsAdded = 0;
    let questionsAdded = 0;

    for (const career of CAREERS) {
      insertCareer.run(
        career.career_name,
        career.domain,
        career.description,
        JSON.stringify(career.responsibilities),
        JSON.stringify(career.learning_areas)
      );

      const roleRow = getCareerByName.get(career.career_name);
      const careerId = roleRow.id;

      for (const skill of career.technical_skills) {
        const res = insertSkill.run(careerId, skill, 'technical');
        skillsAdded += res.changes;
      }
      for (const skill of career.soft_skills) {
        const res = insertSkill.run(careerId, skill, 'soft');
        skillsAdded += res.changes;
      }

      // Only seed questions for a career if it has none yet (idempotent re-runs)
      const qCount = countQuestions.get(careerId).count;
      if (qCount === 0) {
        for (const q of career.questions) {
          insertQuestion.run(
            careerId,
            q.question,
            q.category,
            q.difficulty,
            JSON.stringify(q.expected_concepts),
            q.sample_tip || ''
          );
          questionsAdded += 1;
        }
      }
    }

    // Optional clean demo account for quick exploration/testing (credentials documented in README)
    let demoCreated = false;
    if (includeDemoUser) {
      const existingDemo = conn
        .prepare(`SELECT id FROM users WHERE email = ?`)
        .get('demo@careerroadmap.local');

      if (!existingDemo) {
        const hash = bcrypt.hashSync('Demo@1234', 10);
        const userRes = conn
          .prepare(`INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)`)
          .run('Demo Learner', 'demo@careerroadmap.local', hash);
        const demoUserId = Number(userRes.lastInsertRowid);

        conn
          .prepare(
            `INSERT INTO profiles (user_id, education_level, department, current_year, graduation_year, user_category, interests, preferred_domain, target_career)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            demoUserId,
            'B.Tech / Bachelor of Technology',
            'Computer Science and Engineering',
            '3rd Year',
            '2027',
            'Undergraduate student',
            'Data Analytics, Machine Learning, Web Dashboards',
            'Data & Analytics',
            'Data Scientist'
          );

        const insertUserSkill = conn.prepare(
          `INSERT OR IGNORE INTO user_skills (user_id, skill_name, skill_category) VALUES (?, ?, ?)`
        );
        insertUserSkill.run(demoUserId, 'Python', 'technical');
        insertUserSkill.run(demoUserId, 'Excel', 'technical');
        insertUserSkill.run(demoUserId, 'Communication', 'soft');
        demoCreated = true;
      }
    }

    return {
      careersTotal: CAREERS.length,
      skillsAdded,
      questionsAdded,
      demoCreated,
    };
  });

  return stats;
}

if (require.main === module) {
  const stats = seedDatabase();
  console.log('Database seeding completed:', stats);
}

module.exports = { seedDatabase };
