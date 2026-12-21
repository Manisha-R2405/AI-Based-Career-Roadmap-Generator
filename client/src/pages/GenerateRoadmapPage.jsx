import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, CheckCircle2, Info, Target } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ProgressBar from '../components/ProgressBar';

const USER_CATEGORIES = [
  'Undergraduate student',
  'Postgraduate student',
  'Fresher',
  'Working professional',
  'Research scholar',
];

export default function GenerateRoadmapPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [careers, setCareers] = useState([]);
  const [profile, setProfile] = useState(null);
  const [skillsCount, setSkillsCount] = useState(0);
  const [careerId, setCareerId] = useState(searchParams.get('careerId') || '');
  const [userCategory, setUserCategory] = useState('');
  const [currentYear, setCurrentYear] = useState('');
  const [interests, setInterests] = useState('');
  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      setLoading(true);
      setError('');
      try {
        const [careersRes, profileRes] = await Promise.all([
          api.get('/careers'),
          api.get('/profile'),
        ]);
        const list = careersRes.data.careers || [];
        setCareers(list);
        const prof = profileRes.data.profile;
        setProfile(prof);
        setSkillsCount((profileRes.data.skills || []).length);

        if (prof) {
          setUserCategory(prof.user_category || 'Undergraduate student');
          setCurrentYear(prof.current_year || '');
          setInterests(prof.interests || '');
        }

        let initialId = searchParams.get('careerId');
        if (!initialId && prof?.target_career) {
          const found = list.find(
            (c) => c.career_name.toLowerCase() === prof.target_career.toLowerCase()
          );
          if (found) initialId = String(found.id);
        }
        if (!initialId && list.length > 0) initialId = String(list[0].id);
        setCareerId(initialId || '');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [searchParams]);

  // Live skill-gap preview whenever career changes
  useEffect(() => {
    if (!careerId || !profile) {
      setPreview(null);
      return;
    }
    let active = true;
    api
      .post('/skills/analyze', { career_id: Number(careerId) })
      .then(({ data }) => {
        if (active) setPreview(data);
      })
      .catch(() => {
        if (active) setPreview(null);
      });
    return () => {
      active = false;
    };
  }, [careerId, profile]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!profile) {
      return setError('Please complete your profile first before generating a roadmap.');
    }
    if (!careerId) {
      return setError('Please select a target career role.');
    }

    setGenerating(true);
    setError('');
    try {
      const { data } = await api.post('/roadmaps/generate', {
        career_id: Number(careerId),
        user_category: userCategory,
        current_year: currentYear,
        interests,
      });
      toast.success('Personalised 5-phase roadmap generated and saved!');
      navigate(`/roadmaps/${data.roadmap.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading roadmap generator..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Generate Personalised Roadmap</h1>
          <p className="page-desc">
            Uses rule-based recommendation logic tailored to your educational stage, existing skills, missing skill
            gaps, interests, and target career role.
          </p>
        </div>
      </div>

      {!profile && (
        <div className="alert alert-warning mb-4" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span>
            You haven’t saved your profile yet. Please complete your profile and skills first so your roadmap is
            personalised accurately.
          </span>
          <Link to="/profile/setup" className="btn btn-primary btn-sm">
            Complete Profile Setup
          </Link>
        </div>
      )}

      <ErrorMessage message={error} />

      <div className="grid-sidebar-split">
        <form className="card" onSubmit={handleGenerate}>
          <h2 className="card-title mb-4">Roadmap Configuration</h2>

          <div className="form-group">
            <label className="form-label" htmlFor="gen-career">
              Target Career Role<span className="form-required">*</span>
            </label>
            <select
              id="gen-career"
              className="form-control"
              value={careerId}
              onChange={(e) => setCareerId(e.target.value)}
              required
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.career_name} ({c.domain})
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="gen-category">
                User Category / Stage
              </label>
              <select
                id="gen-category"
                className="form-control"
                value={userCategory}
                onChange={(e) => setUserCategory(e.target.value)}
              >
                {USER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="gen-year">
                Current Year / Experience
              </label>
              <input
                id="gen-year"
                type="text"
                className="form-control"
                placeholder="e.g., 1st Year, Final Year, 2 Yrs Exp"
                value={currentYear}
                onChange={(e) => setCurrentYear(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="gen-interests">
              Project Interests / Focus Themes
            </label>
            <input
              id="gen-interests"
              type="text"
              className="form-control"
              placeholder="e.g., FinTech, Healthcare Analytics, EdTech"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
            />
            <span className="form-hint">
              Changing your stage or interests dynamically adapts durations, project themes, and Phase 5 guidance.
            </span>
          </div>

          <div className="alert alert-info mb-4" style={{ fontSize: '0.82rem' }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Transparent Rule-Based Engine:</strong> Roadmaps are generated deterministically from curated
              career-skill mappings and your SQLite profile ({skillsCount} skills saved) — not from an external
              generative AI API.
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={generating || !profile}
          >
            <Sparkles size={18} />
            {generating ? 'Generating Roadmap...' : 'Generate & Save Personalised Roadmap'}
          </button>
        </form>

        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Target size={18} color="var(--primary)" />
            <h3 className="card-title">Live Skill-Gap Preview</h3>
          </div>

          {!preview ? (
            <p className="text-sm text-muted">
              {profile
                ? 'Select a career role to preview how your skills compare.'
                : 'Complete your profile to preview skill coverage and focus areas.'}
            </p>
          ) : (
            <>
              <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
                <strong>{preview.career.career_name}</strong> — {preview.analysis.explanation}
              </p>

              <ProgressBar
                label="Current Skill Coverage"
                value={preview.analysis.skill_coverage}
                rightLabel={`${preview.analysis.matched_count}/${preview.analysis.total_required} covered`}
                tone="auto"
              />

              <div className="mt-4">
                <div className="text-xs font-bold text-muted mb-2" style={{ textTransform: 'uppercase' }}>
                  Already Covered (Fast-Tracked)
                </div>
                {preview.analysis.existing_skills.length > 0 ? (
                  <div className="chip-list">
                    {preview.analysis.existing_skills.map((s) => (
                      <span key={`${s.skill_category}-${s.skill_name}`} className="skill-chip existing">
                        <CheckCircle2 size={12} /> {s.skill_name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted">None matched yet — roadmap starts from fundamentals.</p>
                )}
              </div>

              <div className="mt-4">
                <div className="text-xs font-bold text-muted mb-2" style={{ textTransform: 'uppercase' }}>
                  Missing Skills (Primary Focus)
                </div>
                {preview.analysis.missing_skills.length > 0 ? (
                  <div className="chip-list">
                    {preview.analysis.missing_skills.map((s) => (
                      <span
                        key={`${s.skill_category}-${s.skill_name}`}
                        className={`skill-chip ${s.skill_category === 'technical' ? 'missing-critical' : 'missing'}`}
                      >
                        {s.skill_name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--success)' }}>
                    All listed required skills are already covered!
                  </p>
                )}
              </div>

              <div className="mt-4" style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <div className="text-xs font-bold text-muted mb-2">5 Phases That Will Be Generated:</div>
                <ol className="text-xs" style={{ paddingLeft: 18, margin: 0, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  <li>Foundation Learning</li>
                  <li>Skill Development (Missing technical skills)</li>
                  <li>Practical Projects (Tailored to interests)</li>
                  <li>Advanced Preparation (Quality &amp; soft skills)</li>
                  <li>Career &amp; Interview Preparation</li>
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
