const PDFDocument = require('pdfkit');

/**
 * Draws a crisp horizontal progress bar inside the PDF document.
 */
function drawProgressBar(doc, x, y, width, height, percent, fillColor = '#4F46E5') {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  doc.save();
  doc.roundedRect(x, y, width, height, height / 2).fill('#E2E8F0');
  if (clamped > 0) {
    const fillWidth = Math.max(height, (width * clamped) / 100);
    doc.roundedRect(x, y, fillWidth, height, height / 2).fill(fillColor);
  }
  doc.restore();
}

function ensureSpace(doc, requiredHeight) {
  const bottomLimit = doc.page.height - doc.page.margins.bottom - 24;
  if (doc.y + requiredHeight > bottomLimit) {
    doc.addPage();
  }
}

/**
 * Streams a clean, professional PDF of a persisted roadmap directly to Express `res`.
 */
function generateRoadmapPdf(res, { roadmap, user, profile, career, phases, progress }) {
  const safeFileName = String(roadmap.title || 'career-roadmap')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFileName || 'career-roadmap'}.pdf"`);

  const doc = new PDFDocument({
    size: 'A4',
    margin: 46,
    bufferPages: true,
    info: {
      Title: roadmap.title,
      Author: 'AI-Based Career Roadmap Generator',
      Subject: `Personalised Career Roadmap for ${career.career_name}`,
    },
  });

  doc.pipe(res);

  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const leftX = doc.page.margins.left;

  // --- Header Banner ---
  doc.save();
  doc.roundedRect(leftX, doc.y, pageWidth, 84, 10).fill('#0F172A');
  doc
    .fillColor('#A5B4FC')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('AI-BASED CAREER ROADMAP GENERATOR', leftX + 20, doc.y + 18, { lineBreak: false });
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(17)
    .text(roadmap.title, leftX + 20, doc.y + 34, { width: pageWidth - 40, lineBreak: false, ellipsis: true });
  const genDate = new Date(roadmap.created_at || Date.now()).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc
    .fillColor('#CBD5E1')
    .font('Helvetica')
    .fontSize(9.5)
    .text(`Target Role: ${career.career_name}   |   Estimated Duration: ${roadmap.estimated_total_duration}   |   Generated: ${genDate}`, leftX + 20, doc.y + 60, {
      width: pageWidth - 40,
      lineBreak: false,
    });
  doc.restore();
  doc.y += 102;

  // --- Learner Profile Summary Card ---
  doc.save();
  const profileBoxY = doc.y;
  doc.roundedRect(leftX, profileBoxY, pageWidth, 74, 8).fillAndStroke('#F8FAFC', '#E2E8F0');
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11).text('Learner Profile', leftX + 14, profileBoxY + 11);

  const stageText =
    roadmap.user_stage ||
    [profile?.user_category, profile?.education_level, profile?.current_year].filter(Boolean).join(' • ') ||
    'Not specified';

  doc.fillColor('#334155').font('Helvetica').fontSize(9.5);
  doc.text(`Name: ${user.name}`, leftX + 14, profileBoxY + 30, { width: pageWidth / 2 - 20 });
  doc.text(`Email: ${user.email}`, leftX + 14, profileBoxY + 46, { width: pageWidth / 2 - 20 });
  doc.text(`Stage: ${stageText}`, leftX + pageWidth / 2, profileBoxY + 30, { width: pageWidth / 2 - 14 });
  doc.text(`Domain / Interests: ${profile?.interests || career.domain}`, leftX + pageWidth / 2, profileBoxY + 46, {
    width: pageWidth / 2 - 14,
  });
  doc.restore();
  doc.y = profileBoxY + 90;

  // --- Metrics & Progress Row ---
  const cardGap = 12;
  const cardW = (pageWidth - cardGap) / 2;
  const metricY = doc.y;

  // Skill Coverage Box
  doc.save();
  doc.roundedRect(leftX, metricY, cardW, 66, 8).fillAndStroke('#FFFFFF', '#E2E8F0');
  doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8.5).text('SKILL COVERAGE', leftX + 14, metricY + 12);
  doc.fillColor('#4F46E5').font('Helvetica-Bold').fontSize(18).text(`${roadmap.skill_coverage}%`, leftX + 14, metricY + 24);
  drawProgressBar(doc, leftX + 14, metricY + 49, cardW - 28, 7, roadmap.skill_coverage, '#4F46E5');
  doc.restore();

  // Overall Task Progress Box
  doc.save();
  doc.roundedRect(leftX + cardW + cardGap, metricY, cardW, 66, 8).fillAndStroke('#FFFFFF', '#E2E8F0');
  doc
    .fillColor('#64748B')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text('ROADMAP PROGRESS', leftX + cardW + cardGap + 14, metricY + 12);
  doc
    .fillColor('#059669')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text(
      `${progress.overall_progress}% (${progress.completed_tasks}/${progress.total_tasks} tasks)`,
      leftX + cardW + cardGap + 14,
      metricY + 24,
      { width: cardW - 28 }
    );
  drawProgressBar(
    doc,
    leftX + cardW + cardGap + 14,
    metricY + 49,
    cardW - 28,
    7,
    progress.overall_progress,
    '#10B981'
  );
  doc.restore();

  doc.y = metricY + 82;

  // --- Skill-Gap Summary ---
  const existingSkills = roadmap.existing_skills || [];
  const missingSkills = roadmap.missing_skills || [];

  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text('Skill-Gap Analysis Summary', leftX, doc.y);
  doc.moveDown(0.4);

  const existingList = existingSkills.length
    ? existingSkills.map((s) => (typeof s === 'string' ? s : s.skill_name)).join(', ')
    : 'None matched yet';
  const missingList = missingSkills.length
    ? missingSkills.map((s) => (typeof s === 'string' ? s : s.skill_name)).join(', ')
    : 'All listed required skills are covered!';

  doc.fillColor('#047857').font('Helvetica-Bold').fontSize(9.5).text('Existing Skills Covered:', leftX, doc.y, { continued: true });
  doc.fillColor('#1E293B').font('Helvetica').text(`  ${existingList}`);
  doc.moveDown(0.35);

  doc.fillColor('#C2410C').font('Helvetica-Bold').fontSize(9.5).text('Missing Skills (Focus Areas):', leftX, doc.y, { continued: true });
  doc.fillColor('#1E293B').font('Helvetica').text(`  ${missingList}`);
  doc.moveDown(0.9);

  // --- Phases & Tasks ---
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12.5).text('Structured Learning Roadmap', leftX, doc.y);
  doc.moveDown(0.5);

  for (const phase of phases) {
    ensureSpace(doc, 105);

    const pStartY = doc.y;
    const pCompleted = phase.tasks.filter((t) => t.is_completed).length;
    const pTotal = phase.tasks.length;
    const pPct = pTotal > 0 ? Math.round((pCompleted / pTotal) * 100) : 0;

    // Phase header strip
    doc.save();
    doc.roundedRect(leftX, pStartY, pageWidth, 34, 6).fill('#EEF2FF');
    doc
      .fillColor('#1E1B4B')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(phase.phase_title, leftX + 12, pStartY + 10, { width: pageWidth - 190 });
    doc
      .fillColor('#4338CA')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(`${phase.estimated_duration}  •  ${pPct}% Done (${pCompleted}/${pTotal})`, leftX + pageWidth - 172, pStartY + 12, {
        width: 160,
        align: 'right',
      });
    doc.restore();
    doc.y = pStartY + 42;

    if (phase.description) {
      doc.fillColor('#475569').font('Helvetica').fontSize(9).text(phase.description, leftX + 6, doc.y, { width: pageWidth - 12 });
      doc.moveDown(0.3);
    }

    if (phase.recommended_skills && phase.recommended_skills.length > 0) {
      doc
        .fillColor('#334155')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(`Key Skills: `, leftX + 6, doc.y, { continued: true })
        .font('Helvetica')
        .text(phase.recommended_skills.join(', '));
      doc.moveDown(0.4);
    }

    for (const task of phase.tasks) {
      ensureSpace(doc, 38);
      const isDone = Boolean(task.is_completed);
      const statusLabel = isDone ? '[DONE]' : '[PENDING]';
      const statusColor = isDone ? '#059669' : '#64748B';

      const taskY = doc.y;
      doc
        .fillColor(statusColor)
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(statusLabel, leftX + 10, taskY, { width: 52 });
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(task.task_title, leftX + 64, taskY, { width: pageWidth - 72 });
      if (task.task_description) {
        doc
          .fillColor('#475569')
          .font('Helvetica')
          .fontSize(8.5)
          .text(task.task_description, leftX + 64, doc.y + 1, { width: pageWidth - 72 });
      }
      doc.moveDown(0.45);
    }

    doc.moveDown(0.6);
  }

  // --- Footer / Transparency note on every page ---
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc
      .fillColor('#94A3B8')
      .font('Helvetica')
      .fontSize(8)
      .text(
        `AI-Based Career Roadmap Generator (Rule-based Personalisation)  •  CodeBind Technologies Internship Project  •  Page ${i + 1} of ${range.count}`,
        leftX,
        doc.page.height - 32,
        { width: pageWidth, align: 'center', lineBreak: false }
      );
  }

  doc.end();
}

module.exports = { generateRoadmapPdf };
