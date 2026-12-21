const { getDb } = require('../config/database');
const { parsePositiveInt } = require('../utils/validators');
const { loadFullRoadmapForUser } = require('./roadmapController');

function setTaskCompletion(req, res, next, isCompleted) {
  try {
    const taskId = parsePositiveInt(req.params.id);
    if (!taskId) {
      return res.status(400).json({ success: false, message: 'Invalid task ID.' });
    }

    const db = getDb();
    // Verify task belongs to a roadmap owned by the authenticated user
    const taskRow = db
      .prepare(
        `SELECT t.id, t.phase_id, p.roadmap_id, r.user_id
         FROM roadmap_tasks t
         JOIN roadmap_phases p ON p.id = t.phase_id
         JOIN roadmaps r ON r.id = p.roadmap_id
         WHERE t.id = ? AND r.user_id = ?`
      )
      .get(taskId, req.user.id);

    if (!taskRow) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to update it.',
      });
    }

    if (isCompleted) {
      db.prepare("UPDATE roadmap_tasks SET is_completed = 1, completed_at = datetime('now') WHERE id = ?").run(taskId);
    } else {
      db.prepare('UPDATE roadmap_tasks SET is_completed = 0, completed_at = NULL WHERE id = ?').run(taskId);
    }

    const updatedRoadmap = loadFullRoadmapForUser(db, taskRow.roadmap_id, req.user.id);

    return res.json({
      success: true,
      message: isCompleted ? 'Task marked as completed.' : 'Task marked as pending.',
      task_id: taskId,
      is_completed: isCompleted,
      roadmap: updatedRoadmap.roadmap,
      progress: updatedRoadmap.progress,
      phases: updatedRoadmap.phases,
    });
  } catch (err) {
    return next(err);
  }
}

function completeTask(req, res, next) {
  return setTaskCompletion(req, res, next, true);
}

function pendingTask(req, res, next) {
  return setTaskCompletion(req, res, next, false);
}

module.exports = {
  completeTask,
  pendingTask,
};
