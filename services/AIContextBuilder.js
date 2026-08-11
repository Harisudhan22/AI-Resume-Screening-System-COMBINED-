const User = require('../models/User');
const Resume = require('../models/Resume');
const LinkedInProfile = require('../models/LinkedInProfile');
const GitHubProfile = require('../models/GitHubProfile');
const GitHubRepository = require('../models/GitHubRepository');

class AIContextBuilder {
  /**
   * Builds a structured context object for a candidate.
   * @param {string} userId - The user ID of the candidate.
   * @returns {Promise<Object>} The compiled structured candidate context.
   */
  static async buildContext(userId) {
    try {
      const LeetCodeProfile = require('../models/LeetCodeProfile');
      const HackerRankProfile = require('../models/HackerRankProfile');
      const atsService = require('./atsService');
      const verificationService = require('./verificationService');

      const [user, resume, linkedin, githubProfile, githubRepos, leetcode, hackerrank] = await Promise.all([
        User.findById(userId).lean(),
        Resume.findOne({ user: userId, isPrimary: true }).sort('-createdAt').lean().then(r => r || Resume.findOne({ user: userId }).sort('-createdAt').lean()),
        LinkedInProfile.findOne({ user: userId }).lean(),
        GitHubProfile.findOne({ user: userId }).lean(),
        GitHubRepository.find({ user: userId }).lean(),
        LeetCodeProfile.findOne({ userId }).lean(),
        HackerRankProfile.findOne({ userId }).lean()
      ]);

      if (!user) {
        throw new Error('User not found');
      }

      // Ensure verification object is calculated/loaded
      let verification = user.verification;
      if (!verification || !verification.overallScore) {
        try {
          verification = await verificationService.calculateVerification(userId);
        } catch (_) {}
      }

      // Calculate ATS info
      const ats = atsService.calculateATS(resume, {});

      // 1. Core Profile Details
      const profile = {
        name: user.name,
        email: user.email,
        phone: user.phone || 'N/A',
        location: user.location || 'N/A',
        bio: user.bio || 'N/A',
        skills: user.skills || [],
        experienceYears: user.experience || 0
      };

      // 2. LinkedIn Context
      const linkedinContext = linkedin ? {
        headline: linkedin.headline || 'N/A',
        profileUrl: linkedin.profileUrl || 'N/A',
        name: linkedin.name,
        email: linkedin.email
      } : null;

      // 3. Resume Context
      const resumeContext = resume && resume.parsed ? {
        summary: resume.parsed.summary || 'N/A',
        skills: resume.parsed.skills || [],
        experience: (resume.parsed.experience || []).map(exp => ({
          company: exp.company,
          role: exp.role,
          duration: `${exp.startDate || ''} - ${exp.endDate || ''}`,
          description: exp.description || ''
        })),
        education: (resume.parsed.education || []).map(edu => ({
          institution: edu.institution,
          degree: edu.degree,
          year: edu.year
        })),
        certifications: resume.parsed.certifications || [],
        atsScore: resume.atsScore || resume.score || ats.overallATSScore || 0
      } : null;

      // 4. GitHub Context
      const githubContext = (githubProfile || githubRepos.length) ? {
        username: githubProfile?.username || user.githubUsername,
        followers: githubProfile?.followers || 0,
        totalCommits: githubProfile?.totalCommits || 0,
        totalPRs: githubProfile?.totalPRs || 0,
        portfolioScore: githubProfile?.portfolioScore || 70,
        codingConsistency: githubProfile?.codingConsistency || 70,
        projectComplexity: githubProfile?.projectComplexity || 70,
        languages: githubProfile?.languages || [],
        repositories: githubRepos.map(repo => ({
          name: repo.name,
          fullName: repo.fullName,
          description: repo.description,
          stars: repo.stars || 0,
          forks: repo.forks || 0,
          language: repo.language || '',
          languages: repo.languages || {},
          topics: repo.topics || [],
          readmeLength: repo.readme ? repo.readme.length : 0,
          branchesCount: repo.branches ? repo.branches.length : 0,
          contributorsCount: repo.contributors ? repo.contributors.length : 0,
          commitsCount: repo.commits ? repo.commits.length : 0
        }))
      } : null;

      // Combined Context Object
      return {
        profile,
        linkedin: linkedinContext,
        resume: resumeContext,
        github: githubContext,
        leetcode: leetcode || null,
        hackerrank: hackerrank || null,
        verification: verification || null,
        ats: ats || null,
        assessments: []
      };
    } catch (error) {
      console.error('[AIContextBuilder] Error building context:', error);
      throw error;
    }
  }

