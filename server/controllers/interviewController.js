const { getDb, runInTransaction } = require('../config/database');
const { evaluateAnswer, summarizeAttempt } = require('../services/interviewEvaluator');
const { safeJsonParse, parsePositiveInt } = require('../utils/validators');

function getQuestionsByCareer(req, res, next) {
  try {
    const careerId = parsePositiveInt(req.params.careerId);
    if (!careerId) {
      return res.status(400).json({ success: false, message: 'Invalid career ID.' });
    }

    const db = getDb();
    const career = db.prepare('SELECT id, career_name, domain FROM career_roles WHERE id = ?').get(careerId);
    if (!career) {
      return res.status(404).json({ success: false, message: 'Career role not found.' });
    }

    const rows = db
      .prepare(
        `SELECT id, career_id, question, category, difficulty, expected_concepts, sample_tip
         FROM interview_questions
         WHERE career_id = ?
         ORDER BY id ASC`
      )
      .all(careerId);

    const questions = rows.map((row) => ({
      id: row.id,
      career_id: row.career_id,
      question: row.question,
      category: row.category,
      difficulty: row.difficulty,
      expected_concepts_count: safeJsonParse(row.expected_concepts, []).length,
      sample_tip: row.sample_tip,
    }));

    return res.json({
      success: true,
      evaluation_mode: 'rule-based',
      evaluation_note:
        'Answers are evaluated using transparent, deterministic rule-based criteria (completeness, expected concepts, and explanatory clarity) — not an external AI model.',
      career,
      questions,
    });
  } catch (err) {
    return next(err);
  }
}

