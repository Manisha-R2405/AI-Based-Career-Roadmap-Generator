const { safeJsonParse } = require('../utils/validators');

/**
 * Dynamic rule-based personalised roadmap generator.
 * Adapts duration, phase emphasis, objectives, and tasks based on:
 *   - user_category (UG, PG, Fresher, Working professional, Research scholar)
 *   - education_level, department, current_year
 *   - existing_skills (fast-tracked revision)
 *   - missing_skills (primary focus of Phase 1–3)
 *   - interests & preferred_domain (woven into practical projects)
 *   - target career role metadata
 */
function parseInterestThemes(interestsText, preferredDomain) {
  const combined = [interestsText, preferredDomain]
    .filter(Boolean)
    .join(', ')
    .split(/[,;/|]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  return [...new Set(combined)].slice(0, 3);
}

function getStageConfig(profile = {}) {
  const category = (profile.user_category || 'Undergraduate student').trim();
  const year = (profile.current_year || '').trim().toLowerCase();

  const isEarlyStudent =
    category === 'Undergraduate student' &&
    (year.includes('1') || year.includes('first') || year.includes('2') || year.includes('second'));

  if (category === 'Research scholar') {
    return {
      label: 'Research Scholar Track',
      durations: ['2 weeks', '4 weeks', '5 weeks', '4 weeks', '3 weeks'],
      totalWeeks: 18,
      foundationTone: 'Build rigorous theoretical and experimental foundations',
      projectPrefix: 'Research Prototype:',
      careerPhaseTitle: 'Phase 5: Publications, Seminars & R&D Interview Readiness',
      careerTasks: [
        {
          title: 'Write a concise technical literature note & benchmark table',
          description:
            'Summarize state-of-the-art approaches, open limitations, and measurable baselines aligned with your target research role.',
        },
        {
          title: 'Polish reproducible GitHub repository and research portfolio',
          description:
            'Include clean README, environment pins, evaluation scripts, and clear visualizations from your capstone prototype.',
        },
        {
          title: 'Prepare a 10-minute technical seminar deck on your key project',
          description:
            'Practice presenting hypotheses, methodology, ablation results, and limitations clearly to peer reviewers.',
        },
      ],
    };
  }

  if (category === 'Working professional') {
    return {
      label: 'Career Transition / Upskilling Track',
      durations: ['2 weeks', '4 weeks', '4 weeks', '3 weeks', '2 weeks'],
      totalWeeks: 15,
      foundationTone: 'Bridge prior industry experience directly into target role essentials',
      projectPrefix: 'Production-Ready:',
      careerPhaseTitle: 'Phase 5: Role Transition, Portfolio & Technical Interviews',
      careerTasks: [
        {
          title: 'Craft a role-transition narrative and quantified resume',
          description:
            'Reframe past professional achievements around outcomes, technical ownership, and skills aligned to the new role.',
        },
        {
          title: 'Complete two timed system/scenario interview simulations',
          description:
            'Use the Interview Preparation module to practice architecture, trade-offs, and behavioral storytelling.',
        },
        {
          title: 'Prepare concise case-study walkthroughs of your portfolio projects',
          description:
            'Highlight requirements, design choices, testing strategy, and lessons learned.',
        },
      ],
    };
  }

  if (category === 'Postgraduate student') {
    return {
      label: 'Postgraduate Specialisation Track',
      durations: ['2 weeks', '4 weeks', '5 weeks', '3 weeks', '3 weeks'],
      totalWeeks: 17,
      foundationTone: 'Consolidate advanced fundamentals with academic rigor',
      projectPrefix: 'Applied Capstone:',
      careerPhaseTitle: 'Phase 5: Specialised Interviews & Placement Readiness',
      careerTasks: [
        {
          title: 'Align thesis/capstone narrative with target industry expectations',
          description:
            'Translate academic contributions into clear engineering or analytical business impact.',
        },
        {
          title: 'Build a targeted technical resume & LinkedIn profile',
          description:
            'Highlight core skills, published/applied projects, and measurable outcomes for recruiters.',
        },
        {
          title: 'Run career-specific mock interviews and review gap feedback',
          description:
            'Practice technical, scenario-based, and HR questions until consistently scoring above 75%.',
        },
      ],
    };
  }

  if (category === 'Fresher') {
    return {
      label: 'Fresher Job-Readiness Track',
      durations: ['3 weeks', '4 weeks', '4 weeks', '3 weeks', '3 weeks'],
      totalWeeks: 17,
      foundationTone: 'Turn classroom knowledge into consistent hands-on job readiness',
      projectPrefix: 'Portfolio Project:',
      careerPhaseTitle: 'Phase 5: Job Applications, Aptitude & Interview Preparation',
      careerTasks: [
        {
          title: 'Create an ATS-friendly resume featuring verified skills and projects',
          description:
            'Showcase deployed projects, tech stack, GitHub links, and measurable learning milestones.',
        },
        {
          title: 'Practice aptitude, core fundamentals, and HR communication rounds',
          description:
            'Review structured problem-solving explanations, STAR-method answers, and role-fit questions.',
        },
        {
          title: 'Complete mock interviews in the Interview Preparation module',
          description:
            'Evaluate answers across technical and practical scenario questions and revisit missed concepts.',
        },
      ],
    };
  }

  if (isEarlyStudent) {
    return {
      label: `Undergraduate Foundation Track (${profile.current_year || 'Early Year'})`,
      durations: ['4 weeks', '5 weeks', '4 weeks', '3 weeks', '3 weeks'],
      totalWeeks: 19,
      foundationTone: 'Develop deep, lasting fundamentals before jumping to advanced tools',
      projectPrefix: 'Guided Mini-Project:',
      careerPhaseTitle: 'Phase 5: Internship Readiness, GitHub & Early Interviews',
      careerTasks: [
        {
          title: 'Publish your learning journey and mini-projects on GitHub',
          description:
            'Maintain clean commit history, screenshots, and setup guides so internship reviewers can inspect your code.',
        },
        {
          title: 'Build a beginner-friendly 1-page technical resume',
          description:
            'Include coursework, hands-on projects, certifications, and newly acquired roadmap skills.',
        },
        {
          title: 'Practice foundational interview questions for summer internships',
          description:
            'Focus on clearly explaining basic concepts, debugging steps, and willingness to learn.',
        },
      ],
    };
  }

  // Upper-year Undergraduate (3rd / 4th / Final year)
  return {
    label: `Undergraduate Placement Track (${profile.current_year || 'Senior Year'})`,
    durations: ['3 weeks', '4 weeks', '4 weeks', '3 weeks', '3 weeks'],
    totalWeeks: 17,
    foundationTone: 'Strengthen core competencies rapidly with placement milestones in mind',
    projectPrefix: 'Placement Project:',
    careerPhaseTitle: 'Phase 5: Campus Placements & Technical Interview Mastery',
    careerTasks: [
      {
        title: 'Finalize a placement-ready resume highlighting role-aligned projects',
        description:
          'Tailor keywords and bullet points directly to your target role requirements and live project demos.',
      },
      {
        title: 'Practice aptitude, core CS concepts, and live problem-solving',
        description:
          'Time yourself on technical fundamentals and verbalize trade-offs clearly during mock walkthroughs.',
      },
      {
        title: 'Complete a full mock interview cycle and address weak concepts',
        description:
          'Submit answers in the Interview Preparation module and revise any missed concepts reported by the evaluator.',
      },
    ],
  };
}

function createSkillLearningTask(skillName, careerName) {
  return {
    title: `Learn & practice ${skillName}`,
    description: `Study core concepts, syntax, and best practices of ${skillName} as applied to ${careerName}. Complete at least 3 hands-on exercises or a mini demo.`,
  };
}

function generatePersonalizedRoadmap({ user, profile, career, skillAnalysis }) {
  const stage = getStageConfig(profile);
  const interestThemes = parseInterestThemes(profile?.interests, profile?.preferred_domain);
  const themeLabel = interestThemes.length > 0 ? interestThemes[0] : career.domain;

  const learningAreas = safeJsonParse(career.learning_areas, []);
  const responsibilities = safeJsonParse(career.responsibilities, []);

  const existingTech = (skillAnalysis.existing_skills || [])
    .filter((s) => s.skill_category === 'technical')
    .map((s) => s.skill_name);
  const missingTech = (skillAnalysis.missing_technical_skills || []).map((s) => s.skill_name);
  const missingSoft = (skillAnalysis.missing_soft_skills || []).map((s) => s.skill_name);

  // Split missing technical skills into core foundations (first 1-2) vs deeper skill development
  const foundationMissing = missingTech.slice(0, Math.min(2, missingTech.length));
  const coreDevMissing = missingTech.slice(foundationMissing.length);

  // Phase 1: Foundation Learning
  const phase1Tasks = [];
  if (existingTech.length > 0) {
    phase1Tasks.push({
      title: `Fast-track review of existing skills (${existingTech.slice(0, 4).join(', ')})`,
      description: `Because your profile already includes ${existingTech.join(', ')}, spend a focused sprint revising edge cases and verifying how each connects to ${career.career_name} workflows.`,
    });
  } else {
    phase1Tasks.push({
      title: `Explore ${career.career_name} role overview & learning environment`,
      description: `Set up your primary IDE, version control, and local workspace. Review core responsibilities including: ${responsibilities[0] || 'delivering reliable solutions'}.`,
    });
  }

  for (const skill of foundationMissing) {
    phase1Tasks.push(createSkillLearningTask(skill, career.career_name));
  }

  phase1Tasks.push({
    title: `Complete core concept notes: ${learningAreas[0] || `${career.career_name} Fundamentals`}`,
    description: `${stage.foundationTone}. Document concise notes, key terminology, and small runnable examples.`,
  });

  if (profile?.department) {
    phase1Tasks.push({
      title: `Map ${profile.department} coursework to ${career.career_name} fundamentals`,
      description: `Connect academic concepts you have already encountered (${profile.education_level || 'your degree'}) with practical ${career.career_name} tasks.`,
    });
  }

  // Phase 2: Skill Development (Primary missing technical skills focus)
  const phase2Tasks = [];
  if (coreDevMissing.length > 0) {
    for (const skill of coreDevMissing.slice(0, 6)) {
      phase2Tasks.push(createSkillLearningTask(skill, career.career_name));
    }
  } else if (missingTech.length > 0) {
    for (const skill of missingTech) {
      phase2Tasks.push({
        title: `Deepen practical mastery in ${skill}`,
        description: `Go beyond basics by building structured exercises and debugging realistic problems with ${skill}.`,
      });
    }
  } else {
    phase2Tasks.push({
      title: `Deepen architecture & best practices across ${career.career_name} tools`,
      description: `You already cover all listed technical skills! Practice writing clean, testable, production-grade modules and refining edge-case handling.`,
    });
    phase2Tasks.push({
      title: `Master key area: ${learningAreas[1] || 'Applied tooling and integrations'}`,
      description: `Create a reusable template or starter workflow incorporating industry conventions.`,
    });
  }

  phase2Tasks.push({
    title: `Complete guided lab covering ${learningAreas[1] || 'integrated skill practice'}`,
    description: `Combine at least two role skills in a small working exercise and commit your solution cleanly to Git.`,
  });

  // Phase 3: Practical Projects (Weave user interests + missing skills)
  const primaryGapLabel =
    missingTech.slice(0, 3).join(', ') || existingTech.slice(0, 3).join(', ') || career.career_name;

  const phase3Tasks = [
    {
      title: `${stage.projectPrefix} Build a focused ${themeLabel} mini-application`,
      description: `Apply ${primaryGapLabel} to solve a practical ${themeLabel} problem. Document requirements, setup instructions, and screenshots.`,
    },
    {
      title: `${stage.projectPrefix} Develop an end-to-end ${career.career_name} capstone`,
      description: `Design, implement, and test a portfolio-worthy project covering core responsibilities (${responsibilities[1] || 'real-world problem solving'}). Incorporate ${interestThemes.length > 1 ? interestThemes[1] : 'clear user feedback and error handling'}.`,
    },
    {
      title: 'Test, debug, and refactor your portfolio projects',
      description: `Write test checks, fix edge cases, remove dead code, and verify usability across common inputs or screen sizes.`,
    },
    {
      title: 'Publish documentation & live/demo walkthrough',
      description: `Write a clear README explaining the problem statement, architecture, tools used, and sample outputs for reviewers.`,
    },
  ];

  // Phase 4: Advanced Preparation (+ Missing soft skills!)
  const phase4Tasks = [
    {
      title: `Deep dive into ${learningAreas[3] || `${career.career_name} optimization & quality`}`,
      description: `Study performance bottlenecks, security/reliability checks, and structured debugging methodologies relevant to ${career.career_name}.`,
    },
    {
      title: `Complete intermediate/hard problem-solving practice sets`,
      description: `Solve practical scenario questions and explain your reasoning, assumptions, and trade-offs step by step.`,
    },
  ];

  if (missingSoft.length > 0) {
    phase4Tasks.push({
      title: `Strengthen soft skills: ${missingSoft.join(', ')}`,
      description: `Practice presenting technical decisions concisely, writing clear documentation, and reviewing work constructively with peers or mentors.`,
    });
  } else {
    phase4Tasks.push({
      title: 'Lead a peer code/design review or mock walkthrough',
      description: `Leverage your existing soft-skill strengths by articulating architecture decisions and giving structured feedback.`,
    });
  }

  phase4Tasks.push({
    title: `Review ${learningAreas[4] || 'deployment, testing & maintenance'}`,
    description: `Prepare a checklist covering environment config, validation, automated checks, and safe release workflows.`,
  });

  // Phase 5: Career and Interview Preparation
  const phase5Tasks = [
    ...stage.careerTasks,
    {
      title: `Attempt the ${career.career_name} interview question bank`,
      description: `Use the built-in Interview Preparation module to submit answers across Fundamental, Technical, Practical Scenario, Problem Solving, and HR categories.`,
    },
  ];

  const phases = [
    {
      phase_order: 1,
      phase_title: 'Phase 1: Foundation Learning',
      description: `Establish solid grounding for ${career.career_name}. ${
        existingTech.length > 0
          ? `Your existing skills (${existingTech.slice(0, 4).join(', ')}) are condensed into revision so you move faster.`
          : 'Starts cleanly from essentials with guided setup.'
      }`,
      objectives: [
        `Master ${career.career_name} core fundamentals`,
        foundationMissing.length > 0
          ? `Close initial gaps in ${foundationMissing.join(' & ')}`
          : 'Consolidate existing foundation skills',
        'Build consistent study & version-control habits',
      ],
      recommended_skills:
        foundationMissing.length > 0 ? foundationMissing : existingTech.slice(0, 3),
      estimated_duration: stage.durations[0],
      tasks: phase1Tasks,
    },
    {
      phase_order: 2,
      phase_title: 'Phase 2: Skill Development',
      description:
        missingTech.length > 0
          ? `Dedicated focus on closing your missing technical skills: ${missingTech.join(', ')}.`
          : 'Deepen mastery across every core tool and engineering workflow for this role.',
      objectives: [
        missingTech.length > 0
          ? `Develop hands-on proficiency in ${missingTech.slice(0, 4).join(', ')}`
          : 'Strengthen depth and clean engineering habits',
        'Apply skills through practical labs and Git commits',
      ],
      recommended_skills:
        coreDevMissing.length > 0
          ? coreDevMissing
          : missingTech.length > 0
          ? missingTech
          : existingTech.slice(0, 4),
      estimated_duration: stage.durations[1],
      tasks: phase2Tasks,
    },
    {
      phase_order: 3,
      phase_title: 'Phase 3: Practical Projects',
      description: `Apply learned skills to real-world portfolio projects tailored around your interests (${
        interestThemes.join(', ') || career.domain
      }).`,
      objectives: [
        'Build and validate 2 practical portfolio projects',
        'Integrate missing skills in realistic scenarios',
        'Publish clean documentation and reproducible setup steps',
      ],
      recommended_skills: missingTech.slice(0, 4).length > 0 ? missingTech.slice(0, 4) : existingTech.slice(0, 4),
      estimated_duration: stage.durations[2],
      tasks: phase3Tasks,
    },
    {
      phase_order: 4,
      phase_title: 'Phase 4: Advanced Preparation',
      description:
        'Elevate from building working prototypes to producing reliable, well-tested, well-communicated solutions.',
      objectives: [
        'Improve analytical problem solving and optimization skills',
        missingSoft.length > 0
          ? `Develop ${missingSoft.join(', ')}`
          : 'Refine technical communication and review leadership',
        'Prepare for real-world quality, testing, and security expectations',
      ],
      recommended_skills:
        missingSoft.length > 0 ? missingSoft : ['Problem Solving', 'Testing', 'Documentation'],
      estimated_duration: stage.durations[3],
      tasks: phase4Tasks,
    },
    {
      phase_order: 5,
      phase_title: stage.careerPhaseTitle,
      description: `Tailored for your current stage (${stage.label}). Convert your skills and projects into confident interview readiness.`,
      objectives: [
        'Demonstrate readiness through resume and project storytelling',
        `Score strongly on ${career.career_name} interview practice questions`,
        'Review feedback and close final conceptual gaps',
      ],
      recommended_skills: ['Interview Readiness', 'Communication', 'Portfolio Presentation'],
      estimated_duration: stage.durations[4],
      tasks: phase5Tasks,
    },
  ];

  const userStageSummary = [profile?.user_category, profile?.current_year, profile?.department]
    .filter(Boolean)
    .join(' • ');

  const title = `${career.career_name} Roadmap — ${stage.label}`;

  return {
    title,
    user_stage: userStageSummary || stage.label,
    estimated_total_duration: `${stage.totalWeeks} weeks`,
    phases,
  };
}

module.exports = { generatePersonalizedRoadmap };
