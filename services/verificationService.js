const User = require('../models/User');
const Resume = require('../models/Resume');
const GitHubProfile = require('../models/GitHubProfile');
const LeetCodeProfile = require('../models/LeetCodeProfile');
const HackerRankProfile = require('../models/HackerRankProfile');

exports.calculateVerification = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user) return null;

    // Fetch related records
    const resume = await Resume.findOne({ user: userId, isPrimary: true }) || await Resume.findOne({ user: userId });
    const github = await GitHubProfile.findOne({ user: userId });
    const leetcode = await LeetCodeProfile.findOne({ userId });
    const hackerrank = await HackerRankProfile.findOne({ userId });

    // 1. Resume Verification (0 - 100)
    let resumeScore = 0;
    const resumeDetails = {
      uploaded: !!resume,
      ocrCompleted: !!(resume && resume.ocrText),
      parsedSuccessfully: !!(resume && resume.parsed),
      timelineConsistency: !!(resume && resume.parsed && resume.parsed.experience && resume.parsed.experience.length > 0),
      educationConsistency: !!(resume && resume.parsed && resume.parsed.education && resume.parsed.education.length > 0),
      skillsConsistency: !!(resume && resume.parsed && resume.parsed.skills && resume.parsed.skills.length > 0),
      certifications: !!(resume && resume.parsed && resume.parsed.certifications && resume.parsed.certifications.length > 0),
      atsReadiness: (resume && resume.atsScore) ? resume.atsScore >= 70 : false
    };
    if (resumeDetails.uploaded) resumeScore += 20;
    if (resumeDetails.ocrCompleted) resumeScore += 15;
    if (resumeDetails.parsedSuccessfully) resumeScore += 15;
    if (resumeDetails.timelineConsistency) resumeScore += 10;
    if (resumeDetails.educationConsistency) resumeScore += 10;
    if (resumeDetails.skillsConsistency) resumeScore += 10;
    if (resumeDetails.certifications) resumeScore += 10;
    if (resumeDetails.atsReadiness) resumeScore += 10;

    // 2. GitHub Verification (0 - 100)
    let githubScore = 0;
    const githubDetails = {
      connected: !!user.githubConnected,
      oauthVerified: !!user.githubConnected,
      repositoryCount: github ? (github.repos && github.repos.length) || 0 : 0,
      commitHistory: github ? (github.totalCommits || 0) : 0,
      activeRepositories: github ? (github.repos && github.repos.length > 0) : false,
      languages: github ? (github.languages && github.languages.length > 0) : false,
      frameworks: github ? (github.repos && github.repos.some(r => r.techStack && r.techStack.length > 0)) : false,
      codeQuality: github ? (github.repositoryQuality || 70) : 0,
      aiReviewScore: github ? (github.portfolioScore || 70) : 0,
      repositoryAuthenticity: github ? (github.repositoryQuality >= 75) : false
    };
    if (githubDetails.connected) githubScore += 30;
    if (githubDetails.repositoryCount > 0) githubScore += 15;
    if (githubDetails.commitHistory > 10) githubScore += 15;
    if (githubDetails.languages) githubScore += 10;
    if (githubDetails.frameworks) githubScore += 10;
    if (githubDetails.codeQuality >= 70) githubScore += 10;
    if (githubDetails.repositoryAuthenticity) githubScore += 10;

    // 3. LinkedIn Verification (0 - 100)
    let linkedinScore = 0;
    const linkedinDetails = {
      connected: !!user.linkedinConnected,
      oauthVerified: !!user.linkedinConnected,
      timelineMatchesResume: !!(user.linkedinConnected && resume),
      companiesMatch: !!(user.linkedinConnected && resume),
      skillsMatch: !!(user.linkedinConnected && resume && user.skills && user.skills.length > 0),
      experienceMatch: !!(user.linkedinConnected && user.experience > 0),
      publicProfileVerified: !!user.linkedinProfileUrl
    };
    if (linkedinDetails.connected) linkedinScore += 40;
    if (linkedinDetails.timelineMatchesResume) linkedinScore += 15;
    if (linkedinDetails.companiesMatch) linkedinScore += 15;
    if (linkedinDetails.skillsMatch) linkedinScore += 15;
    if (linkedinDetails.publicProfileVerified) linkedinScore += 15;

    // 4. Google Verification (0 - 100)
    let googleScore = 0;
    const googleDetails = {
      connected: !!user.googleConnected,
      emailVerified: !!user.emailVerified,
      gmailConnected: !!user.googleConnected
    };
    if (googleDetails.connected) googleScore += 40;
    if (googleDetails.emailVerified) googleScore += 40;
    if (googleDetails.gmailConnected) googleScore += 20;

    // 5. LeetCode Verification (0 - 100)
    let leetcodeScore = 0;
    const leetcodeDetails = {
      connected: !!(leetcode && leetcode.username),
      usernameVerified: !!(leetcode && leetcode.username),
      problemsSolved: leetcode ? leetcode.totalSolved || 0 : 0,
      acceptanceRate: leetcode ? leetcode.acceptanceRate || 0 : 0,
      contestRating: leetcode ? leetcode.contestRating || 0 : 0,
      contestHistory: leetcode ? (leetcode.contestHistory && leetcode.contestHistory.length > 0) : false,
      streak: leetcode ? leetcode.currentStreak || 0 : 0,
      topics: leetcode ? (leetcode.knownTopics && leetcode.knownTopics.length > 0) : false,
      programmingLanguages: leetcode ? (leetcode.programmingLanguages && leetcode.programmingLanguages.length > 0) : false
    };
    if (leetcodeDetails.connected) leetcodeScore += 30;
    if (leetcodeDetails.problemsSolved > 0) leetcodeScore += 20;
    if (leetcodeDetails.acceptanceRate > 0) leetcodeScore += 15;
    if (leetcodeDetails.contestRating > 0) leetcodeScore += 15;
    if (leetcodeDetails.streak > 0) leetcodeScore += 10;
    if (leetcodeDetails.programmingLanguages) leetcodeScore += 10;

    // 6. HackerRank Verification (0 - 100)
    let hackerrankScore = 0;
    const hackerrankDetails = {
      connected: !!(hackerrank && hackerrank.username),
      usernameVerified: !!(hackerrank && hackerrank.username),
      certificates: hackerrank ? (hackerrank.verified || false) : false,
      ocrVerified: hackerrank ? (hackerrank.verificationConfidence >= 70) : false,
      verificationUrl: hackerrank ? !!hackerrank.profileUrl : false,
      skills: hackerrank ? (hackerrank.skills && hackerrank.skills.length > 0) : false,
      categories: hackerrank ? (hackerrank.skillCategories && hackerrank.skillCategories.length > 0) : false
    };
    if (hackerrankDetails.connected) hackerrankScore += 30;
    if (hackerrankDetails.certificates) hackerrankScore += 20;
    if (hackerrankDetails.ocrVerified) hackerrankScore += 20;
    if (hackerrankDetails.verificationUrl) hackerrankScore += 10;
    if (hackerrankDetails.skills) hackerrankScore += 10;
    if (hackerrankDetails.categories) hackerrankScore += 10;

    // 7. Identity Verification (0 - 100)
    let identityScore = 0;
    const identityDetails = {
      emailVerified: !!user.emailVerified,
      oauthConnected: !!(user.googleConnected || user.githubConnected || user.linkedinConnected),
      profileCompleted: !!(user.name && user.bio && user.skills && user.skills.length > 0)
    };
    if (identityDetails.emailVerified) identityScore += 40;
    if (identityDetails.oauthConnected) identityScore += 30;
    if (identityDetails.profileCompleted) identityScore += 30;

    // Overall Weighted Verification Score
    const overallScore = Math.round(
      (resumeScore * 0.20) +
      (githubScore * 0.20) +
      (linkedinScore * 0.15) +
      (googleScore * 0.10) +
      (leetcodeScore * 0.10) +
      (hackerrankScore * 0.10) +
      (identityScore * 0.15)
    );

    // Trust Level
    const trustLevel = overallScore >= 80 ? 'High' : (overallScore >= 50 ? 'Medium' : 'Low');

    // Risk Level
    const riskLevel = overallScore >= 80 ? 'Low' : (overallScore >= 50 ? 'Medium' : 'High');

    // Confidence level & Fraud probability
    const confidence = overallScore;
    const fraudProbability = Math.max(0, 100 - overallScore);

    const verificationObj = {
      overallScore,
      trustLevel,
      riskLevel,
      confidence,
      fraudProbability,
      resume: { score: resumeScore, details: resumeDetails },
      github: { score: githubScore, details: githubDetails },
      linkedin: { score: linkedinScore, details: linkedinDetails },
      google: { score: googleScore, details: googleDetails },
      leetcode: { score: leetcodeScore, details: leetcodeDetails },
      hackerrank: { score: hackerrankScore, details: hackerrankDetails },
      lastUpdated: new Date()
    };

    // Update in database
    await User.findByIdAndUpdate(userId, { verification: verificationObj });
    return verificationObj;
  } catch (error) {
    console.error('[VerificationService] Error calculating verification:', error);
    return null;
  }
};

exports.refreshVerification = async (userId) => {
  return exports.calculateVerification(userId);
};
