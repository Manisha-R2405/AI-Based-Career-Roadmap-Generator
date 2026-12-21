import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileDown,
  MessageSquareText,
  Trash2,
  Clock,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import api, { downloadRoadmapPdfFile } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/ProgressBar';
import RoadmapPhase from '../components/RoadmapPhase';
import SkillCard from '../components/SkillCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmationDialog from '../components/ConfirmationDialog';

export default function RoadmapDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/roadmaps/${id}`);
      setBundle(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const handleToggleTask = async (task) => {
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

  const handleDownloadPdf = async () => {
    if (!bundle?.roadmap) return;
    setDownloading(true);
    try {
      await downloadRoadmapPdfFile(bundle.roadmap.id, bundle.roadmap.title);
      toast.success('PDF exported successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/roadmaps/${id}`);
      toast.success('Roadmap deleted from your history.');
      navigate('/history');
    } catch (err) {
      toast.error(err.message);
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading roadmap details..." />;
  if (error) {
    return (
      <div>
        <ErrorMessage message={error} onRetry={loadRoadmap} />
        <Link to="/history" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to Roadmap History
        </Link>
      </div>
    );
  }
  if (!bundle) return null;

  const { roadmap, phases } = bundle;
  const createdDate = new Date(roadmap.created_at).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div>
      <div className="mb-3">
        <Link to="/history" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={15} /> Back to Roadmap History
        </Link>
      </div>

      {/* Header Banner */}
      <div className="welcome-banner">
        <div style={{ flex: '1 1 380px' }}>
          <div className="flex flex-wrap gap-2 mb-2">
            <span className="badge" style={{ background: 'rgba(255,255,255,0.16)', color: '#e0e7ff' }}>
              {roadmap.career_name}
            </span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.12)', color: '#cbd5e1' }}>
              <Clock size={12} /> {roadmap.estimated_total_duration}
            </span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.12)', color: '#cbd5e1' }}>
              <Calendar size={12} /> Generated {createdDate}
            </span>
          </div>
          <h1>{roadmap.title}</h1>
          <p>{roadmap.user_stage || roadmap.career_description}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleDownloadPdf}
            disabled={downloading}
          >
            <FileDown size={15} /> {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <Link
            to={`/interview?careerId=${roadmap.career_id}`}
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
          >
            <MessageSquareText size={15} /> Practice Interview
          </Link>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(239,68,68,0.2)', color: '#fecaca' }}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>

      {/* Progress & Coverage Cards */}
      <div className="grid-2 mb-4">
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="card-title flex items-center gap-2">
              <CheckCircle2 size={18} color="var(--success)" /> Overall Roadmap Progress
            </span>
            <span className="badge badge-success">{roadmap.overall_progress}%</span>
          </div>
          <p className="text-sm text-muted mb-3">
            {roadmap.completed_tasks} completed • {roadmap.pending_tasks} remaining out of {roadmap.total_tasks} tasks
          </p>
          <ProgressBar
            value={roadmap.overall_progress}
            size="lg"
            tone="auto"
            rightLabel={`${roadmap.completed_tasks}/${roadmap.total_tasks} tasks`}
          />
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="card-title">Snapshot Skill Coverage</span>
            <span className="badge badge-primary">{roadmap.skill_coverage}%</span>
          </div>
          <p className="text-sm text-muted mb-3">
            Calculated at roadmap generation using normalized comparison with {roadmap.career_name} requirements.
          </p>
          <ProgressBar
            value={roadmap.skill_coverage}
            size="lg"
            tone="primary"
            rightLabel={`${roadmap.skill_coverage}% covered`}
          />
        </div>
      </div>

      {/* Skill Gap Snapshot */}
      <div className="grid-2 mb-4">
        <SkillCard
          title="Existing Skills (Snapshot)"
          subtitle="Skills matched when this roadmap was generated"
          skills={roadmap.existing_skills}
          variant="existing"
          emptyText="No skills matched when generated."
        />
        <SkillCard
          title="Missing Skills (Roadmap Focus)"
          subtitle="Skills targeted throughout the phases below"
          skills={roadmap.missing_skills}
          variant="missing"
          emptyText="No missing required skills at generation time!"
        />
      </div>

      {/* Phases */}
      <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Learning Phases &amp; Interactive Tasks</h2>
        <span className="text-sm text-muted">Click any checkbox to persist progress to SQLite</span>
      </div>

      {phases.map((phase, idx) => (
        <RoadmapPhase
          key={phase.id}
          phase={phase}
          defaultExpanded={idx === 0 || idx === 1}
          onToggleTask={handleToggleTask}
          updatingTaskId={updatingTaskId}
        />
      ))}

      <ConfirmationDialog
        open={confirmOpen}
        title="Delete Roadmap?"
        message={`This will permanently remove "${roadmap.title}" and all its tasks from your private roadmap history.`}
        confirmLabel="Delete Roadmap"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
