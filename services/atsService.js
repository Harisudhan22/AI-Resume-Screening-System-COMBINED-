exports.calculateATS = (resume, job = {}) => {
  const fallback = {
    keywordScore: 70,
    experienceScore: 75,
    educationScore: 80,
    projectsScore: 70,
    certificationsScore: 60,
    formattingScore: 90,
    technicalSkills: 75,
    softSkills: 80,
    roleMatch: 75,
    overallATSScore: 75,
    confidenceScore: 85,
    missingKeywords: [],
    suggestions: ['Include more metrics in project descriptions', 'Add missing technology stack keywords']
  };

  if (!resume) return fallback;

  const parsed = resume.parsed || {};
  const resumeSkills = Array.isArray(parsed.skills) ? parsed.skills : (resume.skills || []);
  const jobSkills = job.skills || [];

  // 1. Keyword Score
  let keywordScore = 100;
  let missingKeywords = [];
  if (jobSkills.length > 0) {
    const matched = jobSkills.filter(s => resumeSkills.some(rs => rs.toLowerCase().trim() === s.toLowerCase().trim()));
    keywordScore = Math.round((matched.length / jobSkills.length) * 100);
    missingKeywords = jobSkills.filter(s => !resumeSkills.some(rs => rs.toLowerCase().trim() === s.toLowerCase().trim()));
  }

  // 2. Experience Score
  let experienceScore = 75;
  const experienceMin = job.experienceMin || 0;
  const candExp = parsed.experience ? parsed.experience.length * 2 : 2; // estimation
  if (experienceMin > 0) {
    experienceScore = Math.min(100, Math.round((candExp / experienceMin) * 100));
  }

  // 3. Education Score
  let educationScore = 80;
  if (parsed.education && parsed.education.length > 0) {
    educationScore = 95;
  }

  // 4. Projects Score
  let projectsScore = 70;
  if (parsed.experience && parsed.experience.some(exp => exp.description && exp.description.length > 50)) {
    projectsScore = 85;
  }

  // 5. Certifications Score
  let certificationsScore = 50;
  if (parsed.certifications && parsed.certifications.length > 0) {
    certificationsScore = 90;
  }

  // 6. Formatting Score
  let formattingScore = 90;
  if (resume.ocrText && resume.ocrText.includes('\n')) {
    formattingScore = 95;
  }

  // 7. Technical Skills & Soft Skills
  const technicalSkills = keywordScore;
  const softSkills = 80;

  // 8. Role Match
  const roleMatch = Math.round((keywordScore + experienceScore) / 2);

  // Overall ATS Score
  const overallATSScore = Math.round(
    (keywordScore * 0.30) +
    (experienceScore * 0.25) +
    (educationScore * 0.15) +
    (projectsScore * 0.15) +
    (certificationsScore * 0.05) +
    (formattingScore * 0.10)
  );

  const confidenceScore = overallATSScore;

  const suggestions = [];
  if (missingKeywords.length > 0) {
    suggestions.push(`Consider adding these missing keywords to your resume: ${missingKeywords.slice(0, 5).join(', ')}.`);
  }
  if (experienceScore < 70) {
    suggestions.push('Highlight relevant project contributions that map directly to the required years of experience.');
  }
  if (formattingScore < 85) {
    suggestions.push('Ensure your resume format uses standard headers (Education, Experience, Skills) for optimal scanner parsing.');
  }
  if (suggestions.length === 0) {
    suggestions.push('Your resume is extremely well formatted and matches the role criteria.');
  }

  return {
    keywordScore,
    experienceScore,
    educationScore,
    projectsScore,
    certificationsScore,
    formattingScore,
    technicalSkills,
    softSkills,
    roleMatch,
    overallATSScore,
    confidenceScore,
    missingKeywords,
    suggestions
  };
};
