/* eslint-disable no-console */
const assert = require('node:assert/strict');
const app = require('../app');
const { getDb, closeDb } = require('../config/database');

async function request(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, buffer: buf };
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data };
}

async function runTests() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const results = [];
  const createdEmails = [];

  const test = async (name, fn) => {
    try {
      await fn();
      results.push({ name, passed: true });
      console.log(`PASS: ${name}`);
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
      console.error(`FAIL: ${name} -> ${err.message}`);
    }
  };

  try {
    const suffix = Date.now();
    const emailA = `qa_user_a_${suffix}@test.local`;
    const emailB = `qa_user_b_${suffix}@test.local`;
    createdEmails.push(emailA, emailB);

    let tokenA = '';
    let tokenB = '';
    let dsCareerId = null;
    let feCareerId = null;
    let roadmapAId = null;
    let roadmapBId = null;
    let firstTaskId = null;
    let attemptAId = null;

    await test('Health check returns SQLite healthy status', async () => {
      const r = await request(baseUrl, '/api/health');
      assert.equal(r.status, 200);
      assert.equal(r.data.status, 'healthy');
      assert.equal(r.data.database, 'SQLite');
    });

    await test('Auth: protected routes reject missing token (401)', async () => {
      const routes = ['/api/auth/me', '/api/profile', '/api/roadmaps', '/api/dashboard/summary', '/api/interview/history'];
      for (const path of routes) {
        const r = await request(baseUrl, path);
        assert.equal(r.status, 401, `Expected 401 on ${path}, got ${r.status}`);
      }
    });

    await test('Auth: register new user succeeds (201) and hashes password', async () => {
      const r = await request(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          name: 'QA Student A',
          email: emailA,
          password: 'Password123!',
          confirmPassword: 'Password123!',
        },
      });
      assert.equal(r.status, 201);
      assert.ok(r.data.token);
      tokenA = r.data.token;

      const db = getDb();
      const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(emailA);
      assert.ok(row && row.password_hash.startsWith('$2'));
      assert.notEqual(row.password_hash, 'Password123!');
    });

    await test('Auth: duplicate registration blocked with exact message (409)', async () => {
      const r = await request(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          name: 'QA Duplicate',
          email: emailA.toUpperCase(),
          password: 'Password123!',
          confirmPassword: 'Password123!',
        },
      });
      assert.equal(r.status, 409);
      assert.equal(r.data.message, 'Account already exists. Please log in.');
    });

    await test('Auth: invalid login returns 401', async () => {
      const r = await request(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: emailA, password: 'WrongPassword!' },
      });
      assert.equal(r.status, 401);
    });

    await test('Auth: valid login succeeds and /api/auth/me returns user', async () => {
      const r = await request(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: emailA, password: 'Password123!' },
      });
      assert.equal(r.status, 200);
      assert.ok(r.data.token);
      tokenA = r.data.token;

      const me = await request(baseUrl, '/api/auth/me', { token: tokenA });
      assert.equal(me.status, 200);
      assert.equal(me.data.user.email, emailA);
    });

    await test('Careers: catalog has all 17 roles with skills & learning areas', async () => {
      const r = await request(baseUrl, '/api/careers');
      assert.equal(r.status, 200);
      assert.ok(r.data.careers.length >= 17, `Expected >= 17 careers, got ${r.data.careers.length}`);

      const ds = r.data.careers.find((c) => c.career_name === 'Data Scientist');
      const fe = r.data.careers.find((c) => c.career_name === 'Frontend Developer');
      assert.ok(ds && ds.technical_skills.length > 0 && ds.soft_skills.length > 0);
      assert.ok(fe && fe.technical_skills.length > 0);
      dsCareerId = ds.id;
      feCareerId = fe.id;

      const detail = await request(baseUrl, `/api/careers/${dsCareerId}`);
      assert.equal(detail.status, 200);
      assert.equal(detail.data.career.career_name, 'Data Scientist');
    });

    await test('Profile: create, retrieve, and edit skills cleanly', async () => {
      const createRes = await request(baseUrl, '/api/profile', {
        method: 'POST',
        token: tokenA,
        body: {
          name: 'QA Student A',
          education_level: 'B.Tech / Bachelor of Technology',
          department: 'Computer Science and Engineering',
          current_year: '1st Year',
          graduation_year: '2029',
          user_category: 'Undergraduate student',
          interests: 'Healthcare Analytics, Visualization',
          preferred_domain: 'Data & Analytics',
          target_career: 'Data Scientist',
          technical_skills: ['  python  ', 'EXCEL', 'Python'],
          soft_skills: ['communication'],
        },
      });
      assert.equal(createRes.status, 201);
      // Duplicates removed cleanly
      assert.equal(createRes.data.technical_skills.length, 2);
      assert.equal(createRes.data.completion, 100);

      const getRes = await request(baseUrl, '/api/profile', { token: tokenA });
      assert.equal(getRes.status, 200);
      assert.equal(getRes.data.profile.target_career, 'Data Scientist');

      const updateRes = await request(baseUrl, '/api/profile', {
        method: 'PUT',
        token: tokenA,
        body: {
          name: 'QA Student A Updated',
          education_level: 'B.Tech / Bachelor of Technology',
          department: 'Computer Science and Engineering',
          current_year: '1st Year',
          graduation_year: '2029',
          user_category: 'Undergraduate student',
          interests: 'Healthcare Analytics, Visualization',
          preferred_domain: 'Data & Analytics',
          target_career: 'Data Scientist',
          technical_skills: ['python', 'excel'],
          soft_skills: ['communication'],
        },
      });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.data.user.name, 'QA Student A Updated');
    });

    await test('Skill-gap analysis: normalizes skills and computes exact coverage formula', async () => {
      const r = await request(baseUrl, '/api/skills/analyze', {
        method: 'POST',
        token: tokenA,
        body: { career_id: dsCareerId },
      });
      assert.equal(r.status, 200);
      const a = r.data.analysis;
      assert.equal(a.matched_count, 3); // Python, Excel, Communication
      assert.equal(a.matched_count + a.missing_count, a.total_required);
      const expectedPct = Math.round((a.matched_count / a.total_required) * 1000) / 10;
      assert.equal(a.skill_coverage, expectedPct);

      const missingNames = a.missing_skills.map((s) => s.skill_name);
      assert.ok(missingNames.includes('SQL'));
      assert.ok(missingNames.includes('Machine Learning'));
      assert.ok(missingNames.includes('Statistics'));

      // Verify JS alias normalization
      const feRes = await request(baseUrl, '/api/skills/analyze', {
        method: 'POST',
        token: tokenA,
        body: { career_id: feCareerId, skills: ['js', 'html5', 'CSS3'] },
      });
      assert.equal(feRes.status, 200);
      const matchedFe = feRes.data.analysis.existing_skills.map((s) => s.skill_name);
      assert.ok(matchedFe.includes('JavaScript'));
      assert.ok(matchedFe.includes('HTML'));
      assert.ok(matchedFe.includes('CSS'));
    });

    await test('Roadmap: generates personalised 5-phase roadmap reflecting missing skills', async () => {
      const r = await request(baseUrl, '/api/roadmaps/generate', {
        method: 'POST',
        token: tokenA,
        body: { career_id: dsCareerId },
      });
      assert.equal(r.status, 201);
      roadmapAId = r.data.roadmap.id;
      assert.equal(r.data.phases.length, 5);
      assert.ok(r.data.roadmap.total_tasks >= 15);
      firstTaskId = r.data.phases[0].tasks[0].id;

      // Ensure missing skills appear in generated task titles
      const allTaskTitles = r.data.phases
        .flatMap((p) => p.tasks)
        .map((t) => t.task_title)
        .join(' | ');
      assert.ok(allTaskTitles.includes('SQL'));
      assert.ok(allTaskTitles.includes('Healthcare Analytics'));
    });

    await test('Roadmap: different user profile receives a different roadmap', async () => {
      const regB = await request(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          name: 'QA Scholar B',
          email: emailB,
          password: 'Password123!',
          confirmPassword: 'Password123!',
        },
      });
      tokenB = regB.data.token;

      await request(baseUrl, '/api/profile', {
        method: 'POST',
        token: tokenB,
        body: {
          name: 'QA Scholar B',
          education_level: 'Ph.D / Doctoral',
          department: 'Artificial Intelligence',
          current_year: 'Year 2',
          graduation_year: '2028',
          user_category: 'Research scholar',
          interests: 'Climate Modeling',
          preferred_domain: 'Data & Analytics',
          target_career: 'Data Scientist',
          technical_skills: ['Python', 'SQL', 'Statistics', 'Pandas', 'NumPy'],
          soft_skills: ['Critical Thinking', 'Curiosity'],
        },
      });

      const rB = await request(baseUrl, '/api/roadmaps/generate', {
        method: 'POST',
        token: tokenB,
        body: { career_id: dsCareerId },
      });
      assert.equal(rB.status, 201);
      roadmapBId = rB.data.roadmap.id;

      const rA = await request(baseUrl, `/api/roadmaps/${roadmapAId}`, { token: tokenA });
      assert.notEqual(rA.data.roadmap.title, rB.data.roadmap.title);
      assert.ok(rB.data.roadmap.skill_coverage > rA.data.roadmap.skill_coverage);
      assert.ok(rB.data.phases[4].phase_title.includes('Publications'));
    });

    await test('Tasks: mark completed, verify progress formula, revert to pending', async () => {
      const completeRes = await request(baseUrl, `/api/tasks/${firstTaskId}/complete`, {
        method: 'PUT',
        token: tokenA,
      });
      assert.equal(completeRes.status, 200);
      assert.equal(completeRes.data.progress.completed_tasks, 1);
      const expected = Math.round((1 / completeRes.data.progress.total_tasks) * 1000) / 10;
      assert.equal(completeRes.data.progress.overall_progress, expected);

      // Re-fetch to confirm SQLite persistence
      const reloadRes = await request(baseUrl, `/api/roadmaps/${roadmapAId}`, { token: tokenA });
      assert.equal(reloadRes.data.roadmap.completed_tasks, 1);

      const pendingRes = await request(baseUrl, `/api/tasks/${firstTaskId}/pending`, {
        method: 'PUT',
        token: tokenA,
      });
      assert.equal(pendingRes.status, 200);
      assert.equal(pendingRes.data.progress.completed_tasks, 0);
      assert.equal(pendingRes.data.progress.overall_progress, 0);
    });

    await test('Interview: load questions, reject empty submit, evaluate & store attempt', async () => {
      const qRes = await request(baseUrl, `/api/interview/questions/${dsCareerId}`, { token: tokenA });
      assert.equal(qRes.status, 200);
      assert.equal(qRes.data.evaluation_mode, 'rule-based');
      assert.ok(qRes.data.questions.length >= 6);

      const emptySub = await request(baseUrl, '/api/interview/submit', {
        method: 'POST',
        token: tokenA,
        body: { career_id: dsCareerId, answers: [{ question_id: qRes.data.questions[0].id, user_answer: '   ' }] },
      });
      assert.equal(emptySub.status, 400);

      const q1 = qRes.data.questions[0];
      const q2 = qRes.data.questions[1];
      const subRes = await request(baseUrl, '/api/interview/submit', {
        method: 'POST',
        token: tokenA,
        body: {
          career_id: dsCareerId,
          answers: [
            {
              question_id: q1.id,
              user_answer:
                'The bias-variance tradeoff explains why overly simple models suffer underfitting while high complexity models cause overfitting. For example, we compare training error against validation error and apply regularization to generalize better.',
            },
            {
              question_id: q2.id,
              user_answer:
                'For imbalanced fraud datasets accuracy is misleading because predicting zero always scores 99 percent. Instead we evaluate precision, recall, F1 score, and ROC-AUC or PR-AUC to catch false negatives.',
            },
          ],
        },
      });
      assert.equal(subRes.status, 201);
      assert.ok(subRes.data.attempt.total_score > 10);
      assert.equal(subRes.data.attempt.answers.length, 2);
      attemptAId = subRes.data.attempt.id;

      const histRes = await request(baseUrl, '/api/interview/history', { token: tokenA });
      assert.equal(histRes.status, 200);
      assert.equal(histRes.data.history.length, 1);
    });

    await test('PDF Export: returns valid binary PDF with correct headers', async () => {
      const pdfRes = await request(baseUrl, `/api/roadmaps/${roadmapAId}/pdf`, { token: tokenA });
      assert.equal(pdfRes.status, 200);
      assert.ok(pdfRes.headers.get('content-type').includes('application/pdf'));
      assert.ok(pdfRes.headers.get('content-disposition').includes('attachment;'));
      assert.ok(pdfRes.buffer.length > 1500, `PDF unexpectedly small: ${pdfRes.buffer.length} bytes`);
      assert.equal(pdfRes.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
    });

    await test('Dashboard: aggregates real database statistics', async () => {
      const dash = await request(baseUrl, '/api/dashboard/summary', { token: tokenA });
      assert.equal(dash.status, 200);
      assert.equal(dash.data.total_roadmaps, 1);
      assert.equal(dash.data.interview_summary.total_attempts, 1);
      assert.equal(dash.data.current_roadmap.id, roadmapAId);
    });

    await test('Authorization: User B cannot access or modify User A private records', async () => {
      const r1 = await request(baseUrl, `/api/roadmaps/${roadmapAId}`, { token: tokenB });
      assert.equal(r1.status, 404);

      const r2 = await request(baseUrl, `/api/tasks/${firstTaskId}/complete`, {
        method: 'PUT',
        token: tokenB,
      });
      assert.equal(r2.status, 404);

      const r3 = await request(baseUrl, `/api/roadmaps/${roadmapAId}/pdf`, { token: tokenB });
      assert.equal(r3.status, 404);

      const r4 = await request(baseUrl, `/api/roadmaps/${roadmapAId}`, {
        method: 'DELETE',
        token: tokenB,
      });
      assert.equal(r4.status, 404);

      const r5 = await request(baseUrl, `/api/interview/history/${attemptAId}`, { token: tokenB });
      assert.equal(r5.status, 404);

      // Verify roadmapB still accessible to B
      const rB = await request(baseUrl, `/api/roadmaps/${roadmapBId}`, { token: tokenB });
      assert.equal(rB.status, 200);
    });

    await test('Demo user login works with seeded credentials', async () => {
      const demo = await request(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'demo@careerroadmap.local', password: 'Demo@1234' },
      });
      assert.equal(demo.status, 200);
      assert.equal(demo.data.hasProfile, true);
    });
  } finally {
    // Cleanup temporary test accounts (cascades delete profiles, skills, roadmaps, tasks, attempts)
    const db = getDb();
    for (const email of createdEmails) {
      db.prepare('DELETE FROM users WHERE email = ?').run(email);
    }
    server.close();
    closeDb();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  console.log(`\nSummary: ${passed}/${results.length} tests passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
