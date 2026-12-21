import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Target,
  CheckCircle2,
  Clock,
  UserCheck,
  ArrowRight,
  FileDown,
  MessageSquareText,
  Briefcase,
  History,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import SkillCard from '../components/SkillCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import api, { downloadRoadmapPdfFile } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDownloadPdf = async () => {
    if (!data?.current_roadmap) return;
    setDownloading(true);
    try {
      await downloadRoadmapPdfFile(data.current_roadmap.id, data.current_roadmap.title);
      toast.success('PDF roadmap downloaded.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading your dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadDashboard} />;
  if (!data) return null;

  const current = data.current_roadmap;
  const skillAnalysis = data.skill_analysis;
  const phaseChartData = (data.current_phases || []).map((p) => ({
    name: `Phase ${p.phase_order}`,
    progress: p.completion_percentage,
    completed: p.completed_tasks,
    total: p.total_tasks,
  }));

  const targetName =
    data.target_career?.career_name ||
    data.profile?.target_career ||
    current?.career_name ||
    'Not selected yet';

  return (
    <div>
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#e0e7ff', marginBottom: 10 }}>
            {data.profile?.user_category || 'Complete your profile to personalise'}
          </span>
          <h1>Welcome back, {data.user?.name}!</h1>
          <p>
            Target Career: <strong style={{ color: '#fff' }}>{targetName}</strong>
            {data.profile?.department ? ` • ${data.profile.department}` : ''}
            {data.profile?.current_year ? ` (${data.profile.current_year})` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!data.profile ? (
            <Link to="/profile/setup" className="btn btn-secondary">
              <UserCheck size={16} /> Complete Profile
            </Link>
          ) : (
            <Link to="/roadmap/generate" className="btn btn-secondary">
              <Sparkles size={16} /> Generate Roadmap
            </Link>
          )}
          <Link to="/interview" className="btn" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}>
            <MessageSquareText size={16} /> Practice Interview
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <DashboardCard
          label="Profile Completion"
          value={`${data.profile_completion}%`}
          meta={data.profile ? `${data.user_skills.length} skills saved` : 'Setup required'}
          icon={UserCheck}
          tone="info"
        />
        <DashboardCard
          label="Skill Coverage"
          value={skillAnalysis ? `${skillAnalysis.skill_coverage}%` : '—'}
          meta={
            skillAnalysis
              ? `${skillAnalysis.matched_count}/${skillAnalysis.total_required} required skills`
              : 'Select a target career'
          }
          icon={Target}
          tone="primary"
        />
        <DashboardCard
          label="Roadmap Progress"
          value={current ? `${current.overall_progress}%` : '0%'}
          meta={
            current
              ? `${current.completed_tasks} completed • ${current.pending_tasks} pending`
              : 'No roadmap generated yet'
          }
          icon={CheckCircle2}
          tone="success"
        />
        <DashboardCard
          label="Interview Practice"
          value={
            data.interview_summary.total_attempts > 0
              ? `${data.interview_summary.average_score}%`
              : '—'
          }
          meta={`${data.interview_summary.total_attempts} attempt${
            data.interview_summary.total_attempts === 1 ? '' : 's'
          } logged`}
          icon={Clock}
          tone="warning"
        />
      </div>

      {/* Profile incomplete prompt */}
      {data.profile_completion < 100 && (
        <div className="alert alert-info mb-4" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span>
            Your profile is <strong>{data.profile_completion}% complete</strong>. Add your education stage, interests,
            and skills for sharper personalised roadmaps.
          </span>
          <Link to={data.profile ? '/profile' : '/profile/setup'} className="btn btn-primary btn-sm">
            {data.profile ? 'Update Profile' : 'Set Up Profile'}
          </Link>
        </div>
      )}

      {/* Current Roadmap + Phase Chart */}
      {current ? (
        <div className="grid-sidebar-split mb-4">
          <div className="card">
            <div className="card-header">
              <div>
                <span className="badge badge-primary mb-2">Active Roadmap</span>
                <h2 className="card-title" style={{ fontSize: '1.18rem' }}>
                  {current.title}
                </h2>
                <p className="card-subtitle">
                  {current.career_name} • {current.estimated_total_duration} • {current.total_tasks} total tasks
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadPdf}
                disabled={downloading}
              >
                <FileDown size={15} /> {downloading ? 'Preparing...' : 'Export PDF'}
              </button>
            </div>

            <ProgressBar
              label="Overall Roadmap Completion"
              value={current.overall_progress}
              rightLabel={`${current.completed_tasks}/${current.total_tasks} tasks (${current.overall_progress}%)`}
              size="lg"
              tone="auto"
            />

            <div className="flex flex-wrap gap-3 mt-4">
              <Link to={`/roadmaps/${current.id}`} className="btn btn-primary btn-sm">
                Open Full Roadmap <ArrowRight size={14} />
              </Link>
              <Link to="/tasks" className="btn btn-secondary btn-sm">
                Manage Tasks
              </Link>
              <Link to="/skill-gap" className="btn btn-ghost btn-sm">
                View Skill Gaps
              </Link>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Phase-Wise Completion</h3>
                <p className="card-subtitle">Percentage of tasks completed per phase</p>
              </div>
            </div>
            <div style={{ width: '100%', height: 195 }}>
              <ResponsiveContainer>
                <BarChart data={phaseChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    formatter={(val, _name, props) => [
                      `${val}% (${props.payload.completed}/${props.payload.total} tasks)`,
                      'Completion',
                    ]}
                  />
                  <Bar dataKey="progress" radius={[6, 6, 0, 0]}>
                    {phaseChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.progress === 100 ? '#10b981' : '#4f46e5'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-state mb-4">
          <div className="empty-state-icon">
            <Sparkles size={26} />
          </div>
          <h3>You haven’t generated a roadmap yet</h3>
          <p>
            Select a target career role and let the rule-based engine analyze your skill gaps and generate a structured
            5-phase roadmap tailored to your stage.
          </p>
          <div className="flex flex-wrap gap-2" style={{ justifyContent: 'center' }}>
            {!data.profile && (
              <Link to="/profile/setup" className="btn btn-secondary">
                1. Set Up Profile
              </Link>
            )}
            <Link to="/roadmap/generate" className="btn btn-primary">
              <Sparkles size={16} /> Generate My First Roadmap
            </Link>
          </div>
        </div>
      )}

      {/* Existing & Missing Skills */}
      {skillAnalysis && (
        <div className="grid-2 mb-4">
          <SkillCard
            title="Existing Matched Skills"
            subtitle={`Skills in your profile matching ${targetName}`}
            skills={skillAnalysis.existing_skills}
            variant="existing"
            emptyText="No profile skills matched this career yet. Update your profile to add skills."
          />
          <SkillCard
            title="Missing Skills (Focus Areas)"
            subtitle="Skills to prioritize in your personalised roadmap"
            skills={skillAnalysis.missing_skills}
            variant="missing"
            emptyText="All listed required skills are covered!"
          />
        </div>
      )}

      {/* Recent Roadmap History + Quick Links */}
      <div className="grid-sidebar-split">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Roadmap History</h3>
              <p className="card-subtitle">
                {data.total_roadmaps} saved roadmap{data.total_roadmaps === 1 ? '' : 's'} in SQLite
              </p>
            </div>
            <Link to="/history" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          {data.recent_roadmaps.length === 0 ? (
            <p className="text-sm text-muted">Generated roadmaps will appear here automatically.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Roadmap</th>
                    <th>Coverage</th>
                    <th>Progress</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_roadmaps.map((rm) => (
                    <tr key={rm.id}>
                      <td>
                        <div className="font-semibold">{rm.career_name}</div>
                        <div className="text-xs text-muted">
                          {new Date(rm.created_at).toLocaleDateString('en-IN')}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-primary">{rm.skill_coverage}%</span>
                      </td>
                      <td style={{ minWidth: 120 }}>
                        <ProgressBar value={rm.overall_progress} size="sm" tone="auto" rightLabel={`${rm.overall_progress}%`} />
                      </td>
                      <td>
                        <Link to={`/roadmaps/${rm.id}`} className="btn btn-secondary btn-sm">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="card-title mb-3">Quick Navigation</h3>
          <div className="flex flex-col gap-2">
            <Link to="/careers" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
              <span className="flex items-center gap-2">
                <Briefcase size={16} /> Explore 17 Career Roles
              </span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/skill-gap" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
              <span className="flex items-center gap-2">
                <Target size={16} /> Run Skill-Gap Analysis
              </span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/history" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
              <span className="flex items-center gap-2">
                <History size={16} /> Roadmap History &amp; PDFs
              </span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/interview" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
              <span className="flex items-center gap-2">
                <MessageSquareText size={16} /> Career Interview Prep
              </span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
