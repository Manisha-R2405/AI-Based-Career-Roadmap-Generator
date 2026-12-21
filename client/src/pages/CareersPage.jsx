import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import api from '../services/api';
import CareerCard from '../components/CareerCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function CareersPage() {
  const navigate = useNavigate();
  const [careers, setCareers] = useState([]);
  const [domains, setDomains] = useState([]);
  const [targetCareer, setTargetCareer] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [activeCareer, setActiveCareer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [careersRes, profileRes] = await Promise.all([
          api.get('/careers'),
          api.get('/profile'),
        ]);
        setCareers(careersRes.data.careers || []);
        setDomains(['All', ...(careersRes.data.domains || [])]);
        setTargetCareer(profileRes.data.profile?.target_career || '');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = careers.filter((c) => {
    const matchesDomain = selectedDomain === 'All' || c.domain === selectedDomain;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.career_name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.technical_skills.some((s) => s.toLowerCase().includes(q));
    return matchesDomain && matchesSearch;
  });

  const handleSelectCareer = (career) => {
    navigate(`/roadmap/generate?careerId=${career.id}`);
  };

  if (loading) return <LoadingSpinner text="Loading career roles..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Career Selection</h1>
          <p className="page-desc">
            Explore {careers.length} career roles stored in SQLite with required technical skills, soft skills,
            responsibilities, and learning areas.
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            className="form-control"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Search career roles or skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-control"
          value={selectedDomain}
          onChange={(e) => setSelectedDomain(e.target.value)}
        >
          {domains.map((d) => (
            <option key={d} value={d}>
              {d === 'All' ? 'All Domains' : d}
            </option>
          ))}
        </select>

        <span className="text-sm text-muted">
          Showing {filtered.length} of {careers.length} roles
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No matching career roles</h3>
          <p>Try clearing your search term or switching to another domain filter.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setSelectedDomain('All');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((career) => (
            <CareerCard
              key={career.id}
              career={career}
              isSelected={targetCareer.toLowerCase() === career.career_name.toLowerCase()}
              onSelect={handleSelectCareer}
              onViewDetails={(c) => setActiveCareer(c)}
            />
          ))}
        </div>
      )}

      {/* Career Details Modal */}
      {activeCareer && (
        <div className="modal-backdrop" onClick={() => setActiveCareer(null)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="badge badge-primary mb-2">{activeCareer.domain}</span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{activeCareer.career_name}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveCareer(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm" style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              {activeCareer.description}
            </p>

            <div className="mb-4">
              <h4 className="font-bold text-sm mb-2">Required Technical Skills</h4>
              <div className="chip-list">
                {activeCareer.technical_skills.map((s) => (
                  <span key={s} className="badge badge-primary">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <h4 className="font-bold text-sm mb-2">Required Soft Skills</h4>
              <div className="chip-list">
                {activeCareer.soft_skills.map((s) => (
                  <span key={s} className="badge badge-info">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <h4 className="font-bold text-sm mb-2">Recommended Learning Areas</h4>
              <ul className="text-sm" style={{ paddingLeft: 20, color: 'var(--text-secondary)', margin: 0 }}>
                {activeCareer.learning_areas.map((area, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {area}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mb-4">
              <h4 className="font-bold text-sm mb-2">Core Career Responsibilities</h4>
              <ul className="text-sm" style={{ paddingLeft: 20, color: 'var(--text-secondary)', margin: 0 }}>
                {activeCareer.responsibilities.map((item, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => navigate(`/skill-gap?careerId=${activeCareer.id}`)}
              >
                Analyze Skill Gap
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleSelectCareer(activeCareer)}
              >
                Generate Roadmap <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
