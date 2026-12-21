import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X, Save, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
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

const EDUCATION_LEVELS = [
  'B.Tech / Bachelor of Technology',
  'B.E / Bachelor of Engineering',
  'B.Sc / BCA',
  'M.Tech / M.E',
  'M.Sc / MCA / MBA',
  'Ph.D / Doctoral',
  'Diploma / Other',
];

const SUGGESTED_TECH_SKILLS = [
  'Python',
  'JavaScript',
  'SQL',
  'HTML',
  'CSS',
  'React',
  'Node.js',
  'Java',
  'Excel',
  'Git',
  'Statistics',
  'Machine Learning',
  'Docker',
  'Linux',
];

const SUGGESTED_SOFT_SKILLS = [
  'Communication',
  'Problem Solving',
  'Teamwork',
  'Analytical Thinking',
  'Attention to Detail',
  'Time Management',
];

export default function ProfilePage({ mode = 'edit' }) {
  const isSetup = mode === 'setup';
  const navigate = useNavigate();
  const { updateUserState } = useAuth();
  const toast = useToast();

  const [careers, setCareers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [completion, setCompletion] = useState(0);

  const [form, setForm] = useState({
    name: '',
    email: '',
    education_level: '',
    department: '',
    current_year: '',
    graduation_year: '',
    user_category: 'Undergraduate student',
    interests: '',
    preferred_domain: '',
    target_career: '',
  });

  const [technicalSkills, setTechnicalSkills] = useState([]);
  const [softSkills, setSoftSkills] = useState([]);
  const [techInput, setTechInput] = useState('');
  const [softInput, setSoftInput] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const [profileRes, careersRes] = await Promise.all([
          api.get('/profile'),
          api.get('/careers'),
        ]);

        const { user, profile, technical_skills, soft_skills, general_skills, completion: pct } =
          profileRes.data;
        setCareers(careersRes.data.careers || []);
        setDomains(careersRes.data.domains || []);
        setCompletion(pct || 0);

        setForm({
          name: user?.name || '',
          email: user?.email || '',
          education_level: profile?.education_level || '',
          department: profile?.department || '',
          current_year: profile?.current_year || '',
          graduation_year: profile?.graduation_year || '',
          user_category: profile?.user_category || 'Undergraduate student',
          interests: profile?.interests || '',
          preferred_domain: profile?.preferred_domain || '',
          target_career: profile?.target_career || '',
        });

        setTechnicalSkills([...(technical_skills || []), ...(general_skills || [])]);
        setSoftSkills(soft_skills || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const addSkill = (list, setList, rawValue, clearInput) => {
    const cleaned = String(rawValue || '').trim().replace(/\s+/g, ' ');
    if (!cleaned) return;
    const exists = list.some((s) => s.toLowerCase() === cleaned.toLowerCase());
    if (exists) {
      toast.info(`"${cleaned}" is already in your skill list.`);
      clearInput('');
      return;
    }
    setList((prev) => [...prev, cleaned]);
    clearInput('');
  };

  const removeSkill = (setList, skillToRemove) => {
    setList((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSave = async (e, goToGenerate = false) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) return setError('Full name is required.');
    if (!form.education_level) return setError('Please select your education level.');
    if (!form.user_category) return setError('Please select your user category.');
    if (!form.target_career) return setError('Please choose a target career role.');
    if (technicalSkills.length === 0 && softSkills.length === 0) {
      return setError('Please add at least one technical or soft skill for accurate skill-gap analysis.');
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        technical_skills: technicalSkills,
        soft_skills: softSkills,
      };
      const { data } = isSetup
        ? await api.post('/profile', payload)
        : await api.put('/profile', payload);

      updateUserState(data.user, true);
      setCompletion(data.completion || 100);
      toast.success('Profile saved to SQLite successfully!');

      if (goToGenerate) {
        navigate('/roadmap/generate');
      } else if (isSetup) {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading your profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isSetup ? 'Complete Your Career Profile' : 'Edit Profile & Skills'}</h1>
          <p className="page-desc">
            Your educational stage, interests, and skills drive the rule-based skill-gap analysis and personalised
            roadmap generator.
          </p>
        </div>
        <div style={{ minWidth: 220 }}>
          <ProgressBar label="Profile Completion" value={completion} tone="auto" />
        </div>
      </div>

      <ErrorMessage message={error} />

      <form onSubmit={(e) => handleSave(e, false)}>
        {/* Personal & Academic Info */}
        <div className="card mb-4">
          <h2 className="card-title mb-4">Personal &amp; Educational Information</h2>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="p-name">
                Full Name<span className="form-required">*</span>
              </label>
              <input
                id="p-name"
                name="name"
                type="text"
                className="form-control"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="p-email">
                Email Address
              </label>
              <input
                id="p-email"
                name="email"
                type="email"
                className="form-control"
                value={form.email}
                disabled
                style={{ background: '#f1f5f9', cursor: 'not-allowed' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="p-category">
                User Category<span className="form-required">*</span>
              </label>
              <select
                id="p-category"
                name="user_category"
                className="form-control"
                value={form.user_category}
                onChange={handleChange}
                required
              >
                {USER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="p-edu">
                Education Level<span className="form-required">*</span>
              </label>
              <select
                id="p-edu"
                name="education_level"
                className="form-control"
                value={form.education_level}
                onChange={handleChange}
                required
              >
                <option value="">Select education level...</option>
                {EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="p-dept">
                Department / Field of Study
              </label>
              <input
                id="p-dept"
                name="department"
                type="text"
                className="form-control"
                placeholder="e.g., Computer Science and Engineering"
                value={form.department}
                onChange={handleChange}
              />
            </div>

            <div className="form-grid-2" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="p-year">
                  Current Year / Stage
                </label>
                <input
                  id="p-year"
                  name="current_year"
                  type="text"
                  className="form-control"
                  placeholder="e.g., 3rd Year / 2 Yrs Exp"
                  value={form.current_year}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="p-grad">
                  Graduation Year
                </label>
                <input
                  id="p-grad"
                  name="graduation_year"
                  type="text"
                  className="form-control"
                  placeholder="e.g., 2027"
                  value={form.graduation_year}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Career Preferences */}
        <div className="card mb-4">
          <h2 className="card-title mb-4">Career Goal &amp; Interests</h2>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="p-target">
                Target Career Role<span className="form-required">*</span>
              </label>
              <select
                id="p-target"
                name="target_career"
                className="form-control"
                value={form.target_career}
                onChange={handleChange}
                required
              >
                <option value="">Choose a target career role...</option>
                {careers.map((c) => (
                  <option key={c.id} value={c.career_name}>
                    {c.career_name} ({c.domain})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="p-domain">
                Preferred Career Domain
              </label>
              <select
                id="p-domain"
                name="preferred_domain"
                className="form-control"
                value={form.preferred_domain}
                onChange={handleChange}
              >
                <option value="">Select preferred domain...</option>
                {domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="p-interests">
              Areas of Interest (comma-separated)
            </label>
            <input
              id="p-interests"
              name="interests"
              type="text"
              className="form-control"
              placeholder="e.g., Healthcare Analytics, Full-Stack Web Apps, Automation, Cloud Security"
              value={form.interests}
              onChange={handleChange}
            />
            <span className="form-hint">
              Your interests are woven directly into Phase 3 practical portfolio projects.
            </span>
          </div>
        </div>

        {/* Skills Management */}
        <div className="grid-2 mb-4">
          <div className="card">
            <h2 className="card-title mb-2">Technical Skills</h2>
            <p className="card-subtitle mb-3">Add tools, languages, and technologies you already know.</p>

            <div className="input-with-button mb-3">
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Python, SQL, React..."
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(technicalSkills, setTechnicalSkills, techInput, setTechInput);
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => addSkill(technicalSkills, setTechnicalSkills, techInput, setTechInput)}
              >
                <Plus size={15} /> Add
              </button>
            </div>

            {technicalSkills.length > 0 ? (
              <div className="chip-list mb-3">
                {technicalSkills.map((skill) => (
                  <span key={skill} className="skill-chip existing">
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(setTechnicalSkills, skill)}
                      aria-label={`Remove ${skill}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted mb-3">No technical skills added yet.</p>
            )}

            <div className="text-xs font-semibold text-muted mb-2">Quick add:</div>
            <div className="chip-list">
              {SUGGESTED_TECH_SKILLS.filter(
                (s) => !technicalSkills.some((t) => t.toLowerCase() === s.toLowerCase())
              )
                .slice(0, 8)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="badge badge-neutral"
                    style={{ cursor: 'pointer' }}
                    onClick={() => addSkill(technicalSkills, setTechnicalSkills, s, () => {})}
                  >
                    + {s}
                  </button>
                ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title mb-2">Soft Skills</h2>
            <p className="card-subtitle mb-3">Add communication, teamwork, and analytical strengths.</p>

            <div className="input-with-button mb-3">
              <input
                type="text"
                className="form-control"
                placeholder="e.g., Communication, Leadership..."
                value={softInput}
                onChange={(e) => setSoftInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(softSkills, setSoftSkills, softInput, setSoftInput);
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => addSkill(softSkills, setSoftSkills, softInput, setSoftInput)}
              >
                <Plus size={15} /> Add
              </button>
            </div>

            {softSkills.length > 0 ? (
              <div className="chip-list mb-3">
                {softSkills.map((skill) => (
                  <span key={skill} className="skill-chip" style={{ background: 'var(--info-bg)', borderColor: 'var(--info-border)', color: '#075985' }}>
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(setSoftSkills, skill)}
                      aria-label={`Remove ${skill}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted mb-3">No soft skills added yet.</p>
            )}

            <div className="text-xs font-semibold text-muted mb-2">Quick add:</div>
            <div className="chip-list">
              {SUGGESTED_SOFT_SKILLS.filter(
                (s) => !softSkills.some((t) => t.toLowerCase() === s.toLowerCase())
              ).map((s) => (
                <button
                  key={s}
                  type="button"
                  className="badge badge-neutral"
                  style={{ cursor: 'pointer' }}
                  onClick={() => addSkill(softSkills, setSoftSkills, s, () => {})}
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving Profile...' : 'Save Profile'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={(e) => handleSave(e, true)}
          >
            <Sparkles size={16} /> Save &amp; Generate Roadmap
          </button>
        </div>
      </form>
    </div>
  );
}
