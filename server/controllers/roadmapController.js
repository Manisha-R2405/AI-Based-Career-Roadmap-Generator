const { getDb, runInTransaction } = require('../config/database');
const { analyzeSkillGap } = require('../services/skillGapService');
const { generatePersonalizedRoadmap } = require('../services/roadmapGenerator');
const { generateRoadmapPdf } = require('../services/pdfService');
const { resolveCareer } = require('./skillController');
const { safeJsonParse, parsePositiveInt } = require('../utils/validators');

function computeProgress(phases) {
  let totalTasks = 0;
  let completedTasks = 0;

  const enrichedPhases = phases.map((p) => {
    const tasks = p.tasks || [];
    const pTotal = tasks.length;
    const pDone = tasks.filter((t) => Boolean(t.is_completed)).length;
    totalTasks += pTotal;
    completedTasks += pDone;
    return {
      ...p,
      objectives: safeJsonParse(p.objectives_json, p.objectives || []),
      recommended_skills: safeJsonParse(p.recommended_skills_json, p.recommended_skills || []),
      total_tasks: pTotal,
      completed_tasks: pDone,
      pending_tasks: pTotal - pDone,
      completion_percentage: pTotal > 0 ? Math.round((pDone / pTotal) * 1000) / 10 : 0,
      tasks: tasks.map((t) => ({
        ...t,
        is_completed: Boolean(t.is_completed),
      })),
    };
  });

  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 1000) / 10 : 0;

  return {
    phases: enrichedPhases,
    progress: {
      total_tasks: totalTasks,
      completed_tasks: completedTasks,
      pending_tasks: totalTasks - completedTasks,
      overall_progress: overallProgress,
    },
  };
}

function loadFullRoadmapForUser(db, roadmapId, userId) {
  const roadmapRow = db
    .prepare(
      `SELECT r.*, c.career_name, c.domain AS career_domain, c.description AS career_description
       FROM roadmaps r
       JOIN career_roles c ON c.id = r.career_id
       WHERE r.id = ? AND r.user_id = ?`
    )
    .get(roadmapId, userId);

  if (!roadmapRow) return null;

  const phaseRows = db
    .prepare('SELECT * FROM roadmap_phases WHERE roadmap_id = ? ORDER BY phase_order ASC')
    .all(roadmapId);

  const taskStmt = db.prepare('SELECT * FROM roadmap_tasks WHERE phase_id = ? ORDER BY id ASC');
  const rawPhases = phaseRows.map((p) => ({
    ...p,
    tasks: taskStmt.all(p.id),
  }));

  const { phases, progress } = computeProgress(rawPhases);

  const roadmap = {
    id: roadmapRow.id,
    user_id: roadmapRow.user_id,
    career_id: roadmapRow.career_id,
    career_name: roadmapRow.career_name,
    career_domain: roadmapRow.career_domain,
    career_description: roadmapRow.career_description,
    title: roadmapRow.title,
    user_stage: roadmapRow.user_stage,
    skill_coverage: roadmapRow.skill_coverage,
    existing_skills: safeJsonParse(roadmapRow.existing_skills_json, []),
    missing_skills: safeJsonParse(roadmapRow.missing_skills_json, []),
    estimated_total_duration: roadmapRow.estimated_total_duration,
    created_at: roadmapRow.created_at,
    ...progress,
  };

  return { roadmap, phases, progress };
}

function generateRoadmap(req, res, next) {
  try {
    const db = getDb();
    const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
    if (!profile) {
      return res.status(400).json({
        success: false,
        message: 'Please complete your profile before generating a personalised roadmap.',
      });
    }

    const career = resolveCareer(db, {
      careerId: req.body?.career_id || req.body?.careerId,
      careerName: req.body?.career_name || req.body?.careerName,
      userId: req.user.id,
    });

    if (!career) {
      return res.status(400).json({
        success: false,
        message: 'Invalid career selection. Please choose one of the available career roles.',
      });
    }

    const userSkills = db
      .prepare('SELECT skill_name, skill_category FROM user_skills WHERE user_id = ?')
      .all(req.user.id);

    const requiredSkills = db
      .prepare('SELECT skill_name, skill_category FROM career_skills WHERE career_id = ? ORDER BY skill_category, skill_name')
      .all(career.id);

    const skillAnalysis = analyzeSkillGap(userSkills, requiredSkills);

    // Allow optional custom stage override during generation without mutating profile silently
    const generationProfile = {
      ...profile,
      ...(req.body?.user_category ? { user_category: req.body.user_category } : {}),
      ...(req.body?.current_year ? { current_year: req.body.current_year } : {}),
      ...(req.body?.interests !== undefined ? { interests: req.body.interests } : {}),
    };

    const generated = generatePersonalizedRoadmap({
      user: req.user,
      profile: generationProfile,
      career,
      skillAnalysis,
    });

    const newRoadmapId = runInTransaction((conn) => {
      const insertRoadmap = conn.prepare(`
        INSERT INTO roadmaps
          (user_id, career_id, title, user_stage, existing_skills_json, missing_skills_json, skill_coverage, estimated_total_duration)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const resRoadmap = insertRoadmap.run(
        req.user.id,
        career.id,
        generated.title,
        generated.user_stage,
        JSON.stringify(skillAnalysis.existing_skills),
        JSON.stringify(skillAnalysis.missing_skills),
        skillAnalysis.skill_coverage,
        generated.estimated_total_duration
      );
      const roadmapId = Number(resRoadmap.lastInsertRowid);

      const insertPhase = conn.prepare(`
        INSERT INTO roadmap_phases
          (roadmap_id, phase_title, description, objectives_json, recommended_skills_json, estimated_duration, phase_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      const insertTask = conn.prepare(`
        INSERT INTO roadmap_tasks (phase_id, task_title, task_description, is_completed)
        VALUES (?, ?, ?, 0)
      `);

      for (const phase of generated.phases) {
        const resPhase = insertPhase.run(
          roadmapId,
          phase.phase_title,
          phase.description,
          JSON.stringify(phase.objectives || []),
          JSON.stringify(phase.recommended_skills || []),
          phase.estimated_duration,
          phase.phase_order
        );
        const phaseId = Number(resPhase.lastInsertRowid);

        for (const task of phase.tasks) {
          insertTask.run(phaseId, task.title, task.description || '');
        }
      }

      // Sync target_career on profile if user generated roadmap for a new career
      if (profile.target_career !== career.career_name) {
        conn
          .prepare("UPDATE profiles SET target_career = ?, updated_at = datetime('now') WHERE user_id = ?")
          .run(career.career_name, req.user.id);
      }

      return roadmapId;
    });

    const fullData = loadFullRoadmapForUser(db, newRoadmapId, req.user.id);

    return res.status(201).json({
      success: true,
      message: 'Personalised career roadmap generated and saved.',
      ...fullData,
      analysis: skillAnalysis,
    });
  } catch (err) {
    return next(err);
  }
}

function listRoadmaps(req, res, next) {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT
           r.id, r.career_id, r.title, r.user_stage, r.skill_coverage, r.estimated_total_duration, r.created_at,
           r.existing_skills_json, r.missing_skills_json,
           c.career_name, c.domain AS career_domain,
           COUNT(t.id) AS total_tasks,
           COALESCE(SUM(CASE WHEN t.is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed_tasks
         FROM roadmaps r
         JOIN career_roles c ON c.id = r.career_id
         LEFT JOIN roadmap_phases p ON p.roadmap_id = r.id
         LEFT JOIN roadmap_tasks t ON t.phase_id = p.id
         WHERE r.user_id = ?
         GROUP BY r.id
         ORDER BY r.created_at DESC, r.id DESC`
      )
      .all(req.user.id);

    const roadmaps = rows.map((row) => {
      const total = Number(row.total_tasks) || 0;
      const done = Number(row.completed_tasks) || 0;
      return {
        id: row.id,
        career_id: row.career_id,
        career_name: row.career_name,
        career_domain: row.career_domain,
        title: row.title,
        user_stage: row.user_stage,
        skill_coverage: row.skill_coverage,
        estimated_total_duration: row.estimated_total_duration,
        existing_skills: safeJsonParse(row.existing_skills_json, []),
        missing_skills: safeJsonParse(row.missing_skills_json, []),
        total_tasks: total,
        completed_tasks: done,
        pending_tasks: total - done,
        overall_progress: total > 0 ? Math.round((done / total) * 1000) / 10 : 0,
        created_at: row.created_at,
      };
    });

    return res.json({
      success: true,
      count: roadmaps.length,
      roadmaps,
    });
  } catch (err) {
    return next(err);
  }
}

function getRoadmapById(req, res, next) {
  try {
    const roadmapId = parsePositiveInt(req.params.id);
    if (!roadmapId) {
      return res.status(400).json({ success: false, message: 'Invalid roadmap ID.' });
    }

    const db = getDb();
    const fullData = loadFullRoadmapForUser(db, roadmapId, req.user.id);
    if (!fullData) {
      return res.status(404).json({
        success: false,
        message: 'Roadmap not found or you do not have permission to view it.',
      });
    }

    return res.json({
      success: true,
      ...fullData,
    });
  } catch (err) {
    return next(err);
  }
}

function deleteRoadmap(req, res, next) {
  try {
    const roadmapId = parsePositiveInt(req.params.id);
    if (!roadmapId) {
      return res.status(400).json({ success: false, message: 'Invalid roadmap ID.' });
    }

    const db = getDb();
    const result = db
      .prepare('DELETE FROM roadmaps WHERE id = ? AND user_id = ?')
      .run(roadmapId, req.user.id);

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Roadmap not found or you do not have permission to delete it.',
      });
    }

    return res.json({
      success: true,
      message: 'Roadmap deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

function downloadRoadmapPdf(req, res, next) {
  try {
    const roadmapId = parsePositiveInt(req.params.id);
    if (!roadmapId) {
      return res.status(400).json({ success: false, message: 'Invalid roadmap ID.' });
    }

    const db = getDb();
    const fullData = loadFullRoadmapForUser(db, roadmapId, req.user.id);
    if (!fullData) {
      return res.status(404).json({
        success: false,
        message: 'Roadmap not found or you do not have permission to export it.',
      });
    }

    const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
    const career = db.prepare('SELECT * FROM career_roles WHERE id = ?').get(fullData.roadmap.career_id);

    generateRoadmapPdf(res, {
      roadmap: fullData.roadmap,
      user: req.user,
      profile,
      career,
      phases: fullData.phases,
      progress: fullData.progress,
    });
    return undefined;
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  generateRoadmap,
  listRoadmaps,
  getRoadmapById,
  deleteRoadmap,
  downloadRoadmapPdf,
  loadFullRoadmapForUser,
};
