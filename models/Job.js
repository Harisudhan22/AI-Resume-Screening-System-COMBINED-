const mongoose = require('mongoose');

const screeningQuestionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  questionType: { type: String, enum: ['text', 'yes-no', 'multiple-choice'], default: 'text' },
  options: [{ type: String }]
});

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true },
  requirements: [{ type: String }],
  skills: [{ type: String }],
  experienceMin: { type: Number, default: 0 },
  experienceMax: { type: Number, default: 10 },
  salaryMin: { type: Number, default: 0 },
  salaryMax: { type: Number, default: 0 },
  location: { type: String, default: 'Remote' },
  type: { type: String, default: 'full-time' }, // full-time, part-time, contract, internship, temporary, other
  status: { type: String, enum: ['draft', 'active', 'closed', 'paused'], default: 'active' },
  aiGenerated: { type: Boolean, default: false },
  applicationsCount: { type: Number, default: 0 },
  viewsCount: { type: Number, default: 0 },
  recruiterContactEmail: { type: String, trim: true },
  deadline: Date,

  // Advanced ATS Fields
  department: { type: String, default: '' },
  workplaceType: { type: String, enum: ['onsite', 'remote', 'hybrid'], default: 'remote' },
  experienceLevel: { type: String, enum: ['entry', 'mid', 'senior', 'director', 'executive'], default: 'mid' },
  
  // Location details
  country: { type: String, default: '' },
  state: { type: String, default: '' },
  city: { type: String, default: '' },

  // Salary preferences
  currency: { type: String, default: 'USD' },
  hideSalary: { type: Boolean, default: false },

  // Role details
  summary: { type: String, default: '' },
  responsibilities: [{ type: String }],
  preferredQualifications: [{ type: String }],
  niceToHaveSkills: [{ type: String }],
  technologies: [{ type: String }],
  education: { type: String, default: '' },
  certifications: [{ type: String }],

  // Hiring details
  openingsCount: { type: Number, default: 1 },
  hiringManager: { type: String, default: '' },
  joiningDate: Date,

  // Benefits
  benefits: {
    healthInsurance: { type: Boolean, default: false },
    pf: { type: Boolean, default: false },
    bonus: { type: Boolean, default: false },
    flexibleHours: { type: Boolean, default: false },
    remote: { type: Boolean, default: false },
    paidLeave: { type: Boolean, default: false },
    learningBudget: { type: Boolean, default: false },
    relocation: { type: Boolean, default: false },
    stockOptions: { type: Boolean, default: false },
    visaSponsorship: { type: Boolean, default: false }
  },

  // Candidate preferences
  candidatePreferences: {
    languages: [{ type: String }],
    portfolioRequired: { type: Boolean, default: false },
    githubRequired: { type: Boolean, default: false },
    linkedinRequired: { type: Boolean, default: false },
    noticePeriod: { type: String, default: '' }
  },

  // Custom screening questions
  screeningQuestions: [screeningQuestionSchema],

  // AI Generation Keywords
  keywords: [{ type: String }],
  atsKeywords: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);
