const { getDb } = require('../config/database');
const { safeJsonParse, parsePositiveInt } = require('../utils/validators');

function formatCareerRow(row, skills = []) {
  const technicalSkills = skills
    .filter((s) => s.skill_category === 'technical')
    .map((s) => s.skill_name);
  const softSkills = skills
    .filter((s) => s.skill_category === 'soft')
    .map((s) => s.skill_name);

  return {
    id: row.id,
    career_name: row.career_name,
    domain: row.domain,
    description: row.description,
    responsibilities: safeJsonParse(row.responsibilities, []),
    learning_areas: safeJsonParse(row.learning_areas, []),
    technical_skills: technicalSkills,
    soft_skills: softSkills,
    required_skills: skills.map((s) => ({
      id: s.id,
      skill_name: s.skill_name,
      skill_category: s.skill_category,
    })),
    total_skills: skills.length,
  };
}

function listCareers(req, res, next) {
  try {
    const db = getDb();
    const search = String(req.query.search || '').trim().toLowerCase();
    const domain = String(req.query.domain || '').trim();

    const roles = db.prepare('SELECT * FROM career_roles ORDER BY career_name ASC').all();
    const allSkills = db.prepare('SELECT * FROM career_skills ORDER BY skill_category, skill_name').all();
    const questionCounts = db
      .prepare('SELECT career_id, COUNT(*) AS count FROM interview_questions GROUP BY career_id')
      .all();

    const qCountMap = new Map(questionCounts.map((r) => [r.career_id, r.count]));
    const skillsByCareer = new Map();
    for (const skill of allSkills) {
      if (!skillsByCareer.has(skill.career_id)) {
        skillsByCareer.set(skill.career_id, []);
      }
      skillsByCareer.get(skill.career_id).push(skill);
    }

    let careers = roles.map((row) => ({
      ...formatCareerRow(row, skillsByCareer.get(row.id) || []),
      interview_question_count: qCountMap.get(row.id) || 0,
    }));

    if (domain && domain !== 'All') {
      careers = careers.filter((c) => c.domain === domain);
    }
    if (search) {
      careers = careers.filter(
        (c) =>
          c.career_name.toLowerCase().includes(search) ||
          c.description.toLowerCase().includes(search) ||
          c.technical_skills.some((s) => s.toLowerCase().includes(search))
      );
    }

    const domains = [...new Set(roles.map((r) => r.domain))].sort();

    return res.json({
      success: true,
      count: careers.length,
      domains,
      careers,
    });
  } catch (err) {
    return next(err);
  }
}

function getCareerById(req, res, next) {
  try {
    const careerId = parsePositiveInt(req.params.id);
    if (!careerId) {
      return res.status(400).json({ success: false, message: 'Invalid career ID.' });
    }

    const db = getDb();
    const row = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(careerId);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Career role not found.' });
    }

    const skills = db
      .prepare('SELECT * FROM career_skills WHERE career_id = ? ORDER BY skill_category, skill_name')
      .all(careerId);
    const questionCount = db
      .prepare('SELECT COUNT(*) AS count FROM interview_questions WHERE career_id = ?')
      .get(careerId).count;

    return res.json({
      success: true,
      career: {
        ...formatCareerRow(row, skills),
        interview_question_count: questionCount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCareers,
  getCareerById,
};
