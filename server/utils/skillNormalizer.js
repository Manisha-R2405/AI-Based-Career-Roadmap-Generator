/**
 * Skill name normalization helpers for deterministic, case-insensitive,
 * duplicate-free skill comparison.
 */

const SKILL_ALIASES = {
  js: 'javascript',
  es6: 'javascript',
  ecmascript: 'javascript',
  ts: 'typescript',
  py: 'python',
  python3: 'python',
  html5: 'html',
  css3: 'css',
  reactjs: 'react',
  'react.js': 'react',
  node: 'node.js',
  nodejs: 'node.js',
  express: 'express.js',
  expressjs: 'express.js',
  'rest api': 'rest apis',
  restful: 'rest apis',
  'restful api': 'rest apis',
  'restful apis': 'rest apis',
  jwt: 'authentication & jwt',
  auth: 'authentication & jwt',
  authentication: 'authentication & jwt',
  oop: 'object-oriented programming',
  oops: 'object-oriented programming',
  dsa: 'data structures & algorithms',
  'data structures': 'data structures & algorithms',
  ml: 'machine learning',
  dl: 'deep learning',
  nlp: 'natural language processing',
  sklearn: 'scikit-learn',
  'scikit learn': 'scikit-learn',
  'data viz': 'data visualization',
  'data visualisation': 'data visualization',
  visualisation: 'visualization',
  viz: 'data visualization',
  postgres: 'sql',
  mysql: 'sql',
  sqlite: 'sql',
  'power bi': 'power bi or tableau',
  tableau: 'power bi or tableau',
  pytorch: 'pytorch or tensorflow',
  tensorflow: 'pytorch or tensorflow',
  django: 'django or flask',
  flask: 'django or flask',
  fastapi: 'django or flask',
  maven: 'maven or gradle',
  gradle: 'maven or gradle',
  cicd: 'ci/cd pipelines',
  'ci/cd': 'ci/cd pipelines',
  k8s: 'kubernetes',
  iac: 'infrastructure as code',
  terraform: 'infrastructure as code',
  bash: 'bash scripting',
  shell: 'bash scripting',
  'shell scripting': 'bash scripting',
  aws: 'cloud fundamentals',
  azure: 'cloud fundamentals',
  gcp: 'cloud fundamentals',
  cloud: 'cloud fundamentals',
  networking: 'networking fundamentals',
  owasp: 'owasp top 10',
  siem: 'siem & log analysis',
  accessibility: 'web accessibility',
  wcag: 'web accessibility',
  a11y: 'web accessibility',
  responsive: 'responsive design',
  agile: 'agile & scrum',
  scrum: 'agile & scrum',
  testing: 'unit testing',
  pytest: 'unit testing',
  junit: 'unit testing',
  selenium: 'automation testing',
  playwright: 'automation testing',
  cypress: 'automation testing',
  postman: 'api testing',
  llm: 'transformers & llms',
  llms: 'transformers & llms',
  transformers: 'transformers & llms',
  rag: 'transformers & llms',
  acid: 'transactions & acid',
  stats: 'statistics',
  probability: 'statistics',
  'ms excel': 'excel',
  spreadsheets: 'excel',
  spreadsheet: 'excel',
  github: 'git',
  'version control': 'git',
};

function cleanWhitespace(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeSkillKey(value) {
  const cleaned = cleanWhitespace(value).toLowerCase();
  if (!cleaned) return '';
  return SKILL_ALIASES[cleaned] || cleaned;
}

function formatSkillDisplay(value) {
  const cleaned = cleanWhitespace(value);
  return cleaned;
}

/**
 * Deduplicates an array of skill objects or strings using normalized keys.
 */
function deduplicateSkills(skills = []) {
  const seen = new Set();
  const result = [];

  for (const item of skills) {
    const rawName = typeof item === 'string' ? item : item?.skill_name || item?.name || '';
    const category = typeof item === 'object' && item?.skill_category ? item.skill_category : 'technical';
    const display = formatSkillDisplay(rawName);
    const key = normalizeSkillKey(display);
    if (!key || seen.has(`${category}:${key}`)) continue;
    seen.add(`${category}:${key}`);
    result.push({ skill_name: display, skill_category: category, normalized: key });
  }
  return result;
}

module.exports = {
  cleanWhitespace,
  normalizeSkillKey,
  formatSkillDisplay,
  deduplicateSkills,
};
