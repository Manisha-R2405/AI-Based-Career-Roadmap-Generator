const { safeJsonParse } = require('../utils/validators');

const STRUCTURE_INDICATORS = [
  'for example',
  'example',
  'because',
  'therefore',
  'however',
  'first',
  'second',
  'finally',
  'step',
  'trade-off',
  'tradeoff',
  'advantage',
  'disadvantage',
  'instead',
  'whereas',
  'such as',
  'in practice',
  'ensure',
  'prevents',
  'improves',
  'reduces',
  'used to',
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function conceptMatches(normalizedAnswer, concept) {
  const target = String(concept || '').trim().toLowerCase();
  if (!target) return false;

  // Direct phrase match
  if (normalizedAnswer.includes(target)) return true;

  // Handle hyphen / slash variations (e.g., "re-render" vs "rerender", "ci/cd" vs "ci cd")
  const relaxedTarget = target.replace(/[-/]/g, ' ');
  const relaxedAnswer = normalizedAnswer.replace(/[-/]/g, ' ');
  if (relaxedAnswer.includes(relaxedTarget)) return true;

  // Simple stem match for single words >= 5 chars (e.g., "normalization" / "normalized")
  const words = relaxedTarget.split(/\s+/).filter(Boolean);
  if (words.length === 1 && words[0].length >= 5) {
    const stem = words[0].slice(0, Math.max(4, Math.floor(words[0].length * 0.72)));
    const stemRegex = new RegExp(`\\b${escapeRegex(stem)}\\w*`, 'i');
    return stemRegex.test(relaxedAnswer);
  }

  // Multi-word partial phrase match (all content words >= 3 chars appear)
  const significantWords = words.filter((w) => w.length >= 3);
  if (significantWords.length >= 2) {
    return significantWords.every((w) => relaxedAnswer.includes(w));
  }

  return false;
}

/**
 * Transparent rule-based answer evaluation (max 10 points per question).
 * Scoring breakdown:
 *   - Length & completeness: 0–2 points
 *   - Expected concept coverage: 0–6 points
 *   - Clarity, structure & examples: 0–2 points
 */
function evaluateAnswer(questionRow, rawAnswer) {
  const answer = String(rawAnswer || '').trim();
  const maxScore = 10;
  const expectedConcepts = safeJsonParse(questionRow.expected_concepts, []);

  if (!answer) {
    return {
      score: 0,
      max_score: maxScore,
      matched_concepts: [],
      missed_concepts: expectedConcepts,
      breakdown: { completeness: 0, concepts: 0, structure: 0 },
      feedback: 'No answer was submitted. Provide a clear explanation covering the key concepts listed below.',
    };
  }

  const normalizedAnswer = answer.toLowerCase().replace(/\s+/g, ' ');
  const wordCount = normalizedAnswer.split(' ').filter(Boolean).length;

  // 1. Completeness (0–2 pts)
  let completeness = 0;
  if (wordCount >= 30) completeness = 2;
  else if (wordCount >= 18) completeness = 1.5;
  else if (wordCount >= 10) completeness = 1;
  else if (wordCount >= 4) completeness = 0.5;

  // 2. Expected concept coverage (0–6 pts)
  const matched = [];
  const missed = [];
  for (const concept of expectedConcepts) {
    if (conceptMatches(normalizedAnswer, concept)) {
      matched.push(concept);
    } else {
      missed.push(concept);
    }
  }

  const conceptRatio = expectedConcepts.length > 0 ? matched.length / expectedConcepts.length : 0.5;
  const conceptPoints = Math.round(conceptRatio * 6 * 10) / 10;

  // 3. Clarity, structure & practical reasoning (0–2 pts)
  const sentenceCount = answer.split(/[.!?\n]+/).filter((s) => s.trim().length > 5).length;
  const indicatorHits = STRUCTURE_INDICATORS.filter((term) => normalizedAnswer.includes(term)).length;
  let structure = 0;
  if (sentenceCount >= 2) structure += 0.5;
  if (sentenceCount >= 3 || answer.includes('\n')) structure += 0.5;
  if (indicatorHits >= 1) structure += 0.5;
  if (indicatorHits >= 2) structure += 0.5;
  structure = Math.min(2, structure);

  // Guardrail: very short keyword dumps should not score artificially high
  let totalScore = completeness + conceptPoints + structure;
  if (wordCount < 6) {
    totalScore = Math.min(totalScore, 2.5);
  }
  totalScore = Math.min(maxScore, Math.round(totalScore * 10) / 10);

  // Build constructive transparent feedback
  const parts = [];
  if (totalScore >= 8) {
    parts.push('Strong answer! You covered the core concepts clearly and structured your explanation well.');
  } else if (totalScore >= 5.5) {
    parts.push('Good attempt with solid relevance. Adding a bit more depth on the missed concepts will raise your score.');
  } else if (totalScore >= 3) {
    parts.push('Partial answer. You touched on a few points, but key technical details or practical examples are missing.');
  } else {
    parts.push('Needs improvement. Expand your response with clear definitions, reasoning, and an example.');
  }

  if (missed.length > 0) {
    parts.push(`Consider incorporating: ${missed.slice(0, 4).join(', ')}.`);
  }
  if (wordCount < 18) {
    parts.push('Aim for 2–4 well-structured sentences (30+ words) for complete interview answers.');
  } else if (indicatorHits === 0) {
    parts.push('Try using connectors like "for example", "because", or "trade-off" to make your reasoning clearer.');
  }

  return {
    score: totalScore,
    max_score: maxScore,
    matched_concepts: matched,
    missed_concepts: missed,
    breakdown: { completeness, concepts: conceptPoints, structure },
    feedback: parts.join(' '),
  };
}

function summarizeAttempt(evaluatedItems) {
  const totalScore =
    Math.round(evaluatedItems.reduce((sum, item) => sum + item.score, 0) * 10) / 10;
  const maxScore = evaluatedItems.reduce((sum, item) => sum + item.max_score, 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;

  const strengths = [];
  const improvements = [];

  for (const item of evaluatedItems) {
    if (item.score >= 7) {
      strengths.push(`${item.category} (${item.difficulty}): scored ${item.score}/10`);
    } else if (item.missed_concepts.length > 0) {
      improvements.push(
        `Review ${item.category} topic — missed concepts: ${item.missed_concepts.slice(0, 3).join(', ')}`
      );
    } else {
      improvements.push(`Expand depth and examples for ${item.category} questions`);
    }
  }

  if (strengths.length === 0) {
    strengths.push('Completed a structured practice attempt — review the feedback below to strengthen core points.');
  }
  if (improvements.length === 0) {
    improvements.push('Maintain consistency by practicing harder scenario and system-level questions.');
  }

  return {
    total_score: totalScore,
    max_score: maxScore,
    percentage,
    strengths: strengths.slice(0, 5),
    improvements: improvements.slice(0, 5),
  };
}

module.exports = {
  evaluateAnswer,
  summarizeAttempt,
};
