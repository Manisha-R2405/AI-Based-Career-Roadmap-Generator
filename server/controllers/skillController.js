const { getDb } = require('../config/database');
const { analyzeSkillGap } = require('../services/skillGapService');
const { parsePositiveInt } = require('../utils/validators');

function resolveCareer(db, { careerId, careerName, userId }) {
  if (careerId) {
    const parsed = parsePositiveInt(careerId);
    if (!parsed) return null;
    return db.prepare('SELECT * FROM career_roles WHERE id = ?').get(parsed);
  }
  if (careerName) {
    return db
      .prepare('SELECT * FROM career_roles WHERE lower(career_name) = lower(?)')
      .get(String(careerName).trim());
  }
  if (userId) {
    const profile = db.prepare('SELECT target_career FROM profiles WHERE user_id = ?').get(userId);
    if (profile?.target_career) {
      return db
        .prepare('SELECT * FROM career_roles WHERE lower(career_name) = lower(?)')
        .get(profile.target_career.trim());
    }
  }
  return null;
}

function analyzeSkills(req, res, next) {
  try {
    const db = getDb();
    const career = resolveCareer(db, {
      careerId: req.body?.career_id || req.body?.careerId,
      careerName: req.body?.career_name || req.body?.careerName,
      userId: req.user.id,
    });

    if (!career) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid target career role to run skill-gap analysis.',
      });
    }

    // Use provided override skills if supplied, otherwise load persisted profile skills
    let userSkills = [];
    if (Array.isArray(req.body?.skills)) {
      userSkills = req.body.skills.map((s) =>
        typeof s === 'string' ? { skill_name: s, skill_category: 'technical' } : s
      );
    } else {
      userSkills = db
        .prepare('SELECT skill_name, skill_category FROM user_skills WHERE user_id = ?')
        .all(req.user.id);
    }

    const requiredSkills = db
      .prepare('SELECT skill_name, skill_category FROM career_skills WHERE career_id = ? ORDER BY skill_category, skill_name')
      .all(career.id);

    const analysis = analyzeSkillGap(userSkills, requiredSkills);

    return res.json({
      success: true,
      career: {
        id: career.id,
        career_name: career.career_name,
        domain: career.domain,
        description: career.description,
      },
      analysis,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  analyzeSkills,
  resolveCareer,
};
