const { getDb } = require('../config/database');
const { getProfileData } = require('./profileController');
const { loadFullRoadmapForUser } = require('./roadmapController');
const { analyzeSkillGap } = require('../services/skillGapService');
const { safeJsonParse } = require('../utils/validators');

function getDashboardSummary(req, res, next) {
  try {
    const db = getDb();
    const profileBundle = getProfileData(req.user.id);

    // Latest roadmap for the authenticated user
    const latestRow = db
      .prepare('SELECT id FROM roadmaps WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1')
      .get(req.user.id);

    const currentRoadmapBundle = latestRow
      ? loadFullRoadmapForUser(db, latestRow.id, req.user.id)
      : null;

    // Recent roadmap history
    const historyRows = db
      .prepare(
        `SELECT
           r.id, r.career_id, r.title, r.skill_coverage, r.estimated_total_duration, r.created_at,
           c.career_name,
           COUNT(t.id) AS total_tasks,
           COALESCE(SUM(CASE WHEN t.is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed_tasks
         FROM roadmaps r
         JOIN career_roles c ON c.id = r.career_id
         LEFT JOIN roadmap_phases p ON p.roadmap_id = r.id
         LEFT JOIN roadmap_tasks t ON t.phase_id = p.id
         WHERE r.user_id = ?
         GROUP BY r.id
         ORDER BY r.created_at DESC, r.id DESC
         LIMIT 5`
      )
      .all(req.user.id);

    const recentRoadmaps = historyRows.map((row) => {
      const total = Number(row.total_tasks) || 0;
      const done = Number(row.completed_tasks) || 0;
      return {
        id: row.id,
        career_id: row.career_id,
        career_name: row.career_name,
        title: row.title,
        skill_coverage: row.skill_coverage,
        estimated_total_duration: row.estimated_total_duration,
        total_tasks: total,
        completed_tasks: done,
        pending_tasks: total - done,
        overall_progress: total > 0 ? Math.round((done / total) * 1000) / 10 : 0,
        created_at: row.created_at,
      };
    });

    const totalRoadmaps = db
      .prepare('SELECT COUNT(*) AS count FROM roadmaps WHERE user_id = ?')
      .get(req.user.id).count;

    // Live skill-gap snapshot against target career in profile
    let liveSkillAnalysis = null;
    let targetCareerObj = null;
    if (profileBundle.profile?.target_career) {
      targetCareerObj = db
        .prepare('SELECT id, career_name, domain, description FROM career_roles WHERE lower(career_name) = lower(?)')
        .get(profileBundle.profile.target_career.trim());

      if (targetCareerObj) {
        const reqSkills = db
          .prepare('SELECT skill_name, skill_category FROM career_skills WHERE career_id = ?')
          .all(targetCareerObj.id);
        liveSkillAnalysis = analyzeSkillGap(profileBundle.skills, reqSkills);
      }
    }

    // Interview attempts summary
    const interviewStats = db
      .prepare(
        `SELECT COUNT(*) AS attempts, COALESCE(AVG(percentage), 0) AS avg_score, COALESCE(MAX(percentage), 0) AS best_score
         FROM interview_attempts WHERE user_id = ?`
      )
      .get(req.user.id);

    const latestAttempt = db
      .prepare(
        `SELECT a.id, a.percentage, a.total_score, a.max_score, a.created_at, c.career_name
         FROM interview_attempts a
         JOIN career_roles c ON c.id = a.career_id
         WHERE a.user_id = ?
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT 1`
      )
      .get(req.user.id);

    return res.json({
      success: true,
      user: profileBundle.user,
      profile: profileBundle.profile,
      profile_completion: profileBundle.completion,
      user_skills: profileBundle.skills,
      target_career: targetCareerObj,
      skill_analysis: liveSkillAnalysis,
      total_roadmaps: totalRoadmaps,
      current_roadmap: currentRoadmapBundle ? currentRoadmapBundle.roadmap : null,
      current_phases: currentRoadmapBundle ? currentRoadmapBundle.phases : [],
      recent_roadmaps: recentRoadmaps,
      interview_summary: {
        total_attempts: Number(interviewStats.attempts) || 0,
        average_score: Math.round((Number(interviewStats.avg_score) || 0) * 10) / 10,
        best_score: Math.round((Number(interviewStats.best_score) || 0) * 10) / 10,
        latest_attempt: latestAttempt || null,
      },
      // Also surface saved career snapshot count if no profile career set
      fallback_existing_skills:
        !liveSkillAnalysis && currentRoadmapBundle
          ? safeJsonParse(JSON.stringify(currentRoadmapBundle.roadmap.existing_skills), [])
          : [],
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboardSummary };
