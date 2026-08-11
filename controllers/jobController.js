const Job = require('../models/Job');
const Application = require('../models/Application');
const aiService = require('../services/aiService');
const User = require('../models/User');
const { sendEmail } = require('../utils/email');

const validateAndGetContactEmail = (user, inputEmail) => {
  const googleEmail = user.verifiedGoogleEmail;
  const primaryEmail = user.emailVerified ? user.email : null;
  const verifiedCompanyEmails = (user.companyEmails || []).filter(e => e.verified).map(e => e.email.toLowerCase());

  let targetEmail = inputEmail ? inputEmail.trim().toLowerCase() : '';

  if (!targetEmail) {
    targetEmail = googleEmail || primaryEmail || '';
    if (!targetEmail) {
      throw new Error('No verified email available. Please verify your email first.');
    }
    return targetEmail;
  }

  const isGoogle = googleEmail && (targetEmail === googleEmail.toLowerCase());
  const isPrimary = primaryEmail && (targetEmail === primaryEmail.toLowerCase());
  const isCompany = verifiedCompanyEmails.includes(targetEmail);

  if (!isGoogle && !isPrimary && !isCompany) {
    throw new Error('Never allow an unverified email to be used for job postings.');
  }

  return targetEmail;
};

const getOrCreateCompany = async (user, body) => {
  const Company = require('../models/Company');
  const User = require('../models/User');

  let companyId = (body.company && typeof body.company === 'object') ? body.company._id : (body.company || user.companyId);

  if (body.companyName) {
    if (companyId) {
      await Company.findByIdAndUpdate(companyId, {
        name: body.companyName,
        logo: body.companyLogo || '',
        website: body.companyWebsite || '',
        industry: body.companyIndustry || '',
        size: body.companySize || '11-50',
        description: body.aboutCompany || body.companyDescription || '',
        location: body.companyHeadquarters || '',
        emailVerified: true,
        provider: 'google',
        companyEmail: body.companyEmail || user.email
      });
      if (!user.companyId) {
        user.companyId = companyId;
        await User.findByIdAndUpdate(user._id, { companyId });
      }
      return companyId;
    } else {
      const newCompany = await Company.create({
        name: body.companyName,
        logo: body.companyLogo || '',
        website: body.companyWebsite || '',
        industry: body.companyIndustry || '',
        size: body.companySize || '11-50',
        description: body.aboutCompany || body.companyDescription || '',
        location: body.companyHeadquarters || '',
        recruiters: [user._id],
        emailVerified: true,
        provider: 'google',
        companyEmail: body.companyEmail || user.email
      });
      user.companyId = newCompany._id;
      await User.findByIdAndUpdate(user._id, { companyId: newCompany._id });
      return newCompany._id;
    }
  }

  if (companyId) {
    return companyId;
  }

  // Look for any existing company matching recruiter
  const existingCompany = await Company.findOne({ recruiters: user._id });
  if (existingCompany) {
    user.companyId = existingCompany._id;
    await User.findByIdAndUpdate(user._id, { companyId: existingCompany._id });
    return existingCompany._id;
  }

  return null;
};

