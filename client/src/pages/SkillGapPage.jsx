import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Target, Sparkles, RefreshCw, Edit3 } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';
import SkillCard from '../components/SkillCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function SkillGapPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [careers, setCareers] = useState([]);
  const [selectedCareerId, setSelectedCareerId] = useState(searchParams.get('careerId') || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const runAnalysis = useCallback(async (careerId) => {
    if (!careerId) return;
    setAnalyzing(true);
    setError('');
    try {
      const { data } = await api.post('/skills/analyze', { career_id: Number(careerId) });
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [careersRes, profileRes] = await Promise.all([
          api.get('/careers'),
          api.get('/profile'),
        ]);
        const list = careersRes.data.careers || [];
        setCareers(list);

        let initialId = searchParams.get('careerId');
        if (!initialId && profileRes.data.profile?.target_career) {
          const match = list.find(
            (c) => c.career_name.toLowerCase() === profileRes.data.profile.target_career.toLowerCase()
          );
          if (match) initialId = String(match.id);
        }
        if (!initialId && list.length > 0) {
          initialId = String(list[0].id);
        }
        if (initialId) {
          setSelectedCareerId(initialId);
          await runAnalysis(initialId);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [searchParams, runAnalysis]);

  if (loading) return <LoadingSpinner text="Loading skill-gap analyzer..." />;

  const analysis = result?.analysis;
  const pieData = analysis
    ? [
        { name: 'Existing Skills', value: analysis.matched_count },
        { name: 'Missing Skills', value: analysis.missing_count },
      ]
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Skill-Gap Analysis</h1>
          <p className="page-desc">
            Deterministic comparison of your normalized profile skills against the required technical &amp; soft skills
            for your target career role.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/profile" className="btn btn-secondary btn-sm">
            <Edit3 size={14} /> Update Skills
          </Link>
          {selectedCareerId && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/roadmap/generate?careerId=${selectedCareerId}`)}
            >
              <Sparkles size={14} /> Generate Roadmap
            </button>
          )}
        </div>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div style={{ flex: '1 1 280px' }}>
            <label className="form-label" htmlFor="sg-career">
              Target Career Role
            </label>
            <select
              id="sg-career"
              className="form-control mt-2"
              value={selectedCareerId}
              onChange={(e) => {
                setSelectedCareerId(e.target.value);
                runAnalysis(e.target.value);
              }}
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.career_name} — {c.domain}
                </option>
              ))}
            </select>
          </div>
          <div style={{ marginTop: 22 }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={analyzing || !selectedCareerId}
              onClick={() => runAnalysis(selectedCareerId)}
            >
              <RefreshCw size={15} /> {analyzing ? 'Analyzing...' : 'Re-Run Analysis'}
            </button>
          </div>
        </div>
      </div>

      <ErrorMessage message={error} />

      {analyzing && !analysis ? (
        <LoadingSpinner text="Comparing your skills against role requirements..." />
      ) : analysis ? (
        <>
          <div className="grid-sidebar-split mb-4">
            <div className="card">
              <div className="flex items-center gap-2 mb-2">
                <Target size={19} color="var(--primary)" />
                <h2 className="card-title" style={{ fontSize: '1.18rem' }}>
                  Coverage Summary: {result.career.career_name}
                </h2>
              </div>
              <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {analysis.explanation}
              </p>

              <div className="mb-4">
                <ProgressBar
                  label="Overall Skill Coverage"
                  value={analysis.skill_coverage}
                  rightLabel={`${analysis.matched_count} / ${analysis.total_required} required (${analysis.skill_coverage}%)`}
                  size="lg"
                  tone="auto"
                />
              </div>

              <div className="form-grid-2">
                <ProgressBar
                  label="Technical Skills Coverage"
                  value={analysis.technical_coverage}
                  tone="primary"
                  size="sm"
                />
                <ProgressBar
                  label="Soft Skills Coverage"
                  value={analysis.soft_coverage}
                  tone="success"
                  size="sm"
                />
              </div>

              <div className="text-xs text-muted mt-4" style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                Formula: Skill Coverage (%) = ({analysis.matched_count} matched ÷ {analysis.total_required} total required) × 100 = <strong>{analysis.skill_coverage}%</strong>
              </div>
            </div>

            <div className="card">
              <h3 className="card-title mb-2">Matched vs Missing Breakdown</h3>
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#f97316" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid-2 mb-4">
            <SkillCard
              title="Existing Skills Covered"
              subtitle="Skills normalized & matched from your profile"
              skills={analysis.existing_skills}
              variant="existing"
              emptyText="No profile skills matched this role yet. Visit Edit Profile to add your current skills."
            />
            <SkillCard
              title="Missing Skills to Learn"
              subtitle="These become the primary focus of your roadmap"
              skills={analysis.missing_skills}
              variant="missing"
              emptyText="Congratulations! You cover every listed required skill for this role."
            />
          </div>

          {analysis.extra_user_skills?.length > 0 && (
            <div className="card">
              <h3 className="card-title mb-2">Additional Skills in Your Profile</h3>
              <p className="card-subtitle mb-3">
                Valuable skills you already hold outside the core required list for {result.career.career_name}.
              </p>
              <div className="chip-list">
                {analysis.extra_user_skills.map((s, i) => (
                  <span key={`${s.skill_name}-${i}`} className="badge badge-info">
                    {s.skill_name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