function submitInterview(req, res, next) {
  try {
    const careerId = parsePositiveInt(req.body?.career_id || req.body?.careerId);
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];

    if (!careerId) {
      return res.status(400).json({ success: false, message: 'Please select a valid career role.' });
    }
    if (answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one answer before submitting.',
      });
    }

    const nonEmptyCount = answers.filter((a) => String(a?.user_answer || a?.answer || '').trim().length > 0).length;
    if (nonEmptyCount === 0) {
      return res.status(400).json({
        success: false,
        message: 'All submitted answers are empty. Please type your responses before evaluating.',
      });
    }

    const db = getDb();
    const career = db.prepare('SELECT id, career_name, domain FROM career_roles WHERE id = ?').get(careerId);
    if (!career) {
      return res.status(404).json({ success: false, message: 'Career role not found.' });
    }

    const questionRows = db
      .prepare('SELECT * FROM interview_questions WHERE career_id = ?')
      .all(careerId);
    const questionMap = new Map(questionRows.map((q) => [q.id, q]));

    const evaluated = [];
    for (const entry of answers) {
      const qId = parsePositiveInt(entry?.question_id || entry?.questionId);
      const qRow = qId ? questionMap.get(qId) : null;
      if (!qRow) continue;

      const userAnswer = String(entry?.user_answer ?? entry?.answer ?? '').trim().slice(0, 4000);
      if (!userAnswer) continue;

      const evaluation = evaluateAnswer(qRow, userAnswer);
      evaluated.push({
        question_id: qRow.id,
        question: qRow.question,
        category: qRow.category,
        difficulty: qRow.difficulty,
        user_answer: userAnswer,
        ...evaluation,
      });
    }

    if (evaluated.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid answers matched questions for the selected career role.',
      });
    }

    const summary = summarizeAttempt(evaluated);

    const attemptId = runInTransaction((conn) => {
      const resAttempt = conn
        .prepare(
          `INSERT INTO interview_attempts
            (user_id, career_id, total_score, max_score, percentage, strengths_json, improvements_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          req.user.id,
          careerId,
          summary.total_score,
          summary.max_score,
          summary.percentage,
          JSON.stringify(summary.strengths),
          JSON.stringify(summary.improvements)
        );
      const newId = Number(resAttempt.lastInsertRowid);

      const insertAnswer = conn.prepare(
        `INSERT INTO interview_answers
          (attempt_id, question_id, user_answer, score, max_score, matched_concepts_json, missed_concepts_json, feedback)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );

      for (const item of evaluated) {
        insertAnswer.run(
          newId,
          item.question_id,
          item.user_answer,
          item.score,
          item.max_score,
          JSON.stringify(item.matched_concepts),
          JSON.stringify(item.missed_concepts),
          item.feedback
        );
      }

      return newId;
    });

    const savedAttempt = db.prepare('SELECT * FROM interview_attempts WHERE id = ?').get(attemptId);

    return res.status(201).json({
      success: true,
      message: 'Interview responses evaluated using rule-based scoring.',
      evaluation_mode: 'rule-based',
      attempt: {
        id: savedAttempt.id,
        career_id: career.id,
        career_name: career.career_name,
        total_score: summary.total_score,
        max_score: summary.max_score,
        percentage: summary.percentage,
        strengths: summary.strengths,
        improvements: summary.improvements,
        created_at: savedAttempt.created_at,
        answers: evaluated,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function getInterviewHistory(req, res, next) {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT
           a.id, a.career_id, a.total_score, a.max_score, a.percentage,
           a.strengths_json, a.improvements_json, a.created_at,
           c.career_name, c.domain,
           COUNT(ans.id) AS answered_count
         FROM interview_attempts a
         JOIN career_roles c ON c.id = a.career_id
         LEFT JOIN interview_answers ans ON ans.attempt_id = a.id
         WHERE a.user_id = ?
         GROUP BY a.id
         ORDER BY a.created_at DESC, a.id DESC`
      )
      .all(req.user.id);

    const history = rows.map((r) => ({
      id: r.id,
      career_id: r.career_id,
      career_name: r.career_name,
      domain: r.domain,
      total_score: r.total_score,
      max_score: r.max_score,
      percentage: r.percentage,
      answered_count: Number(r.answered_count) || 0,
      strengths: safeJsonParse(r.strengths_json, []),
      improvements: safeJsonParse(r.improvements_json, []),
      created_at: r.created_at,
    }));

    return res.json({
      success: true,
      count: history.length,
      history,
    });
  } catch (err) {
    return next(err);
  }
}

function getInterviewAttemptById(req, res, next) {
  try {
    const attemptId = parsePositiveInt(req.params.attemptId);
    if (!attemptId) {
      return res.status(400).json({ success: false, message: 'Invalid attempt ID.' });
    }

    const db = getDb();
    const attemptRow = db
      .prepare(
        `SELECT a.*, c.career_name, c.domain
         FROM interview_attempts a
         JOIN career_roles c ON c.id = a.career_id
         WHERE a.id = ? AND a.user_id = ?`
      )
      .get(attemptId, req.user.id);

    if (!attemptRow) {
      return res.status(404).json({
        success: false,
        message: 'Interview attempt not found or you do not have permission to view it.',
      });
    }

    const answerRows = db
      .prepare(
        `SELECT ans.*, q.question, q.category, q.difficulty
         FROM interview_answers ans
         JOIN interview_questions q ON q.id = ans.question_id
         WHERE ans.attempt_id = ?
         ORDER BY ans.id ASC`
      )
      .all(attemptId);

    return res.json({
      success: true,
      evaluation_mode: 'rule-based',
      attempt: {
        id: attemptRow.id,
        career_id: attemptRow.career_id,
        career_name: attemptRow.career_name,
        domain: attemptRow.domain,
        total_score: attemptRow.total_score,
        max_score: attemptRow.max_score,
        percentage: attemptRow.percentage,
        strengths: safeJsonParse(attemptRow.strengths_json, []),
        improvements: safeJsonParse(attemptRow.improvements_json, []),
        created_at: attemptRow.created_at,
        answers: answerRows.map((a) => ({
          id: a.id,
          question_id: a.question_id,
          question: a.question,
          category: a.category,
          difficulty: a.difficulty,
          user_answer: a.user_answer,
          score: a.score,
          max_score: a.max_score,
          matched_concepts: safeJsonParse(a.matched_concepts_json, []),
          missed_concepts: safeJsonParse(a.missed_concepts_json, []),
          feedback: a.feedback,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getQuestionsByCareer,
  submitInterview,
  getInterviewHistory,
  getInterviewAttemptById,
};
