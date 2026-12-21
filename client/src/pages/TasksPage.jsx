import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/ProgressBar';
import RoadmapTask from '../components/RoadmapTask';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function TasksPage() {
  const toast = useToast();
  const [roadmaps, setRoadmaps] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [bundle, setBundle] = useState(null);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [error, setError] = useState('');

  const loadRoadmapTasks = useCallback(async (roadmapId) => {
    if (!roadmapId) return;
    setLoadingTasks(true);
    setError('');
    try {
      const { data } = await api.get(`/roadmaps/${roadmapId}`);
      setBundle(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTasks(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const { data } = await api.get('/roadmaps');
        const list = data.roadmaps || [];
        setRoadmaps(list);
        if (list.length > 0) {
          const firstId = String(list[0].id);
          setSelectedId(firstId);
          await loadRoadmapTasks(firstId);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadRoadmapTasks]);

  const handleToggle = async (task) => {
    setUpdatingTaskId(task.id);
    try {
      const endpoint = task.is_completed
        ? `/tasks/${task.id}/pending`
        : `/tasks/${task.id}/complete`;
      const { data } = await api.put(endpoint);
      setBundle((prev) => ({
        ...prev,
        roadmap: data.roadmap,
        phases: data.phases,
        progress: data.progress,
      }));
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading task tracker..." />;

  if (roadmaps.length === 0) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Task Management</h1>
            <p className="page-desc">Track completed and pending tasks across your generated roadmaps.</p>
          </div>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">
            <CheckSquare size={26} />
          </div>
          <h3>No roadmap tasks yet</h3>
          <p>Generate a career roadmap first to unlock interactive task tracking and phase progress.</p>
          <Link to="/roadmap/generate" className="btn btn-primary">
            <Sparkles size={16} /> Generate Roadmap
          </Link>
        </div>
      </div>
    );
  }

  const allTasks = (bundle?.phases || []).flatMap((phase) =>
    phase.tasks.map((t) => ({ ...t, phaseLabel: `Phase ${phase.phase_order}` }))
  );
  const filteredTasks = allTasks.filter((t) => {
    if (filter === 'completed') return t.is_completed;
    if (filter === 'pending') return !t.is_completed;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Management</h1>
          <p className="page-desc">Mark roadmap tasks completed or pending — every change persists directly in SQLite.</p>
        </div>
      </div>

      <ErrorMessage message={error} />

      <div className="card mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div style={{ flex: '1 1 280px', maxWidth: 460 }}>
            <label className="form-label" htmlFor="task-roadmap-select">
              Select Roadmap
            </label>
            <select
              id="task-roadmap-select"
              className="form-control mt-2"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                loadRoadmapTasks(e.target.value);
              }}
            >
              {roadmaps.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  {rm.title} ({rm.career_name})
                </option>
              ))}
            </select>
          </div>

          <div className="tab-pills" style={{ marginTop: 20 }}>
            <button
              type="button"
              className={`tab-pill ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({allTasks.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${filter === 'pending' ? 'active' : ''}`}
              onClick={() => setFilter('pending')}
            >
              Pending ({allTasks.filter((t) => !t.is_completed).length})
            </button>
            <button
              type="button"
              className={`tab-pill ${filter === 'completed' ? 'active' : ''}`}
              onClick={() => setFilter('completed')}
            >
              Completed ({allTasks.filter((t) => t.is_completed).length})
            </button>
          </div>
        </div>

        {bundle?.roadmap && (
          <ProgressBar
            label="Overall Progress"
            value={bundle.roadmap.overall_progress}
            rightLabel={`${bundle.roadmap.completed_tasks}/${bundle.roadmap.total_tasks} tasks (${bundle.roadmap.overall_progress}%)`}
            size="lg"
            tone="auto"
          />
        )}
      </div>

      {loadingTasks ? (
        <LoadingSpinner text="Loading tasks..." />
      ) : filteredTasks.length === 0 ? (
        <div className="empty-state">
          <h3>No {filter} tasks</h3>
          <p>Switch filter tabs to see tasks in other statuses.</p>
        </div>
      ) : (
        <div className="card">
          {filteredTasks.map((task) => (
            <RoadmapTask
              key={task.id}
              task={task}
              phaseLabel={task.phaseLabel}
              onToggle={handleToggle}
              disabled={updatingTaskId === task.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
