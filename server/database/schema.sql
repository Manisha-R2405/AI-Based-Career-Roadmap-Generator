-- AI-Based Career Roadmap Generator — SQLite Relational Schema
-- Foreign-key enforcement is enabled via PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  education_level TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  current_year TEXT NOT NULL DEFAULT '',
  graduation_year TEXT NOT NULL DEFAULT '',
  user_category TEXT NOT NULL DEFAULT '',
  interests TEXT NOT NULL DEFAULT '',
  preferred_domain TEXT NOT NULL DEFAULT '',
  target_career TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS career_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  career_name TEXT NOT NULL UNIQUE,
  domain TEXT NOT NULL DEFAULT 'Technology',
  description TEXT NOT NULL,
  responsibilities TEXT NOT NULL DEFAULT '[]',
  learning_areas TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS career_skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  career_id INTEGER NOT NULL,
  skill_name TEXT NOT NULL,
  skill_category TEXT NOT NULL CHECK (skill_category IN ('technical', 'soft')),
  FOREIGN KEY (career_id) REFERENCES career_roles(id) ON DELETE CASCADE,
  UNIQUE (career_id, skill_name, skill_category)
);

CREATE TABLE IF NOT EXISTS user_skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  skill_name TEXT NOT NULL,
  skill_category TEXT NOT NULL DEFAULT 'technical' CHECK (skill_category IN ('technical', 'soft', 'general')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (user_id, skill_name, skill_category)
);

CREATE TABLE IF NOT EXISTS roadmaps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  career_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  user_stage TEXT NOT NULL DEFAULT '',
  existing_skills_json TEXT NOT NULL DEFAULT '[]',
  missing_skills_json TEXT NOT NULL DEFAULT '[]',
  skill_coverage REAL NOT NULL DEFAULT 0,
  estimated_total_duration TEXT NOT NULL DEFAULT '16 weeks',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (career_id) REFERENCES career_roles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS roadmap_phases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  roadmap_id INTEGER NOT NULL,
  phase_title TEXT NOT NULL,
  description TEXT NOT NULL,
  objectives_json TEXT NOT NULL DEFAULT '[]',
  recommended_skills_json TEXT NOT NULL DEFAULT '[]',
  estimated_duration TEXT NOT NULL,
  phase_order INTEGER NOT NULL,
  FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS roadmap_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phase_id INTEGER NOT NULL,
  task_title TEXT NOT NULL,
  task_description TEXT NOT NULL DEFAULT '',
  is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
  completed_at TEXT,
  FOREIGN KEY (phase_id) REFERENCES roadmap_phases(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  career_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  expected_concepts TEXT NOT NULL DEFAULT '[]',
  sample_tip TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (career_id) REFERENCES career_roles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  career_id INTEGER NOT NULL,
  total_score REAL NOT NULL DEFAULT 0,
  max_score REAL NOT NULL DEFAULT 0,
  percentage REAL NOT NULL DEFAULT 0,
  strengths_json TEXT NOT NULL DEFAULT '[]',
  improvements_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (career_id) REFERENCES career_roles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  user_answer TEXT NOT NULL,
  score REAL NOT NULL DEFAULT 0,
  max_score REAL NOT NULL DEFAULT 10,
  matched_concepts_json TEXT NOT NULL DEFAULT '[]',
  missed_concepts_json TEXT NOT NULL DEFAULT '[]',
  feedback TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (attempt_id) REFERENCES interview_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES interview_questions(id) ON DELETE CASCADE
);

-- Useful indexes for query performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_career_skills_career_id ON career_skills(career_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user_id ON roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_phases_roadmap_id ON roadmap_phases(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_phase_id ON roadmap_tasks(phase_id);
CREATE INDEX IF NOT EXISTS idx_interview_questions_career_id ON interview_questions(career_id);
CREATE INDEX IF NOT EXISTS idx_interview_attempts_user_id ON interview_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_answers_attempt_id ON interview_answers(attempt_id);