exports.createJob = async (req, res) => {
  try {
    const Company = require('../models/Company');
    let company;
    try {
      company = await getOrCreateCompany(req.user, req.body);
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }

    if (!company) {
      return res.status(400).json({ success: false, message: 'Company is required' });
    }

    // Validate draft vs active required fields
    const status = req.body.status || 'active';
    if (status === 'active') {
      if (!req.body.title || !req.body.title.trim()) {
        return res.status(400).json({ success: false, message: 'Job Title is required to publish a job posting.' });
      }
      if (!req.body.description || !req.body.description.trim()) {
        return res.status(400).json({ success: false, message: 'Job Description is required to publish a job posting.' });
      }
      
      // Recruiters cannot publish jobs until company email is verified
      const companyDoc = await Company.findById(company);
      if (!companyDoc || !companyDoc.emailVerified) {
        return res.status(400).json({ success: false, message: 'You must verify a company email before publishing jobs.' });
      }
    } else {
      // For drafts, allow empty title and description with placeholders
      if (!req.body.title || !req.body.title.trim()) {
        req.body.title = 'Untitled Role';
      }
      if (!req.body.description || !req.body.description.trim()) {
        req.body.description = 'No description provided yet.';
      }
    }

    let contactEmail = req.body.recruiterContactEmail;
    if (status === 'active') {
      try {
        contactEmail = validateAndGetContactEmail(req.user, req.body.recruiterContactEmail);
      } catch (e) {
        return res.status(400).json({ success: false, message: e.message });
      }
    }

    const payload = {
      ...req.body,
      recruiterContactEmail: contactEmail,
      company,
      recruiter: req.user._id
    };

    let job = await Job.create(payload);

    job = await Job.findById(job._id).populate('company').populate('recruiter', 'name email');

    res.status(201).json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.aiCreateJob = async (req, res) => {
  try {
    // Generate the job structure but do NOT save it to database. 
    // Return to client so they can populate the manual form and review before publishing.
    const generated = await aiService.generateJob(req.body.prompt, req.user._id, { forceRegenerate: true });
    res.status(200).json({ success: true, job: generated.job, ai: generated });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const recruiterId = req.user?.role === 'recruiter' ? req.user?._id : null;

    const { search, status, page = 1, limit = 10, sort = '-createdAt' } = req.query;
    const filter = {};
    if (search) filter.$or = [{ title: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }];
    if (req.user.role === 'recruiter') {
      filter.recruiter = req.user._id;
      if (status) filter.status = status;
    } else {
      filter.status = 'active';
    }

    const jobs = await Job.find(filter)
      .populate('company')
      .populate('recruiter', 'name email')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Job.countDocuments(filter);

    res.json({ success: true, jobs, pagination: { page: +page, limit: +limit, total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('company')
      .populate('recruiter', 'name email');
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    job.viewsCount += 1;
    await job.save();
    res.json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const Company = require('../models/Company');
    const existingJob = await Job.findOne({ _id: req.params.id, recruiter: req.user._id });
    if (!existingJob) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    let company;
    try {
      company = await getOrCreateCompany(req.user, req.body);
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }

    const updateFields = { ...req.body };
    if (company) {
      updateFields.company = company;
    }

    // Validate draft vs active required fields
    const status = req.body.status || existingJob.status;
    const title = (req.body.title !== undefined) ? req.body.title : existingJob.title;
    const description = (req.body.description !== undefined) ? req.body.description : existingJob.description;

    if (status === 'active') {
      if (!title || !title.trim()) {
        return res.status(400).json({ success: false, message: 'Job Title is required to publish a job posting.' });
      }
      if (!description || !description.trim()) {
        return res.status(400).json({ success: false, message: 'Job Description is required to publish a job posting.' });
      }

      const companyDoc = await Company.findById(company || existingJob.company);
      if (!companyDoc || !companyDoc.emailVerified) {
        return res.status(400).json({ success: false, message: 'You must verify a company email before publishing jobs.' });
      }
    } else {
      if (req.body.title !== undefined && !req.body.title.trim()) {
        updateFields.title = 'Untitled Role';
      }
      if (req.body.description !== undefined && !req.body.description.trim()) {
        updateFields.description = 'No description provided yet.';
      }
    }

    if (status === 'active' && req.body.recruiterContactEmail !== undefined) {
      try {
        updateFields.recruiterContactEmail = validateAndGetContactEmail(req.user, req.body.recruiterContactEmail);
      } catch (e) {
        return res.status(400).json({ success: false, message: e.message });
      }
    }

    let job = await Job.findOneAndUpdate(
      { _id: req.params.id, recruiter: req.user._id },
      { $set: updateFields },
      { new: true }
    );
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    job = await Job.findById(job._id).populate('company').populate('recruiter', 'name email');

    res.json({ success: true, job });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({ _id: req.params.id, recruiter: req.user._id });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, message: 'Job deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.applyJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    const screening = await aiService.screenResume({}, job, req.user._id, { forceRegenerate: true });
    const skillMatch = await aiService.matchSkills(req.user.skills || [], job.skills || [], req.user._id, { forceRegenerate: true });

    const application = await Application.create({
      candidate: req.user._id,
      job: job._id,
      resume: req.body.resumeId,
      aiScore: screening.matchScore,
      skillMatch: skillMatch.matchPercentage,
      timeline: [{ status: 'applied', note: 'Application submitted' }]
    });

    job.applicationsCount += 1;
    await job.save();

    // Send Application Acknowledgement using recruiter's verified communication email
    const recruiterUser = await User.findById(job.recruiter);
    const fromEmail = recruiterUser?.communicationEmail || recruiterUser?.email;
    await sendEmail({
      to: req.user.email,
      from: fromEmail,
      subject: `Application Acknowledgement - ${job.title}`,
      html: `<p>Hi ${req.user.name},</p><p>We have successfully received your application for the role of <strong>${job.title}</strong> and will get back to you shortly.</p>`
    });

    res.status(201).json({ success: true, application, screening });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, message: 'Already applied' });
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getApplications = async (req, res) => {
  try {
    const recruiterId = req.user?.role === 'recruiter' ? req.user?._id : null;

    const filter = req.user.role === 'candidate'
      ? { candidate: req.user._id }
      : { job: { $in: await Job.find({ recruiter: req.user._id }).distinct('_id') } };

    const applications = await Application.find(filter)
      .populate('candidate', 'name email skills avatar verification')
      .populate('job', 'title company status')
      .sort('-createdAt');

    res.json({ success: true, applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate('candidate job');
    if (!application) return res.status(404).json({ success: false, message: 'Not found' });

    const status = req.body.status;
    const stage = req.body.stage;
    const note = req.body.note || '';

    if (status) {
      application.status = status;
      application.timeline.push({ status, note });
    }

    if (req.body.notes) application.notes = req.body.notes;
    if (req.body.interviewDate) application.interviewDate = req.body.interviewDate;

    await application.save();

    // Now update CandidatePipeline stage
    const CandidatePipeline = require('../models/CandidatePipeline');
    const AuditLog = require('../models/AuditLog');
    const Notification = require('../models/Notification');

    let pipeline = await CandidatePipeline.findOne({ application: application._id });
    if (!pipeline) {
      const Organization = require('../models/Organization');
      let org = await Organization.findOne({ owner: req.user._id }) || await Organization.findOne();
      if (org) {
        pipeline = await CandidatePipeline.create({
          application: application._id,
          organization: org._id,
          stage: stage || 'Applied',
          assignedMember: req.user._id
        });
      }
    } else if (stage) {
      pipeline.stage = stage;
      pipeline.activityHistory.push({
        user: req.user._id,
        action: 'move_stage',
        details: `Moved candidate stage to ${stage} via recruiter action`
      });
      await pipeline.save();
    }

    // Create Audit Log
    try {
      await AuditLog.create({
        user: req.user._id,
        username: req.user.name || 'System',
        action: 'update_application_status',
        details: `Updated application ${application._id} to status: ${status}, stage: ${stage}`,
        organization: pipeline ? pipeline.organization : null,
        ip: req.ip
      });
    } catch (auditErr) {
      console.error('Audit writing error:', auditErr);
    }

    // Create Notification
    try {
      await Notification.create({
        user: application.candidate._id,
        title: 'Application Status Updated',
        message: `Your application status for ${application.job.title} is now: ${status} (${stage || ''})`,
        type: 'info',
        link: '#/candidate/applications'
      });
    } catch (notifErr) {
      console.error('Notification creation error:', notifErr);
    }

    // Send emails
    try {
      const recruiterUser = await User.findById(application.job.recruiter);
      const fromEmail = recruiterUser?.communicationEmail || recruiterUser?.email;
      if (status === 'interviewing' || status === 'interview') {
        await sendEmail({
          to: application.candidate.email,
          from: fromEmail,
          subject: `Interview Invitation - ${application.job.title}`,
          html: `<p>Hi ${application.candidate.name},</p><p>You have been invited for an interview for the <strong>${application.job.title}</strong> role. Details: ${note || 'To be scheduled.'}</p>`
        });
      } else if (status === 'offer') {
        await sendEmail({
          to: application.candidate.email,
          from: fromEmail,
          subject: `Job Offer - ${application.job.title}`,
          html: `<p>Hi ${application.candidate.name},</p><p>We are pleased to extend an offer for the <strong>${application.job.title}</strong> role. Details: ${note || 'Details inside.'}</p>`
        });
      } else {
        await sendEmail({
          to: application.candidate.email,
          from: fromEmail,
          subject: `Application Update - ${application.job.title}`,
          html: `<p>Hi ${application.candidate.name},</p><p>Your application status has been updated to: <strong>${status}</strong>.</p>`
        });
      }
    } catch (emailErr) {
      console.error('Email send failed:', emailErr);
    }

    // Emit Socket.IO update
    try {
      const io = req.app.get('socketio');
      if (io) {
        io.emit('pipeline_changed', {
          cardId: pipeline ? pipeline._id : null,
          applicationId: application._id,
          newStage: stage,
          status: status,
          movedBy: req.user.name
        });
      }
    } catch (socketErr) {
      console.error('Socket emission failed:', socketErr);
    }

    res.json({ success: true, application, pipeline });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.rankCandidates = async (req, res) => {
  try {
    const Job = require('../models/Job');
    const Resume = require('../models/Resume');
    const User = require('../models/User');
    const atsService = require('../services/atsService');

    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    const applications = await Application.find({ job: req.params.jobId })
      .populate('candidate');

    const rankedList = [];

    for (const app of applications) {
      if (!app.candidate) continue;

      // 1. Get Resume
      const resume = await Resume.findOne({ user: app.candidate._id, isPrimary: true }) || await Resume.findOne({ user: app.candidate._id });

      // 2. ATS Score
      const atsResult = atsService.calculateATS(resume, job);
      const atsScore = atsResult.overallATSScore;

      // 3. Verification & sub-scores
      const verif = app.candidate.verification || {};
      const verifScore = verif.overallScore || 0;
      const githubScore = (verif.github && verif.github.score) || 0;
      const linkedinScore = (verif.linkedin && verif.linkedin.score) || 0;
      const leetcodeScore = (verif.leetcode && verif.leetcode.score) || 0;
      const hackerrankScore = (verif.hackerrank && verif.hackerrank.score) || 0;
      const aiScore = app.aiScore || 75;

      // 4. Formula: 40% ATS, 20% Verification, 15% GitHub, 10% LinkedIn, 5% LeetCode, 5% HackerRank, 5% AI Confidence
      const rankingScore = Math.round(
        (atsScore * 0.40) +
        (verifScore * 0.20) +
        (githubScore * 0.15) +
        (linkedinScore * 0.10) +
        (leetcodeScore * 0.05) +
        (hackerrankScore * 0.05) +
        (aiScore * 0.05)
      );

      // Save to database
      app.verificationScore = verifScore;
      app.atsScore = atsScore;
      app.candidateRankingScore = rankingScore;
      await app.save();

      rankedList.push({
        applicationId: app._id,
        candidateId: app.candidate._id,
        name: app.candidate.name,
        email: app.candidate.email,
        skills: app.candidate.skills,
        atsScore,
        verificationScore: verifScore,
        rankingScore,
        trustLevel: verif.trustLevel || 'Low',
        riskLevel: verif.riskLevel || 'High',
        fraudProbability: verif.fraudProbability || 0,
        status: app.status
      });
    }

    // Sort by rankingScore descending
    rankedList.sort((a, b) => b.rankingScore - a.rankingScore);

    res.json({ success: true, candidates: rankedList });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.reverseMatch = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    const matches = await aiService.reverseMatch(job, req.user._id, { forceRegenerate: true });
    res.json({ success: true, ...matches });
  } catch (error) {
    if (error.status === 429) return res.status(429).json({ success: false, message: error.message });
    res.status(500).json({ success: false, message: error.message });
  }
};
