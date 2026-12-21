const { getDb, runInTransaction } = require('../config/database');
const { USER_CATEGORIES, sanitizeText } = require('../utils/validators');
const { deduplicateSkills } = require('../utils/skillNormalizer');

function computeProfileCompletion(profile, skills) {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.education_level?.trim()),
    Boolean(profile.department?.trim()),
    Boolean(profile.user_category?.trim()),
    Boolean(profile.current_year?.trim() || profile.graduation_year?.trim()),
    Boolean(profile.interests?.trim()),
    Boolean(profile.preferred_domain?.trim()),
    Boolean(profile.target_career?.trim()),
    Array.isArray(skills) && skills.length > 0,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

function getProfileData(userId) {
  const db = getDb();
  const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(userId);
  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId) || null;
  const skills = db
    .prepare('SELECT id, skill_name, skill_category FROM user_skills WHERE user_id = ? ORDER BY skill_category, skill_name')
    .all(userId);

  return {
    user,
    profile,
    skills,
    technical_skills: skills.filter((s) => s.skill_category === 'technical').map((s) => s.skill_name),
    soft_skills: skills.filter((s) => s.skill_category === 'soft').map((s) => s.skill_name),
    general_skills: skills.filter((s) => s.skill_category === 'general').map((s) => s.skill_name),
    completion: computeProfileCompletion(profile, skills),
  };
}

function getProfile(req, res, next) {
  try {
    const data = getProfileData(req.user.id);
    return res.json({ success: true, ...data });
  } catch (err) {
    return next(err);
  }
}

function normalizeIncomingSkills(body) {
  const combined = [];

  if (Array.isArray(body.technical_skills)) {
    for (const s of body.technical_skills) {
      combined.push({ skill_name: String(s), skill_category: 'technical' });
    }
  }
  if (Array.isArray(body.soft_skills)) {
    for (const s of body.soft_skills) {
      combined.push({ skill_name: String(s), skill_category: 'soft' });
    }
  }
  if (Array.isArray(body.general_skills)) {
    for (const s of body.general_skills) {
      combined.push({ skill_name: String(s), skill_category: 'general' });
    }
  }
  if (Array.isArray(body.skills)) {
    for (const s of body.skills) {
      if (typeof s === 'string') {
        combined.push({ skill_name: s, skill_category: 'technical' });
      } else if (s && typeof s === 'object' && s.skill_name) {
        const cat = ['technical', 'soft', 'general'].includes(s.skill_category)
          ? s.skill_category
          : 'technical';
        combined.push({ skill_name: String(s.skill_name), skill_category: cat });
      }
    }
  }

  return deduplicateSkills(combined);
}

function upsertProfile(req, res, next) {
  try {
    const fullName = sanitizeText(req.body?.name, 120);
    const educationLevel = sanitizeText(req.body?.education_level, 120);
    const department = sanitizeText(req.body?.department, 120);
    const currentYear = sanitizeText(req.body?.current_year, 60);
    const graduationYear = sanitizeText(req.body?.graduation_year, 20);
    const userCategory = sanitizeText(req.body?.user_category, 80);
    const interests = sanitizeText(req.body?.interests, 400);
    const preferredDomain = sanitizeText(req.body?.preferred_domain, 120);
    const targetCareer = sanitizeText(req.body?.target_career, 120);

    if (!educationLevel) {
      return res.status(400).json({ success: false, message: 'Education level is required.' });
    }
    if (!userCategory || !USER_CATEGORIES.includes(userCategory)) {
      return res.status(400).json({
        success: false,
        message: `Please select a valid user category (${USER_CATEGORIES.join(', ')}).`,
      });
    }
    if (!targetCareer) {
      return res.status(400).json({ success: false, message: 'Please select a target career role.' });
    }

    const parsedSkills = normalizeIncomingSkills(req.body || {});
    if (
      req.body?.technical_skills !== undefined ||
      req.body?.soft_skills !== undefined ||
      req.body?.skills !== undefined
    ) {
      if (parsedSkills.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please add at least one skill to your profile for accurate skill-gap analysis.',
        });
      }
    }

    runInTransaction((db) => {
      if (fullName && fullName.length >= 2) {
        db.prepare('UPDATE users SET name = ? WHERE id = ?').run(fullName, req.user.id);
      }

      db.prepare(
        `INSERT INTO profiles
          (user_id, education_level, department, current_year, graduation_year, user_category, interests, preferred_domain, target_career, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(user_id) DO UPDATE SET
          education_level = excluded.education_level,
          department = excluded.department,
          current_year = excluded.current_year,
          graduation_year = excluded.graduation_year,
          user_category = excluded.user_category,
          interests = excluded.interests,
          preferred_domain = excluded.preferred_domain,
          target_career = excluded.target_career,
          updated_at = datetime('now')`
      ).run(
        req.user.id,
        educationLevel,
        department,
        currentYear,
        graduationYear,
        userCategory,
        interests,
        preferredDomain,
        targetCareer
      );

      // Replace skills only if skills array was supplied in payload
      if (
        req.body?.technical_skills !== undefined ||
        req.body?.soft_skills !== undefined ||
        req.body?.general_skills !== undefined ||
        req.body?.skills !== undefined
      ) {
        db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(req.user.id);
        const insertSkill = db.prepare(
          'INSERT OR IGNORE INTO user_skills (user_id, skill_name, skill_category) VALUES (?, ?, ?)'
        );
        for (const s of parsedSkills) {
          insertSkill.run(req.user.id, s.skill_name, s.skill_category);
        }
      }
    });

    const data = getProfileData(req.user.id);
    return res.status(req.method === 'POST' ? 201 : 200).json({
      success: true,
      message: 'Profile saved successfully.',
      ...data,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  upsertProfile,
  getProfileData,
  computeProfileCompletion,
};
