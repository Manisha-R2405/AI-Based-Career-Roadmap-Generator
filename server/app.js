const express = require('express');
const cors = require('cors');
const { clientUrl, nodeEnv } = require('./config/env');
const { initializeDatabase } = require('./database/init');
const { seedDatabase } = require('./database/seed');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const careerRoutes = require('./routes/careerRoutes');
const skillRoutes = require('./routes/skillRoutes');
const roadmapRoutes = require('./routes/roadmapRoutes');
const taskRoutes = require('./routes/taskRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// Ensure SQLite schema exists and seed career roles & interview questions idempotently
initializeDatabase();
seedDatabase({ includeDemoUser: nodeEnv !== 'production' });

const app = express();

// CORS configuration
const allowedOrigins = clientUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || nodeEnv !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'AI-Based Career Roadmap Generator API',
    status: 'healthy',
    database: 'SQLite',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/careers', careerRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/roadmaps', roadmapRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 & central error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
