const { normalizeSkillKey, deduplicateSkills } = require('../utils/skillNormalizer');

/**
 * Performs rule-based skill-gap analysis comparing a user's normalized skills
 * against the required technical & soft skills for a selected career role.
 *
 * Formula:
 *   Skill Coverage (%) = (Number of matched required skills / Total required skills) * 100
 */
function analyzeSkillGap(userSkills = [], requiredSkills = []) {
  const uniqueUserSkills = deduplicateSkills(userSkills);
  const userKeySet = new Set(uniqueUserSkills.map((s) => s.normalized));

  // Build map of raw lowercase keys too so exact matches always succeed
  const userRawSet = new Set(
    uniqueUserSkills.map((s) => s.skill_name.trim().toLowerCase().replace(/\s+/g, ' '))
  );

  // Deduplicate required skills by normalized key + category
  const reqSeen = new Set();
  const normalizedRequired = [];
  for (const r of requiredSkills) {
    const rawName = typeof r === 'string' ? r : r.skill_name;
    const category = typeof r === 'object' && r.skill_category ? r.skill_category : 'technical';
    const key = normalizeSkillKey(rawName);
    if (!key || reqSeen.has(`${category}:${key}`)) continue;
    reqSeen.add(`${category}:${key}`);
    normalizedRequired.push({
      skill_name: rawName,
      skill_category: category,
      normalized: key,
      rawLower: rawName.trim().toLowerCase().replace(/\s+/g, ' '),
    });
  }

  const matchedSkills = [];
  const missingSkills = [];

  for (const req of normalizedRequired) {
    const matched = userKeySet.has(req.normalized) || userRawSet.has(req.rawLower);
    const entry = {
      skill_name: req.skill_name,
      skill_category: req.skill_category,
    };
    if (matched) {
      matchedSkills.push(entry);
    } else {
      missingSkills.push(entry);
    }
  }

  const totalRequired = normalizedRequired.length;
  const matchedCount = matchedSkills.length;
  const skillCoverage = totalRequired > 0 ? Math.round((matchedCount / totalRequired) * 1000) / 10 : 0;

  const techRequired = normalizedRequired.filter((s) => s.skill_category === 'technical');
  const techMatched = matchedSkills.filter((s) => s.skill_category === 'technical');
  const softRequired = normalizedRequired.filter((s) => s.skill_category === 'soft');
  const softMatched = matchedSkills.filter((s) => s.skill_category === 'soft');

  const technicalCoverage =
    techRequired.length > 0 ? Math.round((techMatched.length / techRequired.length) * 1000) / 10 : 0;
  const softCoverage =
    softRequired.length > 0 ? Math.round((softMatched.length / softRequired.length) * 1000) / 10 : 0;

  const missingTechnical = missingSkills.filter((s) => s.skill_category === 'technical');
  const missingSoft = missingSkills.filter((s) => s.skill_category === 'soft');

  // Identify bonus user skills not directly required for this role
  const reqKeySet = new Set(normalizedRequired.map((s) => s.normalized));
  const extraUserSkills = uniqueUserSkills
    .filter((s) => !reqKeySet.has(s.normalized))
    .map((s) => ({ skill_name: s.skill_name, skill_category: s.skill_category }));

  const explanation = buildExplanation({
    skillCoverage,
    matchedCount,
    totalRequired,
    missingTechnical,
    missingSoft,
  });

  return {
    total_required: totalRequired,
    matched_count: matchedCount,
    missing_count: missingSkills.length,
    skill_coverage: skillCoverage,
    technical_coverage: technicalCoverage,
    soft_coverage: softCoverage,
    existing_skills: matchedSkills,
    missing_skills: missingSkills,
    missing_technical_skills: missingTechnical,
    missing_soft_skills: missingSoft,
    extra_user_skills: extraUserSkills,
    user_skills_count: uniqueUserSkills.length,
    explanation,
  };
}

function buildExplanation({ skillCoverage, matchedCount, totalRequired, missingTechnical, missingSoft }) {
  if (totalRequired === 0) {
    return 'No required skills are currently configured for this career role.';
  }
  if (matchedCount === totalRequired) {
    return 'Excellent match! Your profile covers every listed required skill for this role. Focus on portfolio projects, depth, and interview practice.';
  }
  const techList = missingTechnical
    .slice(0, 4)
    .map((s) => s.skill_name)
    .join(', ');
  const softNote =
    missingSoft.length > 0
      ? ` You should also strengthen ${missingSoft.length} soft skill area${missingSoft.length > 1 ? 's' : ''} (${missingSoft
          .map((s) => s.skill_name)
          .join(', ')}).`
      : '';

  if (skillCoverage >= 70) {
    return `Strong foundation (${skillCoverage}% coverage). You already cover ${matchedCount} of ${totalRequired} required skills. Closing gaps in ${techList || 'remaining areas'} will make you highly competitive.${softNote}`;
  }
  if (skillCoverage >= 35) {
    return `Solid starting point (${skillCoverage}% coverage). You match ${matchedCount} of ${totalRequired} required skills. Prioritise learning ${techList || 'the missing core skills'} in your personalised roadmap.${softNote}`;
  }
  return `Early-stage readiness (${skillCoverage}% coverage). You currently cover ${matchedCount} of ${totalRequired} required skills. Your roadmap will begin with strong fundamentals and step-by-step mastery of ${techList || 'core role skills'}.${softNote}`;
}

module.exports = { analyzeSkillGap };
