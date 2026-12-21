import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Award, CheckCircle2, AlertTriangle, ArrowLeft, MessageSquareText } from 'lucide-react';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function InterviewResultsPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (attemptId) {
        const { data } = await api.get(`/interview/history/${attemptId}`);
        setAttempt(data.attempt);
      } else {
        const { data } = await api.get('/interview/history');
        setHistory(data.history || []);
        setAttempt(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner text="Loading interview results..." />;

  if (attemptId) {
    if (error) {
      return (
        <div>
          <ErrorMessage message={error} onRetry={loadData} />
          <Link to="/interview/results" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Back to All Results
          </Link>
        </div>
      );
    }
    if (!attempt) return null;

    const scoreTone =
      attempt.percentage >= 75 ? 'success' : attempt.percentage >= 45 ? 'primary' : 'warning';

    return (
      <div>
        <div className="mb-3">
          <Link to="/interview/results" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
            <ArrowLeft size={15} /> All Interview Results
          </Link>
        </div>

        <div className="page-header">
          <div>
            <span className="badge badge-info mb-2">Rule-Based Evaluation Result</span>
            <h1 className="page-title">{attempt.career_name} Practice Attempt</h1>
            <p className="page-desc">
              Submitted on{' '}
              {new Date(attempt.created_at).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <Link to={`/interview?careerId=${attempt.career_id}`} className="btn btn-primary btn-sm">
            <MessageSquareText size={15} /> Practice Again
          </Link>
        </div>

        <div className="card mb-4">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
            <div>
              <div className="stat-label">Overall Interview Score</div>
              <div className="stat-value">
                {attempt.total_score} / {attempt.max_score}
              </div>
            </div>
            <span className={`badge badge-${scoreTone}`} style={{ fontSize: '1rem', padding: '8px 16px' }}>
              {attempt.percentage}%
            </span>
          </div>
          <ProgressBar value={attempt.percentage} size="lg" tone={scoreTone} />
        </div>

        <div className="grid-2 mb-4">
          <div className="card">
            <h3 className="card-title flex items-center gap-2 mb-3">
              <CheckCircle2 size={18} color="var(--success)" /> Strengths
            </h3>
            <ul className="text-sm" style={{ margin: 0, paddingLeft: 20, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {(attempt.strengths || []).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 className="card-title flex items-center gap-2 mb-3">
              <AlertTriangle size={18} color="var(--warning)" /> Areas for Improvement
            </h3>
            <ul className="text-sm" style={{ margin: 0, paddingLeft: 20, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {(attempt.improvements || []).map((imp, i) => (
                <li key={i}>{imp}</li>
              ))}
            </ul>
          </div>
        </div>

        <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 14 }}>Question-Wise Breakdown</h2>
        {(attempt.answers || []).map((ans, idx) => (
          <div key={ans.id || idx} className="card mb-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-primary">Q{idx + 1}</span>
                <span className="badge badge-info">{ans.category}</span>
                <span className="badge badge-neutral">{ans.difficulty}</span>
              </div>
              <span
                className={`badge ${
                  ans.score >= 7 ? 'badge-success' : ans.score >= 4 ? 'badge-warning' : 'badge-danger'
                }`}
              >
                Score: {ans.score} / {ans.max_score}
              </span>
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8 }}>{ans.question}</h3>
            <div
              className="text-sm mb-3"
              style={{
                background: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 12px',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>Your Answer:</strong> {ans.user_answer}
            </div>

            <p className="text-sm mb-3" style={{ color: 'var(--text-primary)' }}>
              <strong>Feedback:</strong> {ans.feedback}
            </p>

            <div className="grid-2">
              <div>
                <div className="text-xs font-bold text-muted mb-2">Matched Concepts</div>
                {ans.matched_concepts?.length > 0 ? (
                  <div className="chip-list">
                    {ans.matched_concepts.map((c) => (
                      <span key={c} className="badge badge-success">
                        {c}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-muted">None matched</span>
                )}
              </div>
              <div>
                <div className="text-xs font-bold text-muted mb-2">Missed Concepts</div>
                {ans.missed_concepts?.length > 0 ? (
                  <div className="chip-list">
                    {ans.missed_concepts.map((c) => (
                      <span key={c} className="badge badge-danger">
                        {c}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs" style={{ color: 'var(--success)' }}>
                    All expected concepts covered!
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // History List View
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Interview Results History</h1>
          <p className="page-desc">
            Review past rule-based evaluation attempts, question scores, and concept gaps stored in SQLite.
          </p>
        </div>
        <Link to="/interview" className="btn btn-primary btn-sm">
          <MessageSquareText size={15} /> Start New Practice
        </Link>
      </div>

      <ErrorMessage message={error} onRetry={loadData} />

      {history.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Award size={26} />
          </div>
          <h3>No interview attempts yet</h3>
          <p>Choose your target career role and submit practice answers to receive structured feedback.</p>
          <Link to="/interview" className="btn btn-primary">
            Practice Interview Questions
          </Link>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Career Role</th>
                  <th>Questions</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="font-semibold">{item.career_name}</div>
                      <div className="text-xs text-muted">{item.domain}</div>
                    </td>
                    <td>{item.answered_count}</td>
                    <td>
                      {item.total_score} / {item.max_score}
                    </td>
                    <td style={{ minWidth: 140 }}>
                      <ProgressBar value={item.percentage} size="sm" tone="auto" rightLabel={`${item.percentage}%`} />
                    </td>
                    <td className="text-sm text-muted">
                      {new Date(item.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/interview/results/${item.id}`)}
                      >
                        View Feedback
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