  /**
   * Formats candidate context into a text prompt representation for Gemini.
   * @param {Object} context - The compiled context from buildContext().
   * @returns {string} The text prompt context.
   */
  static formatPromptContext(context) {
    let contextStr = `CANDIDATE GENERAL PROFILE:\n`;
    contextStr += `- Name: ${context.profile.name}\n`;
    contextStr += `- Email: ${context.profile.email}\n`;
    contextStr += `- Location: ${context.profile.location}\n`;
    contextStr += `- Experience: ${context.profile.experienceYears} years\n`;
    contextStr += `- Skills: ${context.profile.skills.join(', ') || 'N/A'}\n`;
    contextStr += `- Bio: ${context.profile.bio}\n\n`;

    if (context.linkedin) {
      contextStr += `LINKEDIN PROFILE DETAILS:\n`;
      contextStr += `- Name: ${context.linkedin.name}\n`;
      contextStr += `- Headline: ${context.linkedin.headline}\n`;
      contextStr += `- Profile Link: ${context.linkedin.profileUrl}\n\n`;
    }

    if (context.resume) {
      contextStr += `RESUME PARSED DATA:\n`;
      contextStr += `- Summary: ${context.resume.summary}\n`;
      contextStr += `- Certifications: ${context.resume.certifications.join(', ') || 'None'}\n`;
      contextStr += `- ATS Score: ${context.resume.atsScore}/100\n`;
      contextStr += `- Education:\n`;
      context.resume.education.forEach(edu => {
        contextStr += `  * ${edu.degree} from ${edu.institution} (${edu.year})\n`;
      });
      contextStr += `- Employment History:\n`;
      context.resume.experience.forEach(exp => {
        contextStr += `  * ${exp.role} at ${exp.company} (${exp.duration})\n`;
        contextStr += `    Description: ${exp.description}\n`;
      });
      contextStr += `\n`;
    }

    if (context.github) {
      contextStr += `GITHUB PORTFOLIO SUMMARY:\n`;
      contextStr += `- Username: ${context.github.username}\n`;
      contextStr += `- Metrics: Portfolio Score ${context.github.portfolioScore}/100, Project Complexity: ${context.github.projectComplexity}/100\n`;
      contextStr += `- Languages: ${context.github.languages.map(l => `${l.name} (${l.percentage}%)`).join(', ') || 'None'}\n`;
      contextStr += `- Repositories:\n`;
      context.github.repositories.forEach(repo => {
        contextStr += `  * ${repo.name} (${repo.language}): ${repo.description || 'No description'}\n`;
        contextStr += `    Stats: ${repo.stars} stars, ${repo.forks} forks, ${repo.commitsCount} commits\n`;
      });
      contextStr += `\n`;
    }

    if (context.leetcode) {
      contextStr += `LEETCODE PROFILE DETAILS:\n`;
      contextStr += `- Username: ${context.leetcode.username}\n`;
      contextStr += `- Solved: ${context.leetcode.totalSolved || 0} problems (Acceptance Rate: ${context.leetcode.acceptanceRate || 0}%)\n`;
      contextStr += `- Streak: ${context.leetcode.currentStreak || 0} days, Contest Rating: ${context.leetcode.contestRating || 0}\n\n`;
    }

    if (context.hackerrank) {
      contextStr += `HACKERRANK PROFILE DETAILS:\n`;
      contextStr += `- Username: ${context.hackerrank.username}\n`;
      contextStr += `- Verified Badges: ${context.hackerrank.verified ? 'Yes' : 'No'}\n`;
      contextStr += `- Categories: ${(context.hackerrank.skillCategories || []).map(c => c.name || c).join(', ') || 'N/A'}\n\n`;
    }

    if (context.verification) {
      contextStr += `VERIFICATION & TRUST ENGINE DATA:\n`;
      contextStr += `- Overall Verification Score: ${context.verification.overallScore}/100\n`;
      contextStr += `- Trust Level: ${context.verification.trustLevel}\n`;
      contextStr += `- Risk Level: ${context.verification.riskLevel}\n`;
      contextStr += `- Fraud Probability: ${context.verification.fraudProbability}%\n`;
      contextStr += `- Confidence Score: ${context.verification.confidence}/100\n\n`;
    }

    if (context.ats) {
      contextStr += `ATS SCAN DETAILS:\n`;
      contextStr += `- Overall ATS Score: ${context.ats.overallATSScore}/100\n`;
      contextStr += `- Keyword Match Score: ${context.ats.keywordScore}/100\n`;
      contextStr += `- Missing Keywords: ${context.ats.missingKeywords.join(', ') || 'None'}\n`;
      contextStr += `- Formatting Match: ${context.ats.formattingScore}/100\n\n`;
    }

    return contextStr;
  }
}

module.exports = AIContextBuilder;
