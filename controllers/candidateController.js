const User = require('../models/User');
const Resume = require('../models/Resume');
const LeetCodeProfile = require('../models/LeetCodeProfile');
const HackerRankProfile = require('../models/HackerRankProfile');
const Application = require('../models/Application');

exports.getCandidates = async (req, res) => {
  try {
    const recruiterId = req.user?._id;
    // Initial filter to role candidate
    const query = { role: 'candidate' };

    // Apply location filtering
    if (req.query.location) {
      query.location = new RegExp(req.query.location, 'i');
    }

    // Apply experience level filtering
    if (req.query.experience) {
      const expVal = parseInt(req.query.experience, 10);
      if (!isNaN(expVal)) {
        query.experience = { $gte: expVal };
      }
    }

    // Apply skills filtering
    if (req.query.skills) {
      const skillsArray = req.query.skills.split(',').map(s => s.trim()).filter(Boolean);
      if (skillsArray.length > 0) {
        query.skills = { $in: skillsArray.map(s => new RegExp(s, 'i')) };
      }
    }

    // Apply github connected filtering
    if (req.query.github === 'true') {
      query.githubConnected = true;
    }

    // Apply availability filtering
    if (req.query.availability) {
      query.availability = req.query.availability;
    }

    console.log('Candidate Query filter generated:', JSON.stringify(query));

    const candidates = await User.find(query).select('-password');

    const result = await Promise.all(candidates.map(async (cand) => {
      // Fetch primary resume
      const resume = await Resume.findOne({ user: cand._id, isPrimary: true });

      // Check leetcode & hackerrank connected profiles
      const leetcode = await LeetCodeProfile.findOne({ userId: cand._id });
      const hackerrank = await HackerRankProfile.findOne({ userId: cand._id });

      // Fetch latest application status
      const application = await Application.findOne({ candidate: cand._id }).sort('-createdAt');

      // Profile completion calculation
      let filledCount = 0;
      const fields = ['avatar', 'phone', 'location', 'bio', 'skills', 'githubConnected', 'linkedinConnected'];
      fields.forEach(f => {
        if (cand[f] && (Array.isArray(cand[f]) ? cand[f].length > 0 : true)) {
          filledCount++;
        }
      });
      const profileCompletion = Math.round((filledCount / fields.length) * 100);

      const verif = cand.verification || {};

      return {
        _id: cand._id,
        name: cand.name,
        email: cand.email,
        avatar: cand.avatar || cand.githubAvatar || cand.linkedinProfilePicture || '',
        skills: cand.skills || [],
        experience: cand.experience || 0,
        location: cand.location || '',
        githubConnected: cand.githubConnected || false,
        linkedinConnected: cand.linkedinConnected || false,
        leetcodeConnected: !!leetcode,
        hackerrankConnected: !!hackerrank,
        currentStatus: cand.isActive ? 'Active' : 'Inactive',
        lastActive: cand.updatedAt,
        profileCompletion,
        availability: cand.availability || 'Available',
        resumeStatus: resume ? 'Uploaded' : 'Pending',
        resumeScore: resume ? resume.score : 0,
        resumeAiScore: resume ? resume.score : 0,
        applicationStatus: application ? application.status : 'None',
        verification: verif,
        verificationScore: verif.overallScore || 0,
        trustLevel: verif.trustLevel || 'Low',
        riskLevel: verif.riskLevel || 'High',
        fraudProbability: verif.fraudProbability || 0,
        verifiedResume: (verif.resume && verif.resume.score >= 60) || false,
        verifiedGitHub: (verif.github && verif.github.score >= 60) || false,
        verifiedLinkedIn: (verif.linkedin && verif.linkedin.score >= 60) || false,
        verifiedGoogle: (verif.google && verif.google.score >= 60) || false,
        verifiedLeetCode: (verif.leetcode && verif.leetcode.score >= 60) || false,
        verifiedHackerRank: (verif.hackerrank && verif.hackerrank.score >= 60) || false
      };
    }));

    // Post-filtering for resume/ATS scores & nested education details
    let filteredCandidates = result;

    if (req.query.resumeScore) {
      const minScore = parseInt(req.query.resumeScore, 10);
      if (!isNaN(minScore)) {
        filteredCandidates = filteredCandidates.filter(c => c.resumeScore >= minScore);
      }
    }

    if (req.query.atsScore) {
      const minAts = parseInt(req.query.atsScore, 10);
      if (!isNaN(minAts)) {
        filteredCandidates = filteredCandidates.filter(c => c.resumeAiScore >= minAts);
      }
    }

    if (req.query.education) {
      const eduQuery = req.query.education.toLowerCase().trim();
      const matchCandidates = [];
      for (const cand of filteredCandidates) {
        const resume = await Resume.findOne({ user: cand._id, isPrimary: true });
        if (resume && resume.parsed && Array.isArray(resume.parsed.education)) {
          const hasEdu = resume.parsed.education.some(edu =>
            (edu.institution && edu.institution.toLowerCase().includes(eduQuery)) ||
            (edu.degree && edu.degree.toLowerCase().includes(eduQuery))
          );
          if (hasEdu) {
            matchCandidates.push(cand);
          }
        }
      }
      filteredCandidates = matchCandidates;
    }

    res.json({ success: true, candidates: filteredCandidates });
  } catch (error) {
    console.error('getCandidates error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
