const aiService = require('../services/aiService');
const GitHubProfile = require('../models/GitHubProfile');
const CareerRoadmap = require('../models/CareerRoadmap');
const AICache = require('../models/AICache');
const GitHubRepository = require('../models/GitHubRepository');
const githubService = require('../services/githubService');

exports.githubConnect = async (req, res) => {
  try {
    // If first connect or already connected, automatically sync using user's stored OAuth token
    if (!req.user.githubConnected) {
      return res.status(400).json({ success: false, message: 'Please connect your GitHub account via OAuth first.' });
    }

    // syncAllGitHubData checks cache and only calls GitHub if lastSynced is older than 24h or forceSync is true
    const synced = await githubService.syncAllGitHubData(req.user._id, false);
    const analysis = await aiService.analyzeGitHub(synced.repos, req.user, req.user._id, { forceRegenerate: false });

    const profile = await GitHubProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        user: req.user._id,
        username: req.user.githubUsername,
        repos: analysis.repos || [],
        totalCommits: synced.totalCommits || analysis.totalCommits || 0,
        totalPRs: synced.totalPRs || analysis.totalPRs || 0,
        languages: synced.languages || analysis.languages || [],
        portfolioScore: analysis.portfolioScore || 70,
        contributionScore: analysis.contributionScore || 70,
        projectComplexity: analysis.projectComplexity || 70,
        codingConsistency: analysis.codingConsistency || 70,
        repositoryQuality: analysis.repositoryQuality || 70,
        commitFrequency: analysis.commitFrequency || 70,
        topRepository: analysis.topRepository || '',
        openSourceContributions: analysis.openSourceContributions || 0,
        aiCandidateSummary: analysis.aiCandidateSummary || '',
        lastSynced: new Date()
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, profile, repositories: synced.repos });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getGitHubProfile = async (req, res) => {
  try {
    // Determine which user profile to fetch (logged-in user or candidate ID passed by recruiter)
    let targetUserId = req.user._id;
    if (req.user.role === 'recruiter' && req.query.candidateId) {
      targetUserId = req.query.candidateId;
    }

    const profile = await GitHubProfile.findOne({ user: targetUserId });
    const repositories = await GitHubRepository.find({ user: targetUserId });
    res.json({ success: true, profile, repositories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.syncGitHub = async (req, res) => {
  try {
    const userId = req.user._id;
    // Always force sync when clicking 'Sync GitHub'
    const synced = await githubService.syncAllGitHubData(userId, true);
    const analysis = await aiService.analyzeGitHub(synced.repos, req.user, userId, { forceRegenerate: true });

    const profile = await GitHubProfile.findOneAndUpdate(
      { user: userId },
      {
        user: userId,
        username: req.user.githubUsername,
        repos: analysis.repos || [],
        totalCommits: synced.totalCommits || analysis.totalCommits || 0,
        totalPRs: synced.totalPRs || analysis.totalPRs || 0,
        languages: synced.languages || analysis.languages || [],
        portfolioScore: analysis.portfolioScore || 70,
        contributionScore: analysis.contributionScore || 70,
        projectComplexity: analysis.projectComplexity || 70,
        codingConsistency: analysis.codingConsistency || 70,
        repositoryQuality: analysis.repositoryQuality || 70,
        commitFrequency: analysis.commitFrequency || 70,
        topRepository: analysis.topRepository || '',
        openSourceContributions: analysis.openSourceContributions || 0,
        aiCandidateSummary: analysis.aiCandidateSummary || '',
        lastSynced: new Date()
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, profile, repositories: synced.repos });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getRoadmap = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    let roadmap = await CareerRoadmap.findOne({ user: req.user._id });
    
    if (force) {
      const generated = await aiService.generateCareerRoadmap(req.user, req.user._id, { forceRegenerate: true });
      roadmap = await CareerRoadmap.findOneAndUpdate(
        { user: req.user._id },
        { user: req.user._id, ...generated },
        { upsert: true, new: true }
      );
    }
    
    res.json({ success: true, roadmap: roadmap || null });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateRoadmap = async (req, res) => {
  try {
    const roadmap = await CareerRoadmap.findOneAndUpdate(
      { user: req.user._id },
      req.body,
      { new: true, upsert: true }
    );
    res.json({ success: true, roadmap });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.analyzeRoadmap = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const roadmap = await CareerRoadmap.findOne({ user: req.user._id });
    if (!roadmap) {
      return res.json({ success: true, analysis: null });
    }
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'roadmap-analyzer' });
    if (!cached && !force) {
      return res.json({ success: true, analysis: null });
    }
    const analysis = await aiService.analyzeRoadmap(roadmap, req.user._id, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLeaderboard = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'career-leaderboard' });
    if (!cached && !force) {
      return res.json({
        success: true,
        leaderboard: [
          { rank: 1, name: 'Alex Chen', score: 94, growth: '+12%' },
          { rank: 2, name: 'Sarah Kim', score: 91, growth: '+8%' },
          { rank: 3, name: 'Mike Johnson', score: 88, growth: '+15%' },
          { rank: 4, name: 'You', score: 84, growth: '+10%' },
          { rank: 5, name: 'Emma Wilson', score: 82, growth: '+6%' }
        ]
      });
    }
    const data = await aiService.getLeaderboard(null, req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBenchmarks = async (req, res) => {
  try {
    const User = require('../models/User');
    const Resume = require('../models/Resume');

    const candidates = await User.find({ role: 'candidate' });
    const resumes = await Resume.find();

    const userResumes = {};
    resumes.forEach(r => {
      if (!userResumes[r.user.toString()] || r.isPrimary) {
        userResumes[r.user.toString()] = r;
      }
    });

    const getStatsForUser = (u) => {
      const r = userResumes[u._id.toString()];
      const skillsCount = u.skills?.length || r?.parsed?.skills?.length || 0;
      const experience = u.experience || (r?.parsed?.experience?.length * 2) || 0;
      const certsCount = r?.parsed?.certifications?.length || 0;
      const resumeScore = r?.score || 0;
      const atsScore = r?.atsScore || r?.score || 0;
      const verificationScore = u.verification?.overallScore || 0;
      const githubScore = u.verification?.github?.score || 0;

      return {
        skills: skillsCount,
        experience,
        certifications: certsCount,
        resumeScore,
        atsScore,
        verificationScore,
        githubScore
      };
    };

    const allStats = candidates.map(getStatsForUser);
    const currentUserStats = getStatsForUser(req.user);

    const count = allStats.length || 1;
    const average = {
      skills: Math.round(allStats.reduce((sum, s) => sum + s.skills, 0) / count),
      experience: Math.round(allStats.reduce((sum, s) => sum + s.experience, 0) / count * 10) / 10,
      certifications: Math.round(allStats.reduce((sum, s) => sum + s.certifications, 0) / count),
      resumeScore: Math.round(allStats.reduce((sum, s) => sum + s.resumeScore, 0) / count),
      atsScore: Math.round(allStats.reduce((sum, s) => sum + s.atsScore, 0) / count),
      verificationScore: Math.round(allStats.reduce((sum, s) => sum + s.verificationScore, 0) / count),
      githubScore: Math.round(allStats.reduce((sum, s) => sum + s.githubScore, 0) / count)
    };

    const getPercentile = (arr, percentile) => {
      if (arr.length === 0) return 0;
      const sorted = [...arr].sort((a, b) => a - b);
      const index = Math.ceil((percentile / 100) * sorted.length) - 1;
      return sorted[Math.max(0, index)];
    };

    const top10 = {
      skills: getPercentile(allStats.map(s => s.skills), 90),
      experience: getPercentile(allStats.map(s => s.experience), 90),
      certifications: getPercentile(allStats.map(s => s.certifications), 90),
      resumeScore: getPercentile(allStats.map(s => s.resumeScore), 90),
      atsScore: getPercentile(allStats.map(s => s.atsScore), 90),
      verificationScore: getPercentile(allStats.map(s => s.verificationScore), 90),
      githubScore: getPercentile(allStats.map(s => s.githubScore), 90)
    };

    const benchmarks = {
      skills: { you: currentUserStats.skills, average: average.skills, top10: top10.skills },
      experience: { you: currentUserStats.experience, average: average.experience, top10: top10.experience },
      certifications: { you: currentUserStats.certifications, average: average.certifications, top10: top10.certifications },
      resumeScore: { you: currentUserStats.resumeScore, average: average.resumeScore, top10: top10.resumeScore },
      atsScore: { you: currentUserStats.atsScore, average: average.atsScore, top10: top10.atsScore },
      verificationScore: { you: currentUserStats.verificationScore, average: average.verificationScore, top10: top10.verificationScore },
      githubScore: { you: currentUserStats.githubScore, average: average.githubScore, top10: top10.githubScore }
    };

    res.json({ success: true, benchmarks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCareerGrowth = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'career-growth-predictor' });
    if (!cached && !force) {
      return res.json({ success: true, predictions: null });
    }
    const data = await aiService.predictCareerGrowth(req.user, req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLearningScore = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'continuous-learning-score' });
    if (!cached && !force) {
      return res.json({ success: true, score: null });
    }
    const data = await aiService.calculateLearningScore(req.user, req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLearningRoadmap = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'learning-roadmap' });
    if (!cached && !force) {
      return res.json({ success: true, modules: null });
    }
    const data = await aiService.generateLearningRoadmap(req.user.skills || [], req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.recommendJobs = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'job-recommendation' });
    if (!cached && !force) {
      return res.json({ success: true, recommendations: null });
    }
    const data = await aiService.recommendJobs(req.user, req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.generateInterviewQuestions = async (req, res) => {
  try {
    const data = await aiService.generateInterviewQuestions(req.body.role, req.body.skills, req.body.count, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.candidateAI = async (req, res) => {
  try {
    const data = await aiService.candidateAI(req.body.action, req.body.context, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.recruiterAssistant = async (req, res) => {
  try {
    const data = await aiService.recruiterAssistant(req.body.query, req.body.context, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.hiringAnalytics = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'hiring-analytics' });
    if (!cached && !force) {
      return res.json({ success: true, metrics: null, funnel: null });
    }
    const data = await aiService.hiringAnalytics(req.user.companyId, req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.scheduleInterview = async (req, res) => {
  try {
    const slots = await aiService.suggestInterviewSlots(req.body.participants, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...slots });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.projectKnowledge = async (req, res) => {
  try {
    const data = await aiService.projectKnowledge(req.body.project, req.body.question, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.companyGoalPlanner = async (req, res) => {
  try {
    const data = await aiService.planCompanyGoals(req.body.company, req.body.goals, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.softSkills = async (req, res) => {
  try {
    const force = req.query.generate === 'true' || req.query.regenerate === 'true';
    const cached = await AICache.findOne({ userId: req.user._id, featureName: 'soft-skill-inference' });
    if (!cached && !force) {
      return res.json({ success: true, skills: null });
    }
    const data = await aiService.inferSoftSkills(req.user, req.user._id, { forceRegenerate: force });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.explainScore = async (req, res) => {
  try {
    const data = await aiService.explainScore(req.body.score, req.body.context, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTargetUserId = (req) => {
  if (req.user.role === 'recruiter' && req.query.candidateId) {
    return req.query.candidateId;
  }
  return req.user._id;
};

exports.getRepositoryAnalysis = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repoName = req.params.repoName;
    const repo = await GitHubRepository.findOne({ user: targetUserId, name: repoName });
    if (!repo) return res.status(404).json({ success: false, message: 'Repository not found' });
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.analyzeRepository(repo, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCommitAnalysis = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const commits = await GitHubCommit.find({ user: targetUserId });
    const stats = await GitHubContributionStats.findOne({ user: targetUserId });
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.analyzeCommits(commits, stats || {}, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPRAnalysis = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const pulls = await GitHubPullRequest.find({ user: targetUserId });
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.analyzePullRequests(pulls, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getIssueAnalysis = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const issues = await GitHubIssue.find({ user: targetUserId });
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.analyzeIssues(issues, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getGeneratedResume = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repos = await GitHubRepository.find({ user: targetUserId });
    const languages = await GitHubLanguage.find({ user: targetUserId });
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.generateResumeFromGitHub(repos, languages, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDetectedSkills = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repos = await GitHubRepository.find({ user: targetUserId });
    const languages = await GitHubLanguage.find({ user: targetUserId });
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.detectSkills(repos, languages, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCompanyMatch = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const profile = await GitHubProfile.findOne({ user: targetUserId });
    if (!profile) return res.status(404).json({ success: false, message: 'GitHub Profile cache not found' });
    const jobSkills = req.body.jobSkills || [];
    const job = req.body.job || {};
    const force = req.query.regenerate === 'true';
    const analysis = await aiService.companyMatching(profile, jobSkills, job, targetUserId, { forceRegenerate: force });
    res.json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCandidateInsights = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const profile = await GitHubProfile.findOne({ user: targetUserId });
    const repos = await GitHubRepository.find({ user: targetUserId });
    const languages = await GitHubLanguage.find({ user: targetUserId });
    const stats = await GitHubContributionStats.findOne({ user: targetUserId });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Candidate has not connected GitHub or synced profile yet.' });
    }

    res.json({
      success: true,
      profile,
      repositoriesCount: repos.length,
      languages,
      stats
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// AI PROJECT WORKSPACE CONTROLLERS
// ==========================================

const AIContextBuilder = require('../services/AIContextBuilder');
const PromptBuilder = require('../services/PromptBuilder');

const MOCK_FILES = {
  'package.json': `{
  "name": "ai-talent-recruitment",
  "version": "1.0.0",
  "description": "Premium AI-Powered Talent Evaluation and Recruitment Platform",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^7.5.0",
    "@google/genai": "^0.1.1",
    "jsonwebtoken": "^9.0.1",
    "bcryptjs": "^2.4.3",
    "socket.io": "^4.7.2",
    "cors": "^2.8.5",
    "cookie-parser": "^1.4.6"
  }
}`,
  'server.js': `const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const socketIo = require('socket.io');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Database Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/talent-ai')
  .then(() => console.log('Database connected successfully'))
  .catch(err => console.error('Database connection error:', err));

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET || 'supersecret', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date() }));

const server = app.listen(process.env.PORT || 5000, () => {
  console.log('App running on port 5000');
});

const io = socketIo(server);
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
});
`,
  'README.md': `# AI Recruitment Platform

A production-grade application facilitating technical evaluation of candidates through GitHub portfolios, resume analysis, and real-time coding workspace tools.

## Architecture

- **Backend**: Express.js with Mongoose ODM and MongoDB caching.
- **Frontend**: Custom Vanilla JS and CSS SPA Dashboard with Monaco Editor integration.
- **AI Engine**: Gemini 2.5 Flash for ATS scoring, resume alignment, and project assessments.

## Run Locally

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
  'docker-compose.yml': `version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - MONGO_URI=mongodb://db:27017/talent-ai
      - JWT_SECRET=supersecret
    depends_on:
      - db

  db:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

volumes:
  mongodb_data:
`,
  'src/index.js': `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`,
  'src/App.js': `import React from 'react';

function App() {
  return (
    <div className="App" style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1>Welcome to AI Project IDE Workspace</h1>
      <p>Select files from the Repository Explorer on the left sidebar to inspect and interact.</p>
    </div>
  );
}

export default App;
`,
  'src/components/Auth.js': `import React, { useState } from 'react';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
      <button type="submit">Login</button>
    </form>
  );
}
`,
  'src/components/Dashboard.js': `import React from 'react';

export default function Dashboard() {
  return (
    <div className="dashboard-container">
      <h3>Candidate Dashboard</h3>
      <p>Synchronize resume and LinkedIn data instantly.</p>
    </div>
  );
}
`,
  'models/User.js': `const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['candidate', 'recruiter'], default: 'candidate' },
  skills: [{ type: String }],
  githubConnected: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
`,
  'controllers/authController.js': `const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '1d' });
  res.json({ success: true, token, user });
};
`,
  'middleware/auth.js': `const jwt = require('jsonwebtoken');

exports.protect = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};
`
};

const getGithubHeaders = async (userId) => {
  const User = require('../models/User');
  const config = require('../config');
  const user = await User.findById(userId).select('+githubAccessToken');
  if (!user) return null;
  const token = user.githubAccessToken || config.github.pat;
  const headers = {
    'User-Agent': 'ai-recruitment-platform',
    'Accept': 'application/vnd.github+json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// GET /api/ai/project-workspace/tree/:repoName
exports.getProjectTree = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repoName = req.params.repoName;
    const repo = await GitHubRepository.findOne({ user: targetUserId, name: repoName });
    
    if (!repo) {
      // Fallback: return mock tree
      return res.json({ success: true, tree: Object.keys(MOCK_FILES).map(p => ({ path: p, type: p.includes('/') ? 'file' : 'file' })) });
    }

    const headers = await getGithubHeaders(targetUserId);
    const profile = await GitHubProfile.findOne({ user: targetUserId });
    const owner = profile?.username || req.user.githubUsername || 'owner';

    // Query GitHub API recursively
    const branch = repo.defaultBranch || 'main';
    const treeUrl = `https://api.github.com/repos/${owner}/${repoName}/git/trees/${branch}?recursive=1`;
    
    const response = await fetch(treeUrl, { headers });
    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }
    const data = await response.json();
    res.json({ success: true, tree: data.tree || [] });
  } catch (error) {
    // Graceful fallback to mock project tree structure
    const tree = Object.keys(MOCK_FILES).map(path => {
      return { path, type: 'file' };
    });
    res.json({ success: true, tree, source: 'mock', message: error.message });
  }
};

// GET /api/ai/project-workspace/file/:repoName
exports.getProjectFile = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repoName = req.params.repoName;
    const filePath = req.query.path || '';

    if (MOCK_FILES[filePath]) {
      return res.json({ success: true, content: MOCK_FILES[filePath], path: filePath });
    }

    const repo = await GitHubRepository.findOne({ user: targetUserId, name: repoName });
    if (!repo) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const headers = await getGithubHeaders(targetUserId);
    const profile = await GitHubProfile.findOne({ user: targetUserId });
    const owner = profile?.username || req.user.githubUsername || 'owner';
    const branch = repo.defaultBranch || 'main';

    const fileUrl = `https://api.github.com/repos/${owner}/${repoName}/contents/${filePath}?ref=${branch}`;
    const response = await fetch(fileUrl, { headers });
    if (!response.ok) {
      throw new Error('File fetch failed');
    }
    const data = await response.json();
    if (data.content) {
      const decodedContent = Buffer.from(data.content, 'base64').toString('utf8');
      return res.json({ success: true, content: decodedContent, path: filePath });
    }
    res.status(400).json({ success: false, message: 'Invalid file format' });
  } catch (error) {
    if (MOCK_FILES[filePath]) {
      return res.json({ success: true, content: MOCK_FILES[filePath], path: filePath, source: 'mock' });
    }
    res.status(404).json({ success: false, message: 'File not found / API rate limit reached', error: error.message });
  }
};

// POST /api/ai/project-workspace/chat
exports.projectWorkspaceChat = async (req, res) => {
  try {
    const { repoName, question, history, candidateId } = req.body;
    const targetUserId = candidateId || req.user._id;

    const fullContext = await AIContextBuilder.buildContext(targetUserId);
    const textContext = AIContextBuilder.formatPromptContext(fullContext);

    const options = { payload: { repoName, question } };
    const responseData = await aiService.handleProjectChat(repoName, question, textContext, targetUserId, options);

    res.json({ success: true, response: responseData.response });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/ai/project-workspace/intelligence/:repoName
exports.getProjectIntelligence = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repoName = req.params.repoName;
    const force = req.query.regenerate === 'true';

    const fullContext = await AIContextBuilder.buildContext(targetUserId);
    const textContext = AIContextBuilder.formatPromptContext(fullContext);

    const options = { forceRegenerate: force };
    const intelligence = await aiService.handleProjectIntelligence(repoName, textContext, targetUserId, options);

    res.json({ success: true, intelligence });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/ai/project-workspace/visualizations/:repoName
exports.getProjectVisualizations = async (req, res) => {
  try {
    const targetUserId = getTargetUserId(req);
    const repoName = req.params.repoName;
    const force = req.query.regenerate === 'true';

    const fullContext = await AIContextBuilder.buildContext(targetUserId);
    const textContext = AIContextBuilder.formatPromptContext(fullContext);

    const options = { forceRegenerate: force };
    const visualizations = await aiService.handleProjectVisualizations(repoName, textContext, targetUserId, options);

    res.json({ success: true, visualizations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/ai/candidate-intelligence/:candidateId
exports.getCandidateIntelligence = async (req, res) => {
  try {
    const candidateId = req.params.candidateId;
    const fullContext = await AIContextBuilder.buildContext(candidateId);

    // Generate summary details for timelines
    const resumeScore = fullContext.resume?.atsScore || 78;
    const githubScore = fullContext.github?.portfolioScore || 70;
    const codingScore = 80;
    const interviewScore = 82;
    const learningScore = 85;
    const careerScore = 88;
    const portfolioScore = 80;
    const atsScore = resumeScore;

    // Compile timeline events
    const timeline = [];
    if (fullContext.resume) {
      (fullContext.resume.experience || []).forEach((exp, idx) => {
        timeline.push({
          id: `exp-${idx}`,
          title: exp.role,
          subtitle: exp.company,
          description: exp.description,
          date: exp.duration,
          type: 'experience',
          icon: '💼'
        });
      });
      (fullContext.resume.education || []).forEach((edu, idx) => {
        timeline.push({
          id: `edu-${idx}`,
          title: edu.degree,
          subtitle: edu.institution,
          description: '',
          date: edu.year,
          type: 'education',
          icon: '🎓'
        });
      });
      (fullContext.resume.certifications || []).forEach((cert, idx) => {
        timeline.push({
          id: `cert-${idx}`,
          title: cert,
          subtitle: 'Certified',
          description: '',
          date: 'Completed',
          type: 'certificate',
          icon: '📜'
        });
      });
    }

    // Add github contributions to timeline
    if (fullContext.github) {
      (fullContext.github.repositories || []).slice(0, 5).forEach((repo, idx) => {
        timeline.push({
          id: `repo-${idx}`,
          title: `Project: ${repo.name}`,
          subtitle: `GitHub Repository (${repo.language})`,
          description: repo.description,
          date: `${repo.stars} stars • ${repo.commitsCount} commits`,
          type: 'project',
          icon: '🐙'
        });
      });
    }

    // Load AI Analysis insights from aiService
    const aiService = require('../services/aiService');
    const [softSkillsData, summaryData, growthData] = await Promise.all([
      aiService.inferSoftSkills(fullContext.profile, candidateId).catch(() => null),
      aiService.candidateSummary(fullContext.profile, candidateId).catch(() => null),
      aiService.predictCareerGrowth(fullContext.profile, candidateId).catch(() => null)
    ]);

    // Safely sort timeline to prevent localeCompare crash on undefined dates
    const sortedTimeline = timeline.sort((a, b) => {
      const dateA = a && a.date ? a.date.toString() : '';
      const dateB = b && b.date ? b.date.toString() : '';
      return dateB.localeCompare(dateA);
    });

    res.json({
      success: true,
      context: fullContext,
      verification: fullContext.verification,
      ats: fullContext.ats,
      scores: {
        resumeScore,
        githubScore,
        portfolioScore,
        codingScore,
        interviewScore,
        learningScore,
        careerScore,
        atsScore
      },
      timeline: sortedTimeline,
      aiAnalysis: {
        softSkills: softSkillsData,
        summary: summaryData,
        growth: growthData
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Intercept recruiterAssistant to fetch unified context automatically
const originalRecruiterAssistant = exports.recruiterAssistant;
exports.recruiterAssistant = async (req, res) => {
  try {
    const { query, candidateId } = req.body;
    if (candidateId) {
      const fullContext = await AIContextBuilder.buildContext(candidateId);
      const textContext = AIContextBuilder.formatPromptContext(fullContext);
      req.body.context = textContext;
    }
    const aiService = require('../services/aiService');
    const data = await aiService.recruiterAssistant(req.body.query, req.body.context || 'Guest profile', req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...data });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};


