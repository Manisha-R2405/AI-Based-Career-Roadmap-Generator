import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History, Sparkles, FileDown, Trash2, ArrowRight } from 'lucide-react';
import api, { downloadRoadmapPdfFile } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/ProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmationDialog from '../components/ConfirmationDialog';

export default function RoadmapHistoryPage() {
  const toast = useToast();
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/roadmaps');
      setRoadmaps(data.roadmaps || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDownload = async (rm) => {
    setDownloadingId(rm.id);
    try {
      await downloadRoadmapPdfFile(rm.id, rm.title);
      toast.success('PDF downloaded successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/roadmaps/${deleteTarget.id}`);
      setRoadmaps((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      toast.success('Roadmap removed from history.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading your roadmap history..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Roadmap History</h1>
          <p className="page-desc">
            Your private archive of previously generated roadmaps, skill-gap snapshots, and saved progress.
          </p>
        </div>
        <Link to="/roadmap/generate" className="btn btn-primary btn-sm">
          <Sparkles size={15} /> Generate New Roadmap
        </Link>
      </div>

      <ErrorMessage message={error} onRetry={loadHistory} />

      {roadmaps.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <History size={26} />
          </div>
          <h3>No saved roadmaps yet</h3>
          <p>Every roadmap you generate is archived securely here for future reference and PDF export.</p>
          <Link to="/roadmap/generate" className="btn btn-primary">
            <Sparkles size={16} /> Create Your First Roadmap
          </Link>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title &amp; Career</th>
                  <th>Skill Coverage</th>
                  <th>Tasks</th>
                  <th>Progress</th>
                  <th>Generated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {roadmaps.map((rm) => (
                  <tr key={rm.id}>
                    <td>
                      <div className="font-bold">{rm.title}</div>
                      <div className="text-xs text-muted">
                        {rm.career_name} • {rm.estimated_total_duration}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-primary">{rm.skill_coverage}%</span>
                    </td>
                    <td className="text-sm">
                      {rm.completed_tasks} / {rm.total_tasks}
                    </td>
                    <td style={{ minWidth: 145 }}>
                      <ProgressBar value={rm.overall_progress} size="sm" tone="auto" rightLabel={`${rm.overall_progress}%`} />
                    </td>
                    <td className="text-sm text-muted">
                      {new Date(rm.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link to={`/roadmaps/${rm.id}`} className="btn btn-primary btn-sm">
                          Open <ArrowRight size={13} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={downloadingId === rm.id}
                          onClick={() => handleDownload(rm)}
                          title="Export PDF"
                        >
                          <FileDown size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setDeleteTarget(rm)}
                          title="Delete roadmap"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Roadmap?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
