import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Target,
  Sparkles,
  CheckCircle2,
  FileDown,
  MessageSquareText,
  ShieldCheck,
  History,
  UserCheck,
  Briefcase,
  BarChart3,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import ProgressBar from '../components/ProgressBar';
import api from '../services/api';

const FEATURES = [
  {
    icon: UserCheck,
    title: 'Personalised User Profile',
    desc: 'Tailored to undergraduates, postgraduates, freshers, working professionals, and research scholars.',
  },
  {
    icon: Target,
    title: 'Rule-Based Skill-Gap Analysis',
    desc: 'Normalizes and compares your skills against target role requirements to calculate exact skill coverage.',
  },
  {
    icon: Sparkles,
    title: '5-Phase Dynamic Roadmaps',
    desc: 'Structured phases covering fundamentals, missing skills, domain projects, advanced prep, and interviews.',
  },
  {
    icon: CheckCircle2,
    title: 'Persistent Task Tracking',
    desc: 'Check off tasks phase-by-phase and track real completion percentages persisted securely in SQLite.',
  },
  {
    icon: MessageSquareText,
    title: 'Interview Preparation',
    desc: 'Practice career-specific questions with transparent rule-based scoring, matched concepts, and feedback.',
  },
  {
    icon: FileDown,
    title: 'PDF Export & History',
    desc: 'Archive every generated roadmap in your private history and export polished PDFs anytime.',
  },
];

const WORKFLOW_STEPS = [
  { num: '01', title: 'Register & Set Up Profile', desc: 'Add education stage, department, interests, and current skills.' },
  { num: '02', title: 'Choose Target Career', desc: 'Explore 17 structured roles across web, data, AI, cloud, QA & research.' },
  { num: '03', title: 'Analyze Skill Gaps', desc: 'See matched skills, missing gaps, and your live coverage score.' },
  { num: '04', title: 'Generate Roadmap', desc: 'Receive a tailored 5-phase learning plan focused on your gaps.' },
  { num: '05', title: 'Track & Practice', desc: 'Complete tasks, take mock interviews, and export PDFs.' },
];

export default function LandingPage() {
  const [careerPreview, setCareerPreview] = useState([]);

  useEffect(() => {
    api
      .get('/careers')
      .then(({ data }) => {
        if (data?.careers) setCareerPreview(data.careers.slice(0, 6));
      })
      .catch(() => {
        setCareerPreview([]);
      });
  }, []);

  return (
    <div>
      <Navbar />

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-container landing-hero-grid">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} /> Rule-Based Personalised Career Guidance Platform
            </div>
            <h1 className="hero-title">
              Turn Your Career Goals into a <span>Personalised Roadmap</span>
            </h1>
            <p className="hero-subtitle">
              Identify your exact skill gaps, follow a stage-aware 5-phase learning roadmap, track every milestone,
              practice role-specific interview questions, and export your plan as a clean PDF.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="btn btn-primary btn-lg">
                Create Free Account <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg">
                Log In
              </Link>
            </div>
            <div className="flex flex-wrap gap-4 mt-5 text-sm text-muted">
              <span className="flex items-center gap-2">
                <ShieldCheck size={16} color="var(--success)" /> JWT + bcrypt Security
              </span>
              <span className="flex items-center gap-2">
                <Briefcase size={16} color="var(--primary)" /> 17 Career Roles
              </span>
              <span className="flex items-center gap-2">
                <History size={16} color="var(--accent-purple)" /> Saved SQLite History
              </span>
            </div>
          </div>

          {/* Illustrative Workflow Preview Card */}
          <div className="hero-preview-card">
            <div className="flex items-center justify-between mb-3">
              <span className="badge badge-primary">Illustrative Example</span>
              <span className="text-xs font-semibold text-muted">Data Scientist</span>
            </div>
            <h3 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 6 }}>
              Sample Skill-Gap Snapshot
            </h3>
            <p className="text-sm text-muted mb-4">
              Existing skills are fast-tracked while missing skills become your roadmap focus.
            </p>

            <ProgressBar label="Skill Coverage (Example)" value={33} rightLabel="2 / 6 covered" tone="warning" />

            <div className="mt-4">
              <div className="text-xs font-bold text-muted mb-2" style={{ textTransform: 'uppercase' }}>
                Existing Skills
              </div>
              <div className="chip-list">
                <span className="skill-chip existing">Python</span>
                <span className="skill-chip existing">Excel</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs font-bold text-muted mb-2" style={{ textTransform: 'uppercase' }}>
                Missing Focus Skills
              </div>
              <div className="chip-list">
                <span className="skill-chip missing-critical">SQL</span>
                <span className="skill-chip missing-critical">Statistics</span>
                <span className="skill-chip missing-critical">Data Visualization</span>
                <span className="skill-chip missing-critical">Machine Learning</span>
              </div>
            </div>

            <div className="mt-4" style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <div className="flex items-center gap-2 text-xs text-muted">
                <BarChart3 size={14} color="var(--primary)" />
                <span>Sign in to compute real analysis from your own profile and SQLite database.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="landing-section">
        <div className="landing-container">
          <div className="section-heading">
            <h2>Everything You Need to Plan &amp; Track Your Career</h2>
            <p>
              Built with a three-layer React, Node.js/Express, and SQLite architecture for transparent, reliable,
              persistent career guidance.
            </p>
          </div>
          <div className="grid-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card card-hover">
                  <div className="stat-icon primary mb-3">
                    <Icon size={21} />
                  </div>
                  <h3 className="card-title mb-2">{f.title}</h3>
                  <p className="text-sm text-muted" style={{ lineHeight: 1.55 }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="landing-section alt">
        <div className="landing-container">
          <div className="section-heading">
            <h2>How It Works</h2>
            <p>From registration to interview readiness in five clear, structured steps.</p>
          </div>
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            {WORKFLOW_STEPS.map((s) => (
              <div key={s.num} className="card">
                <div
                  className="font-bold"
                  style={{ fontSize: '1.4rem', color: 'var(--primary)', marginBottom: 8 }}
                >
                  {s.num}
                </div>
                <h3 className="card-title mb-2">{s.title}</h3>
                <p className="text-sm text-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Career Roles Preview (fetched from SQLite) */}
      <section id="careers" className="landing-section">
        <div className="landing-container">
          <div className="section-heading">
            <h2>Explore Career Roles</h2>
            <p>
              Sample roles loaded live from the SQLite database. Register to explore all 17 careers and run skill-gap
              analysis.
            </p>
          </div>
          <div className="grid-3">
            {careerPreview.map((career) => (
              <div key={career.id} className="card card-hover">
                <span className="badge badge-primary mb-2">{career.domain}</span>
                <h3 className="card-title mt-2">{career.career_name}</h3>
                <p className="text-sm text-muted mt-2 mb-3">{career.description}</p>
                <div className="chip-list">
                  {career.technical_skills.slice(0, 4).map((skill) => (
                    <span key={skill} className="badge badge-neutral">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5" style={{ textAlign: 'center' }}>
            <Link to="/register" className="btn btn-primary">
              Explore All 17 Career Roles <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <h3 style={{ color: '#fff', fontSize: '1rem', fontWeight: 700, marginBottom: 6 }}>
              AI-Based Career Roadmap Generator
            </h3>
            <p className="text-sm" style={{ color: '#94a3b8', maxWidth: 380 }}>
              Internship Project (SIP2912) • CodeBind Technologies, Coimbatore. Uses transparent rule-based skill-gap
              analysis, roadmap generation, and interview answer evaluation.
            </p>
          </div>
          <div className="text-sm" style={{ color: '#cbd5e1' }}>
            <div className="font-semibold mb-2" style={{ color: '#fff' }}>
              Technology Stack
            </div>
            <div>Frontend: React.js + Vite</div>
            <div>Backend: Node.js + Express.js + JWT + bcrypt</div>
            <div>Database: SQLite (Relational Schema)</div>
          </div>
        </div>
        <div className="site-footer-bottom">
          <span>© 2026 AI-Based Career Roadmap Generator</span>
          <span>Built with React, Express.js &amp; SQLite</span>
        </div>
      </footer>
    </div>
  );
}
