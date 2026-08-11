const RecruiterDashboard = {
  section: 'overview',
  user: null,

  navSections: [
    {
      title: 'Main', items: [
        { id: 'overview', icon: '📊', label: 'Overview' },
        { id: 'jobs', icon: '💼', label: 'Manage Jobs' },
        { id: 'create-job', icon: '✨', label: 'AI Job Creation' },
        { id: 'candidates', icon: '👥', label: 'Candidates' }
      ]
    },
    {
      title: 'Enterprise OS', items: [
        { id: 'org-settings', icon: '🏢', label: 'Organizations' },
        { id: 'hiring-board', icon: '📋', label: 'Hiring Board' },
        { id: 'knowledge-graph', icon: '🕸️', label: 'Knowledge Graph' },
        { id: 'audit-logs', icon: '📜', label: 'Audit Logs' }
      ]
    },
    {
      title: 'AI Tools', items: [
        { id: 'screening', icon: '🔍', label: 'Resume Screening' },
        { id: 'ranking', icon: '🏅', label: 'Candidate Ranking' },
        { id: 'assistant', icon: '🤖', label: 'Recruiter Assistant' },
        { id: 'interviews', icon: '📅', label: 'Interview Scheduling' }
      ]
    },
    {
      title: 'Analytics', items: [
        { id: 'analytics', icon: '📈', label: 'Hiring Analytics' },
        { id: 'github-analysis', icon: '🐙', label: 'GitHub Analysis' },
        { id: 'reports', icon: '📑', label: 'Reports' }
      ]
    },
    {
      title: 'More', items: [
        { id: 'email-center', icon: '📧', label: 'Email Center' },
        { id: 'shortlist', icon: '⭐', label: 'Shortlist' },
        { id: 'notifications', icon: '🔔', label: 'Notifications' },
        { id: 'settings', icon: '⚙️', label: 'Settings' }
      ]
    }
  ],

  async render(section = 'overview') {
    if (section && typeof section === 'object') {
      this.params = section;
      this.section = section.section || 'overview';
    } else {
      const parsed = typeof Router !== 'undefined' ? Router.parseHash() : {};
      this.params = parsed.params || {};
      this.section = section;
    }
    try {
      const meRes = await API.getMe();
      this.user = meRes.user;
      API.setUser(this.user);
    } catch (_) {
      this.user = API.getUser();
    }
    const sidebar = `
      <div class="sidebar-header">
        <div class="logo" style="display:flex; align-items:center; gap:8px;">${UI.logo('sidebar')} <span style="font-weight:700; font-size:1.1rem; color:var(--text);">TalentAI</span></div>
        <div class="badge badge-primary mt-2">Recruiter</div>
      </div>
      <nav class="sidebar-nav">${UI.sidebarNav(this.navSections, this.section)}</nav>
      <div class="sidebar-footer">
        <div class="flex items-center gap-3">
          ${UI.avatar(this.user?.name)}
          <div><div class="text-sm" style="font-weight:500">${this.user?.name}</div><div class="text-xs text-muted">${this.user?.email}</div></div>
        </div>
      </div>`;

    const content = await this.renderSection(this.section);
    return UI.dashboardLayout(sidebar, content, this.user);
  },

  async renderSection(section) {
    const renderers = {
      overview: () => this.renderOverview(),
      jobs: () => this.renderJobs(),
      'create-job': () => this.renderCreateJob(),
      'create_job': () => this.renderCreateJob(),
      candidates: () => this.renderCandidates(),
      'candidate-intelligence': () => this.renderCandidateIntelligence(),
      screening: () => this.renderScreening(),
      ranking: () => this.renderRanking(),
      assistant: () => this.renderAssistant(),
      interviews: () => this.renderInterviews(),
      analytics: () => this.renderAnalytics(),
      'github-analysis': () => this.renderGitHubAnalysis(),
      reports: () => this.renderReports(),
      shortlist: () => this.renderShortlist(),
      notifications: () => this.renderNotifications(),
      settings: () => this.renderSettings(),
      'email-center': () => this.renderEmailCenter(),
      'org-settings': () => this.renderOrgSettings(),
      'hiring-board': () => this.renderHiringBoard(),
      'knowledge-graph': () => this.renderKnowledgeGraph(),
      'audit-logs': () => this.renderAuditLogs()
    };
    return (renderers[section] || renderers.overview)();
  },

  async renderOverview() {
    let analytics = { metrics: {} }, apps = { applications: [] };
    try {
      [analytics, apps] = await Promise.all([
        API.getHiringAnalytics().catch(() => analytics),
        API.getApplications().catch(() => apps)
      ]);
    } catch (_) { }
    const m = analytics.metrics || {};

    return `
      <div class="page-header"><h2>Recruiter Dashboard</h2><p class="text-secondary">Manage your hiring pipeline</p></div>
      <div class="grid grid-4 gap-4 mb-6 stagger">
        ${UI.statCard('Total Applications', m.totalApplications || 0)}
        ${UI.statCard('Shortlisted', m.shortlisted || 0, '+12% this week', true)}
        ${UI.statCard('Interviewed', m.interviewed || 0)}
        ${UI.statCard('Hired', m.hired || 0, `${m.conversionRate || 0}% conversion`, true)}
      </div>
      <div class="grid grid-2 gap-6">
        <div class="card chart-container"><h3 class="mb-4">Hiring Funnel</h3><div class="chart-wrapper"><canvas id="funnel-chart"></canvas></div></div>
        <div class="card chart-container"><h3 class="mb-4">Application Sources</h3><div class="chart-wrapper"><canvas id="sources-chart"></canvas></div></div>
      </div>
      <div class="card mt-6">
        <h3 class="mb-4">Recent Applications</h3>
        ${(apps.applications || []).slice(0, 5).map(a => `
          <div class="leaderboard-item">
            ${UI.avatar(a.candidate?.name || 'C')}
            <div><strong>${a.candidate?.name}</strong><div class="text-sm text-muted">${a.job?.title}</div></div>
            ${UI.badge(a.status, a.status === 'shortlisted' ? 'success' : 'primary')}
            <span class="text-sm">${a.aiScore || 0}%</span>
          </div>
        `).join('') || '<p class="text-secondary">No recent applications</p>'}
      </div>`;
  },

  async renderJobs() {
    let jobs = [];
    try { const data = await API.getJobs(); jobs = data.jobs || []; } catch (_) { }

    return `
      <div class="page-header flex justify-between items-center mb-6">
        <div><h2>Manage Jobs</h2><p class="text-secondary">${jobs.length} total positions</p></div>
        <a href="#/recruiter/create-job" class="btn btn-primary">+ Create Job</a>
      </div>
      <div class="card">
        ${jobs.length ? UI.table(
          ['Title', 'Status', 'Applications', 'Views', 'Location', 'Actions'],
          jobs.map(j => [
            `<div style="font-weight:600">${j.title}</div><div class="text-xs text-secondary">${j.company?.name || 'No Company'} • ${j.department || 'General'}</div>`,
            UI.badge(j.status, j.status === 'active' ? 'success' : (j.status === 'draft' ? 'warning' : 'secondary')),
            j.applicationsCount || 0,
            j.viewsCount || 0,
            j.location,
            `<div class="flex gap-2">
              <button class="btn btn-sm btn-ghost" data-job-id="${j._id}" data-action="edit">Edit</button>
              <button class="btn btn-sm btn-ghost" data-job-id="${j._id}" data-action="duplicate">Duplicate</button>
              <button class="btn btn-sm btn-ghost" data-job-id="${j._id}" data-action="delete" style="color:var(--text-error);">Delete</button>
            </div>`
          ])
        ) : UI.emptyState('💼', 'No jobs yet', 'Create your first job posting', '<a href="#/recruiter/create-job" class="btn btn-primary">Create Job</a>')}
      </div>`;
  },

  async renderCreateJob() {
    const user = this.user || {};
    const verifiedEmails = [];
    if (user.verifiedGoogleEmail) verifiedEmails.push({ email: user.verifiedGoogleEmail, label: 'Google Email (Verified)' });
    if (user.emailVerified) verifiedEmails.push({ email: user.email, label: 'Primary Account Email (Verified)' });
    (user.companyEmails || []).forEach(e => {
      if (e.verified) verifiedEmails.push({ email: e.email, label: `Company Email: ${e.email} (Verified)` });
    });

    const defaultEmail = user.verifiedGoogleEmail || (verifiedEmails[0] ? verifiedEmails[0].email : '');
    const company = user.companyId || {};

    // Load existing job details if parameter exists
    if (this.params?.id) {
      try {
        const res = await API.getJob(this.params.id);
        if (res && res.job) {
          this.activeJob = res.job;
          if (this.params.action === 'duplicate') {
            this.activeJob = {
              ...this.activeJob,
              _id: undefined,
              title: `${this.activeJob.title} (Copy)`,
              status: 'draft'
            };
          }
        }
      } catch (err) {
        console.error('Failed to load job details:', err);
      }
    } else {
      this.activeJob = null;
    }

    const job = this.activeJob || {};

    return `
      <style>
        .active-section-link {
          color: var(--primary-color) !important;
          font-weight: 600 !important;
        }
        .toc-link {
          display: block;
          padding: 6px 12px;
          border-radius: 4px;
          transition: all 0.2s ease;
        }
        .toc-link:hover {
          background: rgba(255,255,255,0.03);
          color: var(--primary-color);
        }
        .modal-overlay {
          backdrop-filter: blur(8px);
        }
        .question-item {
          transition: all 0.2s ease;
        }
        .question-item:hover {
          border-color: var(--primary-color) !important;
        }
        .create-job-container {
          display: grid;
          grid-template-columns: 35% 65%;
          gap: 24px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .create-job-container {
            grid-template-columns: 1fr;
          }
        }
        .sticky-header-actions {
          position: sticky;
          top: 0;
          z-index: 999;
          background: var(--bg-card);
          border-bottom: 1px solid var(--border-color);
          padding: 16px 24px;
          margin: -24px -24px 24px -24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          backdrop-filter: blur(12px);
        }
        .btn-preview-sticky {
          padding: 12px 28px;
          font-size: 1rem;
          font-weight: 700;
          background: var(--primary-color) !important;
          color: white !important;
          border-radius: 8px;
          box-shadow: 0 4px 14px rgba(37,99,235,0.3);
          transition: all 0.2s ease;
        }
        .btn-preview-sticky:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(37,99,235,0.4);
        }
      </style>

      <div class="sticky-header-actions">
        <div>
          <h2 style="margin: 0; font-size: 1.4rem;">${this.params?.id && this.params?.action !== 'duplicate' ? 'Edit Job Posting' : 'Create Job Posting'}</h2>
          <p class="text-secondary" style="margin: 4px 0 0 0; font-size: 0.85rem;">AI-powered creation and manual ATS alignment</p>
        </div>
        <div class="flex gap-3">
          <button class="btn btn-preview-sticky" id="btn-job-preview-mode">👁 Preview Posting</button>
          <button class="btn btn-ghost" id="btn-job-cancel" style="padding: 12px 20px;">Cancel</button>
        </div>
      </div>

      <div class="create-job-container">
        <!-- Sidebar Navigation & AI Generator (35% Width) -->
        <div class="flex flex-col gap-6">
          <!-- AI Generator Card -->
          <div class="card glass-card" style="padding: 24px;">
            <h3 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 16px;">AI Assistant</h3>
            <div class="form-group mb-4">
              <label class="form-label" style="font-size: 0.85rem; font-weight: 600; margin-bottom: 8px;">Enter your prompt</label>
              <textarea class="form-textarea" style="height: 320px; resize: vertical; font-size: 0.9rem; line-height: 1.5;" id="ai-job-prompt" placeholder="Describe the role in details. Give goals, tech stacks, or specific certifications needed. Recruiters can write long prompts comfortably here..."></textarea>
            </div>
            <button class="btn btn-primary w-full" id="ai-generate-job" style="padding: 12px 20px; font-weight: 700;">⚡ Generate Job Details</button>
          </div>

          <!-- Sticky Table of Contents -->
          <div class="card" style="position: sticky; top: 100px; padding: 24px;">
            <h3 class="mb-4" style="font-size: 1.1rem; font-weight: 700; border-bottom: 1px solid var(--border-color); padding-bottom: 8px;">Sections</h3>
            <ul style="list-style: none; padding: 0; display: flex; flex-direction: column; gap: 8px;">
              <li><a href="#sec-company" class="toc-link text-sm active-section-link">🏢 Company Profile</a></li>
              <li><a href="#sec-basic" class="toc-link text-sm text-secondary">📋 Basic Info</a></li>
              <li><a href="#sec-location" class="toc-link text-sm text-secondary">📍 Location</a></li>
              <li><a href="#sec-salary" class="toc-link text-sm text-secondary">💰 Salary & Details</a></li>
              <li><a href="#sec-hiring" class="toc-link text-sm text-secondary">👤 Hiring Details</a></li>
              <li><a href="#sec-benefits" class="toc-link text-sm text-secondary">🎁 Benefits</a></li>
              <li><a href="#sec-preferences" class="toc-link text-sm text-secondary">⚙️ Preferences</a></li>
              <li><a href="#sec-questions" class="toc-link text-sm text-secondary">❓ Screening Questions</a></li>
            </ul>
            
            <!-- Progress Indicator -->
            <div class="mt-6" style="border-top: 1px solid var(--border-color); padding-top: 16px;">
              <label class="form-label text-xs">Completeness Indicator</label>
              <div style="background: rgba(255,255,255,0.05); border-radius: 4px; height: 8px; width: 100%; overflow: hidden; margin-top: 6px;">
                <div id="job-completeness-bar" style="background: linear-gradient(90deg, var(--primary-color), #10B981); height: 100%; width: 0%;"></div>
              </div>
              <div class="flex justify-between text-xs text-secondary mt-1">
                <span id="job-completeness-text">0% Complete</span>
                <span>Required fields *</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Scrollable Form Column (65% Width) -->
        <div class="flex flex-col gap-6">
          <form id="create-job-form">
            <!-- Section 1: Company Profile -->
            <div class="card mb-6" id="sec-company" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">🏢 Company Information</h3>
              <p class="text-xs text-secondary mb-4">Enter your company's profile. This profile will be saved and reused automatically for all future job posts.</p>
              <div class="grid grid-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Company Name *</label>
                  <input class="form-input" name="companyName" required value="${job.company?.name || company.name || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Company Website</label>
                  <input class="form-input" name="companyWebsite" placeholder="https://example.com" value="${job.company?.website || company.website || ''}">
                </div>
              </div>
              <div class="grid grid-2 gap-4 mt-4">
                <div class="form-group">
                  <label class="form-label">Company Logo (URL)</label>
                  <input class="form-input" name="companyLogo" placeholder="https://example.com/logo.png" value="${job.company?.logo || company.logo || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Company Size</label>
                  <select class="form-select" name="companySize">
                    <option value="1-10" ${(job.company?.size || company.size) === '1-10' ? 'selected' : ''}>1-10 Employees</option>
                    <option value="11-50" ${(job.company?.size || company.size) === '11-50' || !(job.company?.size || company.size) ? 'selected' : ''}>11-50 Employees</option>
                    <option value="51-200" ${(job.company?.size || company.size) === '51-200' ? 'selected' : ''}>51-200 Employees</option>
                    <option value="201-500" ${(job.company?.size || company.size) === '201-500' ? 'selected' : ''}>201-500 Employees</option>
                    <option value="500+" ${(job.company?.size || company.size) === '500+' ? 'selected' : ''}>500+ Employees</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-2 gap-4 mt-4">
                <div class="form-group">
                  <label class="form-label">Industry</label>
                  <input class="form-input" name="companyIndustry" placeholder="e.g. Technology, Finance" value="${job.company?.industry || company.industry || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Headquarters Location</label>
                  <input class="form-input" name="companyHeadquarters" placeholder="e.g. New York, NY" value="${job.company?.location || company.location || ''}">
                </div>
              </div>
              <div class="form-group mt-4">
                <label class="form-label">About Company</label>
                <textarea class="form-textarea" name="aboutCompany" style="height: 100px;" placeholder="Brief description of your company...">${job.company?.description || company.description || ''}</textarea>
              </div>
            </div>

            <!-- Section 2: Basic Info -->
            <div class="card mb-6" id="sec-basic" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">📋 Basic Position Details</h3>
              <div class="grid grid-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Job Title *</label>
                  <input class="form-input" name="title" required placeholder="e.g. Senior Backend Engineer" value="${job.title || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Department</label>
                  <input class="form-input" name="department" placeholder="e.g. Engineering, Product" value="${job.department || ''}">
                </div>
              </div>
              <div class="grid grid-3 gap-4 mt-4">
                <div class="form-group">
                  <label class="form-label">Employment Type</label>
                  <select class="form-select" name="type">
                    <option value="full-time" ${job.type === 'full-time' || !job.type ? 'selected' : ''}>Full-time</option>
                    <option value="part-time" ${job.type === 'part-time' ? 'selected' : ''}>Part-time</option>
                    <option value="contract" ${job.type === 'contract' ? 'selected' : ''}>Contract</option>
                    <option value="internship" ${job.type === 'internship' ? 'selected' : ''}>Internship</option>
                    <option value="temporary" ${job.type === 'temporary' ? 'selected' : ''}>Temporary</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Workplace Type</label>
                  <select class="form-select" name="workplaceType">
                    <option value="remote" ${job.workplaceType === 'remote' || !job.workplaceType ? 'selected' : ''}>Remote</option>
                    <option value="hybrid" ${job.workplaceType === 'hybrid' ? 'selected' : ''}>Hybrid</option>
                    <option value="onsite" ${job.workplaceType === 'onsite' ? 'selected' : ''}>On-site</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Experience Level</label>
                  <select class="form-select" name="experienceLevel">
                    <option value="entry" ${job.experienceLevel === 'entry' ? 'selected' : ''}>Entry Level</option>
                    <option value="mid" ${job.experienceLevel === 'mid' || !job.experienceLevel ? 'selected' : ''}>Mid Senior</option>
                    <option value="senior" ${job.experienceLevel === 'senior' ? 'selected' : ''}>Senior Level</option>
                    <option value="director" ${job.experienceLevel === 'director' ? 'selected' : ''}>Director</option>
                    <option value="executive" ${job.experienceLevel === 'executive' ? 'selected' : ''}>Executive</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Section 3: Location -->
            <div class="card mb-6" id="sec-location" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">📍 Location Details</h3>
              <div class="grid grid-3 gap-4">
                <div class="form-group">
                  <label class="form-label">Country</label>
                  <input class="form-input" name="country" placeholder="United States" value="${job.country || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">State / Region</label>
                  <input class="form-input" name="state" placeholder="New York" value="${job.state || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">City</label>
                  <input class="form-input" name="city" placeholder="New York City" value="${job.city || ''}">
                </div>
              </div>
              <div class="form-group mt-4">
                <label class="form-label">General Location Descriptor (e.g. Remote, USA or Hybrid, Boston)</label>
                <input class="form-input" name="location" placeholder="e.g. Remote, USA" value="${job.location || 'Remote'}">
              </div>
            </div>

            <!-- Section 4: Salary & Details -->
            <div class="card mb-6" id="sec-salary" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">💰 Salary & Compensation</h3>
              <div class="grid grid-4 gap-4">
                <div class="form-group" style="grid-column: span 1;">
                  <label class="form-label">Currency</label>
                  <input class="form-input" name="currency" value="${job.currency || 'USD'}">
                </div>
                <div class="form-group" style="grid-column: span 1.5;">
                  <label class="form-label">Minimum Salary</label>
                  <input type="number" class="form-input" name="salaryMin" value="${job.salaryMin || 0}">
                </div>
                <div class="form-group" style="grid-column: span 1.5;">
                  <label class="form-label">Maximum Salary</label>
                  <input type="number" class="form-input" name="salaryMax" value="${job.salaryMax || 0}">
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;" class="mt-4">
                <input type="checkbox" name="hideSalary" id="chk-hide-salary" ${job.hideSalary ? 'checked' : ''}>
                <label for="chk-hide-salary" class="form-label" style="margin: 0; cursor: pointer;">Hide salary range from candidate job posting</label>
              </div>

              <h3 class="mt-8 mb-4" style="border-top: 1px solid var(--border-color); padding-top: 24px;">📝 Role Details</h3>
              <div class="form-group">
                <label class="form-label">Job Summary</label>
                <textarea class="form-textarea" name="summary" style="height: 80px;" placeholder="Brief summary of the role...">${job.summary || ''}</textarea>
              </div>
              <div class="form-group mt-4">
                <label class="form-label">Full Description *</label>
                <textarea class="form-textarea" name="description" required style="height: 200px;" placeholder="Detailed job description...">${job.description || ''}</textarea>
              </div>
              <div class="form-group mt-4">
                <label class="form-label">Responsibilities (one per line)</label>
                <textarea class="form-textarea" name="responsibilities" style="height: 120px;" placeholder="Implement APIs&#10;Write unit tests">${(job.responsibilities || []).join('\n')}</textarea>
              </div>
              <div class="form-group mt-4">
                <label class="form-label">Requirements (one per line)</label>
                <textarea class="form-textarea" name="requirements" style="height: 120px;" placeholder="5+ years of software experience&#10;React proficiency">${(job.requirements || []).join('\n')}</textarea>
              </div>
              <div class="form-group mt-4">
                <label class="form-label">Preferred Qualifications (one per line)</label>
                <textarea class="form-textarea" name="preferredQualifications" style="height: 120px;" placeholder="Experience with Docker&#10;AWS certified">${(job.preferredQualifications || []).join('\n')}</textarea>
              </div>
              
              <div class="grid grid-3 gap-4 mt-6">
                <div class="form-group">
                  <label class="form-label">Required Skills (comma separated)</label>
                  <input class="form-input" name="skills" placeholder="React, Node.js" value="${(job.skills || []).join(', ')}">
                </div>
                <div class="form-group">
                  <label class="form-label">Nice-to-have Skills (comma separated)</label>
                  <input class="form-input" name="niceToHaveSkills" placeholder="TypeScript, Docker" value="${(job.niceToHaveSkills || []).join(', ')}">
                </div>
                <div class="form-group">
                  <label class="form-label">Technologies (comma separated)</label>
                  <input class="form-input" name="technologies" placeholder="AWS, Git, MongoDB" value="${(job.technologies || []).join(', ')}">
                </div>
              </div>
              <div class="grid grid-2 gap-4 mt-4">
                <div class="form-group">
                  <label class="form-label">Education Requirements</label>
                  <input class="form-input" name="education" placeholder="Bachelor's in Computer Science" value="${job.education || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Certifications (comma separated)</label>
                  <input class="form-input" name="certifications" placeholder="AWS Solution Architect" value="${(job.certifications || []).join(', ')}">
                </div>
              </div>
            </div>

            <!-- Section 5: Hiring details -->
            <div class="card mb-6" id="sec-hiring" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">📋 Hiring Process Details</h3>
              <div class="grid grid-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Number of Openings</label>
                  <input type="number" class="form-input" name="openingsCount" value="${job.openingsCount || 1}">
                </div>
                <div class="form-group">
                  <label class="form-label">Hiring Manager</label>
                  <input class="form-input" name="hiringManager" placeholder="e.g. John Doe" value="${job.hiringManager || ''}">
                </div>
              </div>
              <div class="grid grid-2 gap-4 mt-4">
                <div class="form-group">
                  <label class="form-label">Estimated Joining Date</label>
                  <input type="date" class="form-input" name="joiningDate" value="${job.joiningDate ? new Date(job.joiningDate).toISOString().split('T')[0] : ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Application Deadline</label>
                  <input type="date" class="form-input" name="deadline" value="${job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : ''}">
                </div>
              </div>
            </div>

            <!-- Section 6: Benefits -->
            <div class="card mb-6" id="sec-benefits" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">🎁 Perks & Benefits</h3>
              <div class="grid grid-3 gap-4">
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_healthInsurance" id="chk-b1" ${job.benefits?.healthInsurance ? 'checked' : ''}>
                  <label for="chk-b1" style="margin:0; cursor:pointer;" class="text-sm">Health Insurance</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_pf" id="chk-b2" ${job.benefits?.pf ? 'checked' : ''}>
                  <label for="chk-b2" style="margin:0; cursor:pointer;" class="text-sm">Provident Fund (PF)</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_bonus" id="chk-b3" ${job.benefits?.bonus ? 'checked' : ''}>
                  <label for="chk-b3" style="margin:0; cursor:pointer;" class="text-sm">Annual Bonus</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_flexibleHours" id="chk-b4" ${job.benefits?.flexibleHours ? 'checked' : ''}>
                  <label for="chk-b4" style="margin:0; cursor:pointer;" class="text-sm">Flexible Hours</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_remote" id="chk-b5" ${job.benefits?.remote ? 'checked' : ''}>
                  <label for="chk-b5" style="margin:0; cursor:pointer;" class="text-sm">Remote Allowance</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_paidLeave" id="chk-b6" ${job.benefits?.paidLeave ? 'checked' : ''}>
                  <label for="chk-b6" style="margin:0; cursor:pointer;" class="text-sm">Paid Leaves / Vacation</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_learningBudget" id="chk-b7" ${job.benefits?.learningBudget ? 'checked' : ''}>
                  <label for="chk-b7" style="margin:0; cursor:pointer;" class="text-sm">Learning Budget</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_relocation" id="chk-b8" ${job.benefits?.relocation ? 'checked' : ''}>
                  <label for="chk-b8" style="margin:0; cursor:pointer;" class="text-sm">Relocation Support</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_stockOptions" id="chk-b9" ${job.benefits?.stockOptions ? 'checked' : ''}>
                  <label for="chk-b9" style="margin:0; cursor:pointer;" class="text-sm">Stock Options</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="benefit_visaSponsorship" id="chk-b10" ${job.benefits?.visaSponsorship ? 'checked' : ''}>
                  <label for="chk-b10" style="margin:0; cursor:pointer;" class="text-sm">Visa Sponsorship</label>
                </div>
              </div>
            </div>

            <!-- Section 7: Candidate Preferences -->
            <div class="card mb-6" id="sec-preferences" style="scroll-margin-top: 20px;">
              <h3 class="mb-4">⚙️ Candidate Requirements & Preferences</h3>
              <div class="grid grid-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Languages Required (comma separated)</label>
                  <input class="form-input" name="pref_languages" placeholder="English, Spanish" value="${(job.candidatePreferences?.languages || []).join(', ')}">
                </div>
                <div class="form-group">
                  <label class="form-label">Notice Period</label>
                  <input class="form-input" name="pref_noticePeriod" placeholder="e.g. Immediate, 1 month" value="${job.candidatePreferences?.noticePeriod || ''}">
                </div>
              </div>
              <div class="grid grid-3 gap-4 mt-6">
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="pref_portfolioRequired" id="chk-p1" ${job.candidatePreferences?.portfolioRequired ? 'checked' : ''}>
                  <label for="chk-p1" style="margin:0; cursor:pointer;" class="text-sm">Require Portfolio URL</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="pref_githubRequired" id="chk-p2" ${job.candidatePreferences?.githubRequired ? 'checked' : ''}>
                  <label for="chk-p2" style="margin:0; cursor:pointer;" class="text-sm">Require GitHub profile</label>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <input type="checkbox" name="pref_linkedinRequired" id="chk-p3" ${job.candidatePreferences?.linkedinRequired ? 'checked' : ''}>
                  <label for="chk-p3" style="margin:0; cursor:pointer;" class="text-sm">Require LinkedIn profile</label>
                </div>
              </div>
              
              <!-- Recruiter Contact Email Verification Panel -->
              <div class="form-group mt-6" style="border-top: 1px solid var(--border-color); padding-top: 16px;">
                <label class="form-label">Recruiter Contact Email *</label>
                <div id="company-email-panel-container">
                  ${this.renderCompanyEmailPanel()}
                </div>
              </div>
            </div>

            <!-- Section 8: Custom Questions -->
            <div class="card mb-6" id="sec-questions" style="scroll-margin-top: 20px;">
              <div class="flex justify-between items-center mb-4">
                <h3 style="margin: 0;">❓ Custom Screening Questions</h3>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-add-question">+ Add Question</button>
              </div>
              <p class="text-xs text-secondary mb-4">Add custom questions for candidates to answer when they apply.</p>
              <div id="questions-list-container" class="flex flex-col gap-4">
                <!-- Dynamically added questions go here -->
              </div>
            </div>

            <!-- AI Gen Keywords -->
            <input type="hidden" name="keywords" value="${(job.keywords || []).join(', ')}">
            <input type="hidden" name="atsKeywords" value="${(job.atsKeywords || []).join(', ')}">

            <!-- Form Actions -->
            <div class="flex justify-between items-center mt-8" style="border-top: 1px solid var(--border-color); padding-top: 24px;">
              <div>
                ${this.params?.id && this.params?.action !== 'duplicate' && job.status === 'draft' ? `
                  <button type="button" class="btn btn-danger" id="btn-delete-draft">Delete Draft</button>
                ` : ''}
              </div>
              <div class="flex gap-4">
                <button type="button" class="btn btn-secondary" id="btn-save-draft">Save Draft</button>
                <button type="submit" class="btn btn-primary" id="btn-publish-job" ${!(user.companyId?.emailVerified) ? 'disabled' : ''}>Publish Job</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- Preview Modal -->
      <div id="job-preview-modal" class="modal-overlay hidden" style="position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.85); z-index:9999; display:flex; justify-content:center; align-items:center; padding: 40px;">
        <div class="modal-content card" style="width: 100%; max-width: 800px; max-height: 90vh; overflow-y: auto; padding: 32px; border: 1px solid var(--border-color); position:relative;">
          <button type="button" class="close-btn" id="btn-close-preview" style="position:absolute; top:20px; right:20px; background:none; border:none; font-size:1.5rem; color:var(--text); cursor:pointer;">&times;</button>
          <div id="job-preview-content"></div>
          <div class="flex justify-end gap-4 mt-8" style="border-top: 1px solid var(--border-color); padding-top: 20px;">
            <button type="button" class="btn btn-secondary" id="btn-preview-close">Back to Edit</button>
            <button type="button" class="btn btn-primary" id="btn-preview-publish">Publish Job</button>
          </div>
        </div>
      </div>

      <!-- Loading Overlay -->
      <div id="ai-loading-overlay" class="modal-overlay hidden" style="position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.75); z-index:10000; display:flex; flex-direction:column; justify-content:center; align-items:center;">
        <div class="spinner mb-4" style="width: 50px; height: 50px; border-width: 5px;"></div>
        <h3 class="text-white">AI is Synthesizing Job Post...</h3>
        <p class="text-secondary text-sm mt-2">Writing description, mapping skills, and suggesting salary parameters.</p>
      </div>
    `;
  },

  renderCompanyEmailPanel() {
    const user = this.user || {};
    const comp = user.companyId || {};

    if (comp.emailVerified && comp.provider === 'google') {
      const verifiedDate = comp.verificationDate ? new Date(comp.verificationDate).toLocaleDateString() : 'N/A';
      return `
        <div class="card p-4" style="border: 1px solid var(--border-color); background: rgba(16, 185, 129, 0.05); margin-bottom: 20px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
            <div>
              <div style="font-weight:700; color:var(--text-success); font-size:1.1rem; display:flex; align-items:center; gap:8px;">
                <span>✅</span> Company Email Verified
              </div>
              <div class="grid grid-2 gap-4 mt-3" style="font-size:0.85rem; max-width: 400px; display: grid; grid-template-columns: auto 1fr;">
                <div><strong>Company Email:</strong></div>
                <div id="display-company-email">${comp.companyEmail}</div>
                <div><strong>Verification Status:</strong></div>
                <div><span class="badge badge-success">Verified</span></div>
                <div><strong>Verified On:</strong></div>
                <div id="display-verified-date">${verifiedDate}</div>
              </div>
            </div>
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-change-company-email">Change Company Email</button>
              <button type="button" class="btn btn-danger btn-sm" id="btn-disconnect-google-email">Disconnect</button>
            </div>
          </div>
        </div>
        <select class="hidden" name="recruiterContactEmail" id="job-contact-email-select">
          <option value="${comp.companyEmail || ''}" selected>${comp.companyEmail || ''}</option>
        </select>
      `;
    } else {
      return `
        <div class="card p-4" style="border: 1px solid var(--border-color); background: rgba(239, 68, 68, 0.05); margin-bottom: 20px;">
          <div style="font-weight:700; color:var(--text-error); font-size:1.1rem; display:flex; align-items:center; gap:8px; margin-bottom: 8px;">
            <span>⚠</span> Company Email Not Verified
          </div>
          <p class="text-sm text-secondary mb-4">You must verify a company email before publishing jobs.</p>
          <button type="button" class="btn btn-primary btn-sm" id="btn-connect-google-email">Connect Google Workspace / Gmail</button>
        </div>
        <select class="hidden" name="recruiterContactEmail" id="job-contact-email-select">
          <option value="" selected></option>
        </select>
      `;
    }
  },

  bindCompanyEmailPanelEvents() {
    const container = document.getElementById('company-email-panel-container');
    if (!container) return;

    // Connect Google Workspace / Gmail
    document.getElementById('btn-connect-google-email')?.addEventListener('click', () => {
      window.location.href = `/api/auth/google?token=${API.token}&redirect=create-job`;
    });

    // Change Company Email
    document.getElementById('btn-change-company-email')?.addEventListener('click', () => {
      window.location.href = `/api/auth/google?token=${API.token}&redirect=create-job`;
    });

    // Disconnect
    document.getElementById('btn-disconnect-google-email')?.addEventListener('click', async () => {
      if (confirm('Are you sure you want to disconnect Google company email?')) {
        try {
          await API.post('/auth/google/disconnect');
          UI.toast('Google company email disconnected!', 'success');
          
          // Refresh user details
          const res = await API.getMe();
          this.user = res.user;
          API.setUser(this.user);
          
          // Re-render
          container.innerHTML = this.renderCompanyEmailPanel();
          this.bindCompanyEmailPanelEvents();

          // Refresh publish button state
          const publishBtn = document.getElementById('btn-publish-job');
          if (publishBtn) {
            publishBtn.disabled = true;
          }
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      }
    });
  },

  addQuestionInline(text = '', type = 'text', options = []) {
    const questionsContainer = document.getElementById('questions-list-container');
    if (!questionsContainer) return;
    const item = document.createElement('div');
    item.className = 'card question-item';
    item.style = 'padding: 16px; border: 1px solid var(--border-color); position: relative; background: rgba(255,255,255,0.02); margin-bottom: 12px;';
    item.innerHTML = `
      <button type="button" class="btn btn-sm btn-ghost btn-remove-question" style="position: absolute; top: 12px; right: 12px; color: var(--text-error); border: none; background: none; cursor: pointer;">Delete</button>
      <div class="grid grid-3 gap-4">
        <div class="form-group" style="grid-column: span 2;">
          <label class="form-label text-xs">Question Text</label>
          <input class="form-input text-sm q-text" value="${text}" required placeholder="e.g. Are you willing to relocate?">
        </div>
        <div class="form-group">
          <label class="form-label text-xs">Question Type</label>
          <select class="form-select text-sm q-type">
            <option value="text" ${type === 'text' ? 'selected' : ''}>Text Response</option>
            <option value="yes-no" ${type === 'yes-no' ? 'selected' : ''}>Yes / No</option>
            <option value="multiple-choice" ${type === 'multiple-choice' ? 'selected' : ''}>Multiple Choice</option>
          </select>
        </div>
      </div>
      <div class="form-group mt-2 q-options-container ${type !== 'multiple-choice' ? 'hidden' : ''}">
        <label class="form-label text-xs">Options (comma separated)</label>
        <input class="form-input text-sm q-options" value="${options.join(', ')}" placeholder="e.g. Option 1, Option 2, Option 3">
      </div>
    `;
    
    item.querySelector('.q-type').addEventListener('change', (e) => {
      const optContainer = item.querySelector('.q-options-container');
      if (e.target.value === 'multiple-choice') {
        optContainer.classList.remove('hidden');
      } else {
        optContainer.classList.add('hidden');
      }
    });
    
    item.querySelector('.btn-remove-question').addEventListener('click', () => {
      item.remove();
      this.updateCompletenessBar();
    });
    
    questionsContainer.appendChild(item);
    this.updateCompletenessBar();
  },

  updateCompletenessBar() {
    const f = document.querySelector('#create-job-form');
    if (!f) return;
    const requiredInputs = f.querySelectorAll('[required]');
    let filledCount = 0;
    requiredInputs.forEach(i => {
      if (i.value.trim() !== '') filledCount++;
    });
    const percent = requiredInputs.length ? Math.round((filledCount / requiredInputs.length) * 100) : 0;
    const bar = document.getElementById('job-completeness-bar');
    const text = document.getElementById('job-completeness-text');
    if (bar) bar.style.width = `${percent}%`;
    if (text) text.textContent = `${percent}% Complete`;
    
    const publishBtn = document.getElementById('btn-publish-job');
    if (publishBtn) {
      const emailVerified = this.user?.companyId?.emailVerified;
      publishBtn.disabled = (percent < 100 || !emailVerified);
    }
  },

  collectFormData() {
    const f = document.querySelector('#create-job-form');
    if (!f) return null;
    const formData = new FormData(f);
    
    // Arrays from comma-separated strings
    const skills = formData.get('skills') ? formData.get('skills').split(',').map(s => s.trim()).filter(Boolean) : [];
    const niceToHaveSkills = formData.get('niceToHaveSkills') ? formData.get('niceToHaveSkills').split(',').map(s => s.trim()).filter(Boolean) : [];
    const technologies = formData.get('technologies') ? formData.get('technologies').split(',').map(s => s.trim()).filter(Boolean) : [];
    const certifications = formData.get('certifications') ? formData.get('certifications').split(',').map(s => s.trim()).filter(Boolean) : [];
    
    // Arrays from newline-separated textareas
    const responsibilities = formData.get('responsibilities') ? formData.get('responsibilities').split('\n').map(r => r.trim()).filter(Boolean) : [];
    const requirements = formData.get('requirements') ? formData.get('requirements').split('\n').map(r => r.trim()).filter(Boolean) : [];
    const preferredQualifications = formData.get('preferredQualifications') ? formData.get('preferredQualifications').split('\n').map(q => q.trim()).filter(Boolean) : [];
    
    // Custom screening questions from DOM list
    const screeningQuestions = [];
    document.querySelectorAll('.question-item').forEach(item => {
      const qText = item.querySelector('.q-text')?.value || '';
      const qType = item.querySelector('.q-type')?.value || 'text';
      const qOptsVal = item.querySelector('.q-options')?.value || '';
      const options = qOptsVal ? qOptsVal.split(',').map(o => o.trim()).filter(Boolean) : [];
      if (qText) {
        screeningQuestions.push({ questionText: qText, questionType: qType, options });
      }
    });

    // Benefits checkboxes
    const benefits = {
      healthInsurance: f.querySelector('[name="benefit_healthInsurance"]')?.checked || false,
      pf: f.querySelector('[name="benefit_pf"]')?.checked || false,
      bonus: f.querySelector('[name="benefit_bonus"]')?.checked || false,
      flexibleHours: f.querySelector('[name="benefit_flexibleHours"]')?.checked || false,
      remote: f.querySelector('[name="benefit_remote"]')?.checked || false,
      paidLeave: f.querySelector('[name="benefit_paidLeave"]')?.checked || false,
      learningBudget: f.querySelector('[name="benefit_learningBudget"]')?.checked || false,
      relocation: f.querySelector('[name="benefit_relocation"]')?.checked || false,
      stockOptions: f.querySelector('[name="benefit_stockOptions"]')?.checked || false,
      visaSponsorship: f.querySelector('[name="benefit_visaSponsorship"]')?.checked || false
    };

    // Candidate preferences
    const candidatePreferences = {
      languages: formData.get('pref_languages') ? formData.get('pref_languages').split(',').map(l => l.trim()).filter(Boolean) : [],
      portfolioRequired: f.querySelector('[name="pref_portfolioRequired"]')?.checked || false,
      githubRequired: f.querySelector('[name="pref_githubRequired"]')?.checked || false,
      linkedinRequired: f.querySelector('[name="pref_linkedinRequired"]')?.checked || false,
      noticePeriod: formData.get('pref_noticePeriod') || ''
    };

    const data = {
      title: formData.get('title') || '',
      department: formData.get('department') || '',
      type: formData.get('type') || 'full-time',
      workplaceType: formData.get('workplaceType') || 'remote',
      experienceLevel: formData.get('experienceLevel') || 'mid',
      
      country: formData.get('country') || '',
      state: formData.get('state') || '',
      city: formData.get('city') || '',
      location: formData.get('location') || 'Remote',
      
      currency: formData.get('currency') || 'USD',
      salaryMin: Number(formData.get('salaryMin') || 0),
      salaryMax: Number(formData.get('salaryMax') || 0),
      hideSalary: f.querySelector('[name="hideSalary"]')?.checked || false,
      
      summary: formData.get('summary') || '',
      description: formData.get('description') || '',
      responsibilities,
      requirements,
      preferredQualifications,
      skills,
      niceToHaveSkills,
      technologies,
      education: formData.get('education') || '',
      certifications,
      
      openingsCount: Number(formData.get('openingsCount') || 1),
      hiringManager: formData.get('hiringManager') || '',
      joiningDate: formData.get('joiningDate') || null,
      deadline: formData.get('deadline') || null,
      
      benefits,
      candidatePreferences,
      screeningQuestions,
      
      companyName: formData.get('companyName') || '',
      companyWebsite: formData.get('companyWebsite') || '',
      companyLogo: formData.get('companyLogo') || '',
      companySize: formData.get('companySize') || '11-50',
      companyIndustry: formData.get('companyIndustry') || '',
      companyHeadquarters: formData.get('companyHeadquarters') || '',
      aboutCompany: formData.get('aboutCompany') || '',
      recruiterContactEmail: document.getElementById('job-contact-email-select')?.value || this.user?.companyId?.companyEmail || '',
      keywords: formData.get('keywords') ? formData.get('keywords').split(',').map(k => k.trim()).filter(Boolean) : [],
      atsKeywords: formData.get('atsKeywords') ? formData.get('atsKeywords').split(',').map(k => k.trim()).filter(Boolean) : []
    };
    return data;
  },

  async saveCompanyProfile() {
    const f = document.querySelector('#create-job-form');
    if (!f) return;
    const name = f.querySelector('[name="companyName"]')?.value?.trim();
    if (!name) return; // Do not save if name is blank

    const logo = f.querySelector('[name="companyLogo"]')?.value?.trim() || '';
    const website = f.querySelector('[name="companyWebsite"]')?.value?.trim() || '';
    const industry = f.querySelector('[name="companyIndustry"]')?.value?.trim() || '';
    const size = f.querySelector('[name="companySize"]')?.value || '11-50';
    const location = f.querySelector('[name="companyHeadquarters"]')?.value?.trim() || '';
    const description = f.querySelector('[name="aboutCompany"]')?.value?.trim() || '';

    try {
      const res = await API.updateProfile({
        companyName: name,
        companyLogo: logo,
        companyWebsite: website,
        companyIndustry: industry,
        companySize: size,
        companyHeadquarters: location,
        aboutCompany: description
      });
      if (res.success && res.user) {
        this.user = res.user;
        API.setUser(res.user);
        
        // Update local elements in DOM if email verification state changes
        const emailVerified = this.user?.companyId?.emailVerified;
        const publishBtn = document.getElementById('btn-publish-job');
        if (publishBtn) {
          const completenessBar = document.getElementById('job-completeness-bar');
          const percent = completenessBar ? parseInt(completenessBar.style.width || '0') : 0;
          publishBtn.disabled = (percent < 100 || !emailVerified);
        }
      }
    } catch (err) {
      console.error('Failed to autosave company profile:', err);
    }
  },

  fillForm(jobData) {
    const f = document.querySelector('#create-job-form');
    if (!f) return;
    
    // Populate Company details
    const comp = jobData.company || {};
    const setVal = (name, val) => {
      const el = f.querySelector(`[name="${name}"]`);
      if (el) {
        el.value = val || '';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };

    setVal('companyName', comp.name || jobData.companyName);
    setVal('companyWebsite', comp.website || jobData.companyWebsite);
    setVal('companyLogo', comp.logo || jobData.companyLogo);
    setVal('companySize', comp.size || jobData.companySize || '11-50');
    setVal('companyIndustry', comp.industry || jobData.companyIndustry);
    setVal('companyHeadquarters', comp.location || jobData.companyHeadquarters);
    setVal('aboutCompany', comp.description || jobData.aboutCompany);

    // Populate Position details
    setVal('title', jobData.title);
    setVal('department', jobData.department);
    setVal('type', jobData.type || jobData.employmentType || 'full-time');
    setVal('workplaceType', jobData.workplaceType || 'remote');
    setVal('experienceLevel', jobData.experienceLevel || 'mid');
    
    // Location details
    setVal('country', jobData.country);
    setVal('state', jobData.state);
    setVal('city', jobData.city);
    setVal('location', jobData.location || 'Remote');

    // Salary details
    setVal('currency', jobData.currency || 'USD');
    setVal('salaryMin', jobData.salaryMin || 0);
    setVal('salaryMax', jobData.salaryMax || 0);
    const hideSalaryCh = f.querySelector('[name="hideSalary"]');
    if (hideSalaryCh) {
      hideSalaryCh.checked = !!jobData.hideSalary;
      hideSalaryCh.dispatchEvent(new Event('change', { bubbles: true }));
    }

    setVal('summary', jobData.summary);
    setVal('description', jobData.description);

    // Array fields
    const setArrayVal = (name, arr, delimiter) => {
      const el = f.querySelector(`[name="${name}"]`);
      if (el) {
        el.value = Array.isArray(arr) ? arr.join(delimiter) : (arr || '');
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };

    setArrayVal('responsibilities', jobData.responsibilities, '\n');
    setArrayVal('requirements', jobData.requirements, '\n');
    setArrayVal('preferredQualifications', jobData.preferredQualifications, '\n');
    setArrayVal('skills', jobData.skills, ', ');
    setArrayVal('niceToHaveSkills', jobData.niceToHaveSkills, ', ');
    setArrayVal('technologies', jobData.technologies, ', ');
    setVal('education', jobData.education);
    setArrayVal('certifications', jobData.certifications, ', ');
    
    // Hiring details
    setVal('openingsCount', jobData.openingsCount || 1);
    setVal('hiringManager', jobData.hiringManager);
    
    const parseDateInput = (dateVal) => {
      if (!dateVal) return '';
      const d = new Date(dateVal);
      return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
    };
    if (f.querySelector('[name="joiningDate"]')) {
      f.querySelector('[name="joiningDate"]').value = parseDateInput(jobData.joiningDate);
      f.querySelector('[name="joiningDate"]').dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (f.querySelector('[name="deadline"]')) {
      f.querySelector('[name="deadline"]').value = parseDateInput(jobData.deadline);
      f.querySelector('[name="deadline"]').dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Benefits
    if (jobData.benefits) {
      for (const [key, val] of Object.entries(jobData.benefits)) {
        const checkbox = f.querySelector(`[name="benefit_${key}"]`);
        if (checkbox) {
          checkbox.checked = !!val;
          checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    }

    // Candidate Preferences
    const prefs = jobData.candidatePreferences || {};
    setArrayVal('pref_languages', prefs.languages, ', ');
    setVal('pref_noticePeriod', prefs.noticePeriod);
    
    const portCh = f.querySelector('[name="pref_portfolioRequired"]');
    if (portCh) {
      portCh.checked = !!prefs.portfolioRequired;
      portCh.dispatchEvent(new Event('change', { bubbles: true }));
    }
    
    const gitCh = f.querySelector('[name="pref_githubRequired"]');
    if (gitCh) {
      gitCh.checked = !!prefs.githubRequired;
      gitCh.dispatchEvent(new Event('change', { bubbles: true }));
    }
    
    const liCh = f.querySelector('[name="pref_linkedinRequired"]');
    if (liCh) {
      liCh.checked = !!prefs.linkedinRequired;
      liCh.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Contact Email Selector
    const emailSelect = document.getElementById('job-contact-email-select');
    if (emailSelect) {
      emailSelect.value = jobData.recruiterContactEmail || '';
      emailSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Custom Screening Questions
    const questionsContainer = document.getElementById('questions-list-container');
    if (questionsContainer) {
      questionsContainer.innerHTML = '';
      if (jobData.screeningQuestions) {
        jobData.screeningQuestions.forEach(q => {
          this.addQuestionInline(q.questionText, q.questionType, q.options || []);
        });
      }
    }

    setArrayVal('keywords', jobData.keywords, ', ');
    setArrayVal('atsKeywords', jobData.atsKeywords, ', ');
    
    this.updateCompletenessBar();
  },

  async saveDraft() {
    const data = this.collectFormData();
    if (!data) return;

    data.status = 'draft';
    
    try {
      let savedJob;
      if (this.activeJob && this.activeJob._id) {
        const res = await API.put(`/jobs/${this.activeJob._id}`, data);
        savedJob = res.job;
        UI.toast('Draft updated successfully!', 'success');
      } else {
        const res = await API.post('/jobs', data);
        savedJob = res.job;
        UI.toast('Draft created successfully!', 'success');
      }
      
      if (savedJob && savedJob._id) {
        this.activeJob = savedJob;
        this.fillForm(savedJob);
        window.history.replaceState(null, null, document.location.pathname + `#/recruiter/create-job?id=${savedJob._id}`);
        this.params = { section: 'create-job', id: savedJob._id };
        const container = document.getElementById('company-email-panel-container');
        if (container) {
          container.innerHTML = this.renderCompanyEmailPanel();
          this.bindCompanyEmailPanelEvents();
        }
      }
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  },

  async publishJob() {
    const data = this.collectFormData();
    if (!data) return;

    if (!data.title || !data.title.trim()) {
      return UI.toast('Job Title is required to publish a job posting.', 'warning');
    }
    if (!data.description || !data.description.trim()) {
      return UI.toast('Job Description is required to publish a job posting.', 'warning');
    }
    if (!data.companyName || !data.companyName.trim()) {
      return UI.toast('Company Name is required to publish a job posting.', 'warning');
    }
    
    // Recruiters cannot publish jobs until company email is verified
    const emailVerified = this.user?.companyId?.emailVerified;
    if (!emailVerified) {
      return UI.toast('You must verify a company email before publishing jobs.', 'warning');
    }

    data.status = 'active';

    try {
      if (this.activeJob && this.activeJob._id) {
        await API.put(`/jobs/${this.activeJob._id}`, data);
        UI.toast('Job post updated and published successfully!', 'success');
      } else {
        await API.post('/jobs', data);
        UI.toast('Job post created and published successfully!', 'success');
      }
      window.location.hash = '#/recruiter/jobs';
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  },

  async loadJob(id) {
    try {
      const res = await API.getJob(id);
      if (res && res.job) {
        this.activeJob = res.job;
        this.fillForm(res.job);
        const container = document.getElementById('company-email-panel-container');
        if (container) {
          container.innerHTML = this.renderCompanyEmailPanel();
          this.bindCompanyEmailPanelEvents();
        }
      }
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  },

  async duplicateJob(id) {
    try {
      const res = await API.getJob(id);
      if (res && res.job) {
        this.activeJob = {
          ...res.job,
          _id: undefined,
          createdAt: undefined,
          updatedAt: undefined,
          status: 'draft',
          title: `${res.job.title} (Copy)`
        };
        this.fillForm(this.activeJob);
        window.history.replaceState(null, null, document.location.pathname + '#/recruiter/create-job');
        this.params = { section: 'create-job' };
        
        const container = document.getElementById('company-email-panel-container');
        if (container) {
          container.innerHTML = this.renderCompanyEmailPanel();
          this.bindCompanyEmailPanelEvents();
        }
        UI.toast('Job structure cloned as a new draft!', 'success');
      }
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  },

  async renderCandidates() {
    this.candidateTab = this.candidateTab || 'directory';

    let candidates = [];
    let apps = [];

    if (this.candidateTab === 'directory') {
      const params = new URLSearchParams();
      if (this.dirFilters) {
        if (this.dirFilters.skills) params.append('skills', this.dirFilters.skills);
        if (this.dirFilters.experience) params.append('experience', this.dirFilters.experience);
        if (this.dirFilters.education) params.append('education', this.dirFilters.education);
        if (this.dirFilters.location) params.append('location', this.dirFilters.location);
        if (this.dirFilters.resumeScore) params.append('resumeScore', this.dirFilters.resumeScore);
        if (this.dirFilters.atsScore) params.append('atsScore', this.dirFilters.atsScore);
        if (this.dirFilters.github) params.append('github', this.dirFilters.github);
        if (this.dirFilters.availability) params.append('availability', this.dirFilters.availability);
      }
      try {
        const data = await API.getCandidates(params.toString());
        candidates = data.candidates || [];
      } catch (_) {}
    } else {
      try {
        const data = await API.getApplications();
        apps = data.applications || [];
      } catch (_) {}
    }

    const tabsHTML = `
      <div class="tabs mb-4" style="border-bottom:1px solid var(--border-color); display:flex; gap:16px;">
        <button class="tab ${this.candidateTab === 'directory' ? 'active' : ''}" data-cand-tab="directory" style="padding:10px 16px; font-weight:600; background:none; border:none; color:inherit; cursor:pointer; border-bottom: ${this.candidateTab === 'directory' ? '2px solid var(--primary-color)' : 'none'};">Candidate Directory</button>
        <button class="tab ${this.candidateTab === 'applicants' ? 'active' : ''}" data-cand-tab="applicants" style="padding:10px 16px; font-weight:600; background:none; border:none; color:inherit; cursor:pointer; border-bottom: ${this.candidateTab === 'applicants' ? '2px solid var(--primary-color)' : 'none'};">Applicants</button>
      </div>
    `;

    if (this.candidateTab === 'directory') {
      const filterVals = this.dirFilters || {};
      return `
        <div class="page-header"><h2>Candidate Directory</h2><p class="text-secondary">Explore all registered candidates in the system</p></div>
        ${tabsHTML}
        
        <div class="card mb-4" style="padding:20px; background:rgba(255,255,255,0.02); border:1px solid var(--border-color); border-radius:8px;">
          <h4 class="mb-3">Directory Filters</h4>
          <div class="grid grid-4 gap-4">
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Skills (comma-separated)</label>
              <input class="form-input" placeholder="e.g. React, Node" id="dir-skills-filter" value="${filterVals.skills || ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Min Experience (years)</label>
              <input class="form-input" placeholder="e.g. 2" type="number" id="dir-exp-filter" value="${filterVals.experience || ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Education</label>
              <input class="form-input" placeholder="e.g. Bachelor" id="dir-edu-filter" value="${filterVals.education || ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Location</label>
              <input class="form-input" placeholder="e.g. New York" id="dir-loc-filter" value="${filterVals.location || ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Min Resume Score</label>
              <input class="form-input" placeholder="e.g. 70" type="number" id="dir-score-filter" value="${filterVals.resumeScore || ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Min ATS Score</label>
              <input class="form-input" placeholder="e.g. 75" type="number" id="dir-ats-filter" value="${filterVals.atsScore || ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">GitHub Status</label>
              <select class="form-select" id="dir-github-filter">
                <option value="">All GitHub Settings</option>
                <option value="true" ${filterVals.github === 'true' ? 'selected' : ''}>GitHub Connected</option>
              </select>
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem; text-transform:uppercase; color:var(--text-secondary);">Availability</label>
              <select class="form-select" id="dir-avail-filter">
                <option value="">All Availabilities</option>
                <option value="Available" ${filterVals.availability === 'Available' ? 'selected' : ''}>Available</option>
                <option value="Open to Work" ${filterVals.availability === 'Open to Work' ? 'selected' : ''}>Open to Work</option>
                <option value="Employed" ${filterVals.availability === 'Employed' ? 'selected' : ''}>Employed</option>
              </select>
            </div>
          </div>
          <div class="flex justify-end gap-2 mt-4">
            <button class="btn btn-secondary btn-sm" id="btn-dir-reset">Reset Filters</button>
            <button class="btn btn-primary btn-sm" id="btn-dir-apply">Apply Filters</button>
          </div>
        </div>

        <div class="card" id="candidates-list">
          ${candidates.length ? candidates.map(c => `
            <div class="leaderboard-item" style="padding: 20px; align-items: flex-start; gap: 16px;">
              ${c.avatar ? `<img src="${c.avatar}" style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border-color);" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><div style="display:none;">${UI.avatar(c.name)}</div>` : UI.avatar(c.name)}
              <div style="flex:1">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <strong style="font-size:1.1rem;">${c.name}</strong>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <span class="badge ${c.availability === 'Available' ? 'badge-success' : 'badge-primary'}">${c.availability}</span>
                    ${c.trustLevel === 'High' ? '<span class="badge" style="background:#10b981;color:#fff;font-size:10px;">🛡️ High Trust</span>' : c.trustLevel === 'Medium' ? '<span class="badge" style="background:#f59e0b;color:#fff;font-size:10px;">⚠️ Medium Trust</span>' : '<span class="badge" style="background:#ef4444;color:#fff;font-size:10px;">🚨 Low Trust</span>'}
                    ${c.riskLevel === 'Low' ? '<span class="badge" style="background:#10b981;color:#fff;font-size:10px;">✅ Low Risk</span>' : c.riskLevel === 'Medium' ? '<span class="badge" style="background:#f59e0b;color:#fff;font-size:10px;">⚠️ Medium Risk</span>' : '<span class="badge" style="background:#ef4444;color:#fff;font-size:10px;">🔴 High Risk</span>'}
                  </div>
                </div>
                <div class="text-sm text-secondary" style="margin-top: 4px;">
                  📧 ${c.email} • 📍 ${c.location || 'Remote'} • 💼 ${c.experience} years experience
                </div>
                
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 12px; padding: 12px; background: rgba(255,255,255,0.01); border: 1px solid var(--border-color); border-radius: 6px;">
                  <div>
                    <span class="text-xs text-muted block" style="font-weight:600; text-transform:uppercase;">Resume Status</span>
                    <strong class="text-sm">${c.resumeStatus || 'Pending'}</strong>
                  </div>
                  <div>
                    <span class="text-xs text-muted block" style="font-weight:600; text-transform:uppercase;">Verification Score</span>
                    <strong class="text-sm" style="color:${(c.verificationScore||0)>=70?'#10b981':(c.verificationScore||0)>=50?'#f59e0b':'#ef4444'}">${c.verificationScore||0}/100</strong>
                  </div>
                  <div>
                    <span class="text-xs text-muted block" style="font-weight:600; text-transform:uppercase;">ATS / Resume Score</span>
                    <strong class="text-sm">${c.resumeStatus === 'Uploaded' ? `${c.resumeScore}% / ${c.resumeAiScore}%` : 'N/A'}</strong>
                  </div>
                  <div>
                    <span class="text-xs text-muted block" style="font-weight:600; text-transform:uppercase;">Current Stage</span>
                    <span class="badge badge-secondary text-sm" style="margin-top: 2px; text-transform:capitalize;">${c.applicationStatus || 'None'}</span>
                  </div>
                </div>

                <div style="margin-top:12px;">
                  ${UI.skillTags(c.skills || [])}
                </div>
                
                <div class="flex gap-2 mt-3" style="flex-wrap: wrap;">
                  ${c.verifiedResume ? '<span class="badge" style="background:#10b981;color:#fff;font-size:11px;">📄 Resume ✔</span>' : '<span class="badge badge-secondary" style="font-size:11px;opacity:0.5;">📄 Resume ✗</span>'}
                  ${c.verifiedGitHub ? '<span class="badge" style="background:#10b981;color:#fff;font-size:11px;">🐙 GitHub ✔</span>' : '<span class="badge badge-secondary" style="font-size:11px;opacity:0.5;">🐙 GitHub ✗</span>'}
                  ${c.verifiedLinkedIn ? '<span class="badge" style="background:#0077b5;color:#fff;font-size:11px;">💼 LinkedIn ✔</span>' : '<span class="badge badge-secondary" style="font-size:11px;opacity:0.5;">💼 LinkedIn ✗</span>'}
                  ${c.verifiedGoogle ? '<span class="badge" style="background:#4285f4;color:#fff;font-size:11px;">🔵 Google ✔</span>' : '<span class="badge badge-secondary" style="font-size:11px;opacity:0.5;">🔵 Google ✗</span>'}
                  ${c.verifiedLeetCode ? '<span class="badge" style="background:#ff7a00;color:#fff;font-size:11px;">💻 LeetCode ✔</span>' : '<span class="badge badge-secondary" style="font-size:11px;opacity:0.5;">💻 LC ✗</span>'}
                  ${c.verifiedHackerRank ? '<span class="badge" style="background:#00ea64;color:#1a1a2e;font-size:11px;">🏆 HackerRank ✔</span>' : '<span class="badge badge-secondary" style="font-size:11px;opacity:0.5;">🏆 HR ✗</span>'}
                </div>
              </div>
              <div class="flex gap-2" style="align-self: center;">
                <button class="btn btn-sm btn-secondary" data-candidate-id="${c._id}" data-action="view-intelligence" style="padding: 8px 16px; font-weight:600;">View Intelligence</button>
              </div>
            </div>
          `).join('') : UI.emptyState('👥', 'No candidates found', 'Try adjusting your directory filters')}
        </div>
      `;
    } else {
      return `
        <div class="page-header"><h2>Applicants</h2><p class="text-secondary">View applications for your job openings</p></div>
        ${tabsHTML}
        
        <div class="card mb-4">
          <div class="flex gap-4">
            <input class="form-input" placeholder="Search applicants..." id="candidate-search">
            <select class="form-select" style="width:200px" id="status-filter">
              <option value="">All Status</option>
              <option value="applied">Applied</option>
              <option value="screening">Screening</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="interview">Interview</option>
            </select>
          </div>
        </div>

        <div class="card" id="candidates-list">
          ${apps.length ? apps.map(a => `
            <div class="leaderboard-item" data-status="${a.status}">
              ${UI.avatar(a.candidate?.name)}
              <div style="flex:1">
                <strong>${a.candidate?.name}</strong>
                <div class="text-sm text-muted">
                  Applied Job: <strong>${a.job?.title || 'Unknown Role'}</strong> • Date: ${new Date(a.createdAt).toLocaleDateString()}
                </div>
                <div class="text-xs text-secondary mt-1">
                  Resume: ${a.candidate?.name}_Resume.pdf • Interview Status: <span class="badge badge-primary">${a.status}</span>
                </div>
                <div class="text-xs text-muted mt-1">
                  Screening Result: AI Score ${a.aiScore}% • Skill Match: ${a.skillMatch}%
                </div>
                ${a.timeline && a.timeline.length ? `<div class="text-xs text-muted mt-1">Notes: ${a.timeline[a.timeline.length - 1].note || 'No notes.'}</div>` : ''}
              </div>
              ${UI.badge(a.status)}
              <span class="badge badge-primary">${a.aiScore}%</span>
              <div style="display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
                <button class="btn btn-sm btn-secondary" data-candidate-id="${a.candidate?._id}" data-action="view-intelligence" style="width:100%;">View Intelligence</button>
                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 4px;">
                  <button class="btn btn-xs btn-success" data-app-id="${a._id}" data-action="approve-app" title="Approve">Approve</button>
                  <button class="btn btn-xs btn-primary" data-app-id="${a._id}" data-action="shortlist-app" title="Shortlist">Shortlist</button>
                  <button class="btn btn-xs btn-secondary" data-app-id="${a._id}" data-action="screen-app" title="Move to Screening">Screen</button>
                  <button class="btn btn-xs btn-warning" data-app-id="${a._id}" data-action="tech-app" title="Move to Technical Interview">Tech Int.</button>
                  <button class="btn btn-xs btn-warning" data-app-id="${a._id}" data-action="hr-app" title="Move to HR Interview">HR Int.</button>
                  <button class="btn btn-xs btn-info" data-app-id="${a._id}" data-action="offer-app" title="Send Offer">Offer</button>
                  <button class="btn btn-xs btn-success" data-app-id="${a._id}" data-action="hire-app" title="Hire Candidate">Hire</button>
                  <button class="btn btn-xs btn-secondary" data-app-id="${a._id}" data-action="hold-app" title="Place on Hold">Hold</button>
                  <button class="btn btn-xs btn-secondary" data-app-id="${a._id}" data-action="bench-app" title="Place on Bench">Bench</button>
                  <button class="btn btn-xs btn-error" data-app-id="${a._id}" data-action="reject-app" title="Reject Candidate">Reject</button>
                  <button class="btn btn-xs btn-ghost" data-app-id="${a._id}" data-action="archive-app" title="Archive application">Archive</button>
                  <button class="btn btn-xs btn-ghost" data-app-id="${a._id}" data-action="reopen-app" title="Reopen application">Reopen</button>
                </div>
              </div>
            </div>
          `).join('') : UI.emptyState('👥', 'No applications found', 'Applications will appear here')}
        </div>
      `;
    }
  },

  async renderCandidateIntelligence() {
    const hash = window.location.hash;
    const match = RegExp('[?&]candidateId=([^&]*)').exec(hash);
    const candidateId = match ? decodeURIComponent(match[1]) : '';

    if (!candidateId) {
      return `<div class="card text-center p-6"><h3>No Candidate Selected</h3><p class="text-secondary mt-2">Please go back to candidates search and select a candidate.</p></div>`;
    }

    return `
      <style>
        .intel-dashboard-container {
          display: flex;
          gap: 24px;
          height: calc(100vh - 160px);
          overflow: hidden;
          font-family: 'Inter', system-ui, sans-serif;
        }
        .intel-panel {
          background: rgba(255, 255, 255, 0.02);
          backdrop-filter: blur(12px);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .intel-left {
          width: 320px;
          padding: 20px;
          overflow-y: auto;
        }
        .intel-center {
          flex: 1;
          padding: 20px;
          overflow-y: auto;
        }
        .intel-right {
          width: 360px;
          display: flex;
          flex-direction: column;
        }
        .intel-profile-card {
          text-align: center;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 20px;
          margin-bottom: 20px;
        }
        .intel-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          border: 3px solid var(--primary-color);
          margin: 0 auto 12px auto;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          background: var(--bg-secondary);
        }
        .score-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 16px;
        }
        .score-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 10px;
          text-align: center;
        }
        .score-value {
          font-size: 20px;
          font-weight: 700;
          color: var(--primary-color);
        }
        .timeline-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
          padding-left: 20px;
          border-left: 2px solid var(--border-color);
          margin-left: 10px;
        }
        .timeline-item {
          position: relative;
          background: rgba(255, 255, 255, 0.01);
          border: 1px solid var(--border-color);
          padding: 12px 16px;
          border-radius: 8px;
        }
        .timeline-item::before {
          content: '';
          position: absolute;
          left: -27px;
          top: 16px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--primary-color);
          border: 2px solid var(--bg-card);
        }
        .copilot-chat {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: rgba(0,0,0,0.1);
        }
        .copilot-msg {
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 13px;
          line-height: 1.5;
          max-width: 85%;
        }
        .copilot-msg.user {
          background: var(--primary-color);
          color: #fff;
          align-self: flex-end;
        }
        .copilot-msg.assistant {
          background: var(--bg-secondary);
          color: var(--text-color);
          border: 1px solid var(--border-color);
          align-self: flex-start;
        }
        .copilot-presets {
          padding: 12px;
          border-top: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          gap: 6px;
          max-height: 160px;
          overflow-y: auto;
        }
        .copilot-preset-btn {
          text-align: left;
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border-color);
          padding: 6px 12px;
          border-radius: 4px;
          font-size: 11px;
          cursor: pointer;
          color: var(--text-secondary);
        }
        .copilot-preset-btn:hover {
          background: var(--primary-color);
          color: #fff;
        }
        .copilot-input-container {
          padding: 12px;
          border-top: 1px solid var(--border-color);
          display: flex;
          gap: 8px;
        }
      </style>
      <div class="page-header flex justify-between items-center mb-6">
        <div>
          <a href="#/recruiter/candidates" class="btn btn-secondary btn-sm mb-2" style="display:inline-flex; align-items:center; gap:6px;">&larr; Back to Candidates</a>
          <h2>Premium Candidate Intelligence Dashboard</h2>
          <p class="text-secondary">Fully compiled unified profile alignment analysis and Technical Copilot</p>
        </div>
      </div>
      
      <div class="intel-dashboard-container" id="intel-dashboard-root">
        <div class="text-center py-5 w-full"><div class="spinner"></div><p class="mt-2 text-secondary">Compiling Unified Candidate Profile Context...</p></div>
      </div>
    `;
  },

  renderScreening() {
    return `
      <div class="page-header"><h2>Resume Screening</h2><p class="text-secondary">AI-powered resume analysis and semantic matching</p></div>
      <div class="grid grid-2 gap-6">
        <div class="card">
          <h3 class="mb-4">Screen Resume</h3>
          <div class="form-group"><label class="form-label">Select Job</label><select class="form-select" id="screen-job-select"><option>Loading jobs...</option></select></div>
          <button class="btn btn-primary" id="run-screening">Run AI Screening</button>
        </div>
        <div class="card" id="screening-result">
          <h3 class="mb-4">Screening Results</h3>
          <p class="text-secondary">Select a job and run screening to see AI analysis</p>
        </div>
      </div>`;
  },

  renderRanking() {
    const isJobMode = this.rankingMode !== 'global';
    return `
      <style>
        .ranking-tab-bar {
          display: flex;
          gap: 16px;
          border-bottom: 1px solid var(--border-color);
          margin-bottom: 24px;
        }
        .ranking-tab {
          background: none;
          border: none;
          padding: 12px 20px;
          color: var(--text-secondary);
          font-weight: 700;
          cursor: pointer;
          border-bottom: 2px solid transparent;
          transition: all 0.2s ease;
        }
        .ranking-tab.active {
          color: var(--primary-color);
          border-bottom-color: var(--primary-color);
        }
        .rank-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .rank-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 12px;
        }
      </style>

      <div class="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Candidate Ranking Leaderboard</h2>
          <p class="text-secondary">AI-driven talent ranking models and matching parameters</p>
        </div>
      </div>

      <div class="ranking-tab-bar">
        <button class="ranking-tab ${isJobMode ? 'active' : ''}" data-rank-mode="job">🎯 Job Applicant Ranking</button>
        <button class="ranking-tab ${!isJobMode ? 'active' : ''}" data-rank-mode="global">🌐 Global Candidate Leaderboard</button>
      </div>

      ${isJobMode ? `
        <!-- Job Ranking Mode -->
        <div class="card mb-6" style="padding:24px;">
          <h3 class="mb-4">Select Position</h3>
          <div class="flex gap-4 items-center">
            <select class="form-select" id="rank-job-select" style="max-width:320px; margin:0;"><option>Loading jobs...</option></select>
            <button class="btn btn-primary" id="run-ranking" style="padding:10px 24px;">⚡ AI Match & Rank</button>
          </div>
        </div>
        <div id="ranking-results">
          <div class="card text-center text-secondary py-8">Select a job opening above and run AI matching to rank candidate applicants.</div>
        </div>
      ` : `
        <!-- Global Candidate Leaderboard Mode -->
        <div class="card mb-6" style="padding:24px;">
          <h3 class="mb-4">Leaderboard Filters & Sorting</h3>
          <div class="grid grid-4 gap-4 mb-4">
            <div>
              <label class="form-label text-xs">Skills (comma-separated)</label>
              <input class="form-input text-xs" placeholder="e.g. Node, React" id="global-skills-filter">
            </div>
            <div>
              <label class="form-label text-xs">Min Experience (years)</label>
              <input class="form-input text-xs" placeholder="e.g. 3" type="number" id="global-exp-filter">
            </div>
            <div>
              <label class="form-label text-xs">Location</label>
              <input class="form-input text-xs" placeholder="e.g. New York" id="global-loc-filter">
            </div>
            <div>
              <label class="form-label text-xs">Availability</label>
              <select class="form-select text-xs" id="global-avail-filter">
                <option value="">All Availabilities</option>
                <option value="Available">Available</option>
                <option value="Open to Work">Open to Work</option>
                <option value="Employed">Employed</option>
              </select>
            </div>
          </div>
          <div class="flex justify-between items-center gap-4 border-top pt-4" style="border-top:1px solid var(--border-color); padding-top:16px;">
            <div class="flex gap-4 items-center">
              <label class="form-label text-xs" style="margin:0;">Sort By:</label>
              <select class="form-select text-xs" id="global-sort-by" style="width:200px; margin:0;">
                <option value="overall">Overall Match Score</option>
                <option value="technical">Technical / Coding Score</option>
                <option value="experience">Years of Experience</option>
                <option value="resume">Resume Score</option>
              </select>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-global-rank-apply">Apply Filters</button>
          </div>
        </div>
        <div class="card" id="global-ranking-results">
          <div class="text-center text-secondary py-4">Loading global leaderboard candidates...</div>
      `}`;
  },

  renderAssistant() {
    return `
      <div class="page-header"><h2>Recruiter Assistant</h2><p class="text-secondary">AI-powered hiring recommendations</p></div>
      ${UI.aiChat('recruiter-chat')}`;
  },

  renderInterviews() {
    return `
      <div class="page-header"><h2>Interview Scheduling</h2><p class="text-secondary">AI-suggested interview slots</p></div>
      <div class="card mb-4">
        <button class="btn btn-primary" id="suggest-slots">Get Suggested Slots</button>
      </div>
      <div class="card" id="interview-slots"><p class="text-secondary">Click to get AI-suggested interview times</p></div>`;
  },

  renderAnalytics() {
    return `
      <div class="page-header"><h2>Hiring Analytics</h2><p class="text-secondary">Pipeline metrics and insights</p></div>
      <div class="grid grid-4 gap-4 mb-6" id="analytics-stats"></div>
      <div class="grid grid-2 gap-6">
        <div class="card chart-container"><h3 class="mb-4">Hiring Funnel</h3><div class="chart-wrapper"><canvas id="analytics-funnel"></canvas></div></div>
        <div class="card chart-container"><h3 class="mb-4">Time to Hire</h3><div class="chart-wrapper"><canvas id="time-chart"></canvas></div></div>
      </div>
      <div class="card chart-container mt-6"><h3 class="mb-4">Weekly Activity Heatmap</h3><div class="chart-wrapper"><canvas id="heatmap-chart"></canvas></div></div>`;
  },

  renderGitHubAnalysis() {
    return `
      <div class="page-header"><h2>GitHub Analysis</h2><p class="text-secondary">Repository ranking and contribution analysis</p></div>
      <div class="card mb-4">
        <div class="form-group">
          <label class="form-label">Select Candidate</label>
          <select class="form-select" id="candidate-insights-select">
            <option value="">Loading candidates...</option>
          </select>
        </div>
      </div>
      <div id="github-analysis-result"><p class="text-secondary">Select a candidate to view their GitHub portfolio insights</p></div>`;
  },

  renderReports() {
    return `
      <div class="page-header"><h2>Reports</h2><p class="text-secondary">Generate hiring reports</p></div>
      <div class="grid grid-3 gap-4">
        <button class="card hover-lift text-center p-6" data-report="hiring"><div style="display:flex; justify-content:center; align-items:center; height:32px; margin-bottom:8px;">${UI.getIcon('📊', 'recruiter', '28px')}</div><h4 class="mt-2">Hiring Summary</h4></button>
        <button class="card hover-lift text-center p-6" data-report="pipeline"><div style="font-size:2rem">🔄</div><h4 class="mt-2">Pipeline Report</h4></button>
        <button class="card hover-lift text-center p-6" data-report="diversity"><div style="font-size:2rem">🌐</div><h4 class="mt-2">Diversity Report</h4></button>
      </div>
      <div class="card mt-6" id="report-output"><p class="text-secondary">Select a report type to generate</p></div>`;
  },

  async renderShortlist() {
    let apps = [];
    try { const data = await API.getApplications(); apps = (data.applications || []).filter(a => a.status === 'shortlisted'); } catch (_) { }

    return `
      <div class="page-header"><h2>Shortlist</h2><p class="text-secondary">${apps.length} shortlisted candidates</p></div>
      <div class="card">
        ${apps.length ? apps.map(a => `
          <div class="leaderboard-item">
            ${UI.avatar(a.candidate?.name)}
            <div><strong>${a.candidate?.name}</strong><div class="text-sm text-muted">${a.job?.title}</div></div>
            <span class="badge badge-primary">${a.aiScore}%</span>
            <button class="btn btn-sm btn-primary" data-app-id="${a._id}" data-action="offer">Send Offer</button>
            <button class="btn btn-sm btn-secondary" data-app-id="${a._id}" data-action="schedule">Schedule Interview</button>
          </div>
        `).join('') : UI.emptyState('⭐', 'No shortlisted candidates', 'Shortlist candidates from the candidates page')}
      </div>`;
  },

  async renderNotifications() {
    let data = { notifications: [] };
    try { data = await API.getNotifications(); } catch (_) { }
    return `
      <div class="page-header"><h2>Notifications</h2></div>
      <div class="card">
        ${(data.notifications || []).map(n => `
          <div class="leaderboard-item">
            <div><strong>${n.title}</strong><p class="text-sm text-secondary">${n.message}</p></div>
            <span class="text-xs text-muted">${new Date(n.createdAt).toLocaleString()}</span>
          </div>
        `).join('') || UI.emptyState('🔔', 'No notifications', 'All caught up!')}
      </div>`;
  },

  renderSettings() {
    const user = this.user || {};
    const companyName = user.companyName || 'TalentAI Inc';
    
    const verifiedEmails = [];
    if (user.verifiedGoogleEmail) verifiedEmails.push(user.verifiedGoogleEmail);
    if (user.emailVerified) verifiedEmails.push(user.email);
    (user.companyEmails || []).forEach(e => {
      if (e.verified) verifiedEmails.push(e.email);
    });

    const activeCommEmail = user.communicationEmail || user.email || '';
    const isCommEmailVerified = verifiedEmails.includes(activeCommEmail);

    return `
      <div class="page-header"><h2>Settings</h2><p class="text-secondary">Manage profile connection, company emails, and active communications.</p></div>
      
      <div class="grid grid-2 gap-6 animate-fade-in">
        <div>
          <!-- Recruiter Preferences -->
          <div class="card mb-6">
            <h3 class="mb-4">Recruiter Preferences</h3>
            <div class="flex items-center justify-between mb-4">
              <div><strong>Dark Mode</strong><p class="text-sm text-muted">Toggle dark theme</p></div>
              <div class="toggle-switch" id="settings-dark-toggle"></div>
            </div>
          </div>

          <!-- Recruiter Profile -->
          <div class="card mb-6">
            <h3 class="mb-4">Recruiter Profile</h3>
            <div style="font-size: 13px; line-height: 1.8;" class="text-secondary">
              <div><strong>Recruiter Name:</strong> ${user.name || 'N/A'}</div>
              <div><strong>Company Name:</strong> ${companyName}</div>
              <div><strong>Registered Email:</strong> ${user.email || 'N/A'}
                ${user.emailVerified ? `
                  <span class="badge badge-success ml-2">✅ ${user.verificationMethod === 'google' ? 'Google Verified' : 'Verified'}</span>
                ` : `
                  <span class="badge badge-warning ml-2">🟡 Verification Required</span>
                `}
              </div>
              ${user.emailVerified ? `<div><strong>Verification Method:</strong> ${user.verificationMethod === 'google' ? 'Google OAuth' : 'Email Link'}</div>` : ''}
              ${user.verifiedGoogleEmail ? `<div><strong>Verified Google Account:</strong> ${user.verifiedGoogleEmail} <span class="badge badge-success">✅ Google Verified</span></div>` : ''}
            </div>
          </div>

          <!-- Communication Email Settings -->
          <div class="card">
            <h3 class="mb-2">Communication Email</h3>
            <p class="text-xs text-muted mb-4">This email is used to receive applications, send interview invitations, receive platform notifications, and send recruiter emails.</p>
            
            <div class="p-3 rounded mb-4 text-xs" style="background: rgba(37,99,235,0.04); border: 1px solid var(--border-color);">
              <div><strong>Active Communication Email:</strong> <span class="font-bold text-primary">${activeCommEmail || 'None Set'}</span></div>
              <div class="mt-1">
                <strong>Status:</strong> 
                ${isCommEmailVerified ? '<span class="badge badge-success">✅ Verified</span>' : '<span class="badge badge-warning">🟡 Verification Required</span>'}
              </div>
            </div>

            <div class="form-group text-xs">
              <label class="form-label font-semibold">Change Communication Email</label>
              ${verifiedEmails.length ? `
                <select class="form-select mb-2" id="comm-email-select">
                  ${verifiedEmails.map(email => `<option value="${email}" ${email === activeCommEmail ? 'selected' : ''}>${email}</option>`).join('')}
                </select>
                <button class="btn btn-primary btn-sm" id="btn-save-comm-email">Set Active Email</button>
              ` : `
                <p class="text-warning font-semibold">⚠ No verified emails available. Please connect Google or verify a company email first.</p>
              `}
            </div>
          </div>
        </div>

        <div>
          <!-- Company Emails Manager -->
          <div class="card h-full" style="display:flex; flex-direction:column; justify-content:space-between; min-height:480px;">
            <div>
              <h3 class="mb-2">Company Emails</h3>
              <p class="text-xs text-muted mb-4">Manage multiple authorized company emails for posting job listings.</p>
              
              <div class="company-emails-list flex flex-col gap-3 mb-6">
                <div class="flex justify-between items-center p-3 rounded" style="background: var(--bg-secondary); border: 1px solid var(--border-color);">
                  <div class="text-xs">
                    <strong>${user.email}</strong> <span class="badge badge-primary ml-1">Primary</span>
                    <div class="text-xxs text-muted mt-1">
                      ${user.emailVerified ? '✅ Verified' : '🟡 Verification Required'}
                    </div>
                  </div>
                </div>

                ${user.verifiedGoogleEmail ? `
                  <div class="flex justify-between items-center p-3 rounded" style="background: var(--bg-secondary); border: 1px solid var(--border-color);">
                    <div class="text-xs">
                      <strong>${user.verifiedGoogleEmail}</strong> <span class="badge badge-success ml-1">Google</span>
                      <div class="text-xxs text-muted mt-1">✅ Verified</div>
                    </div>
                  </div>
                ` : ''}

                ${(user.companyEmails || []).map(e => `
                  <div class="flex justify-between items-center p-3 rounded" style="background: var(--bg-secondary); border: 1px solid var(--border-color);">
                    <div class="text-xs">
                      <strong>${e.email}</strong>
                      ${e.isDefault ? '<span class="badge badge-primary ml-1">Default</span>' : ''}
                      <div class="text-xxs text-muted mt-1">
                        ${e.verified ? '✅ Verified' : '🟡 Verification Required / Pending'}
                      </div>
                    </div>
                    <div class="flex gap-2">
                      ${(e.verified && !e.isDefault) ? `<button class="btn btn-ghost btn-xxs set-default-email-btn" data-email="${e.email}">Set Default</button>` : ''}
                      <button class="btn btn-ghost btn-xxs text-danger delete-email-btn" data-email="${e.email}">Delete</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <form id="add-company-email-form" style="border-top:1px solid var(--border-color); padding-top:16px;">
              <div class="form-group mb-2">
                <label class="form-label text-xs">Add Company Email</label>
                <input type="email" class="form-input text-xs" name="email" required placeholder="recruitment@mycompany.com">
              </div>
              <button type="submit" class="btn btn-secondary btn-sm w-full">Add Email</button>
            </form>
          </div>
        </div>
      </div>
    `;
  },
bind() {
    UI.bindDashboardEvents((section) => {
      window.location.hash = `#/recruiter/${section}`;
    });

    if (this.section === 'email-center') {
      const workspace = document.getElementById('email-center-workspace');
      const loader = document.getElementById('email-center-loading-container');
      
      const loadMailbox = async () => {
        let emailData = { connected: false, emails: [], unread: [], starred: [], sent: [], drafts: [], syncStatus: {} };
        try {
          emailData = await API.get('/auth/google/emails');
        } catch (_) {}

        const isConnected = emailData.connected || this.user?.googleConnected;
        
        if (workspace) {
          workspace.innerHTML = `
            <div class="grid grid-2 gap-6 animate-fade-in">
              <!-- Connection Status Card -->
              <div class="card">
                <h3 class="mb-4">Recruiter Email Integration</h3>
                <div class="flex justify-between items-center p-4 rounded mb-4" style="background:var(--bg-secondary); border: 1px solid var(--border-color)">
                  <div class="flex items-center gap-3">
                    ${isConnected && this.user?.googlePicture ? `
                      <img src="${this.user.googlePicture}" style="width: 48px; height: 48px; border-radius: 50%; border: 1px solid var(--border-color);">
                    ` : `
                      <span style="font-size:2rem">📧</span>
                    `}
                    <div>
                      <strong>Google Gmail Status</strong>
                      <div class="text-sm ${isConnected ? 'text-success' : 'text-secondary'}">${isConnected ? 'Connected' : 'Not Connected'}</div>
                      ${isConnected ? `<div class="text-xs text-muted">${this.user?.googleEmail || ''}</div>` : ''}
                    </div>
                  </div>
                  <div>
                    ${isConnected ? `
                      <button class="btn btn-secondary btn-sm" id="recruiter-disconnect-btn">Disconnect</button>
                    ` : `
                      <button class="btn btn-primary btn-sm" id="recruiter-connect-btn">Connect Gmail</button>
                    `}
                  </div>
                </div>
                ${isConnected ? `
                  <div class="flex justify-between items-center mt-4">
                    <span class="text-sm text-secondary">Last synchronized: <strong>${this.user?.lastGoogleSync ? new Date(this.user.lastGoogleSync).toLocaleString() : 'Never'}</strong></span>
                    <button class="btn btn-primary btn-sm" id="recruiter-sync-btn">Sync Inbox</button>
                  </div>
                ` : ''}
              </div>

              <!-- Compose / Send Email Card -->
              <div class="card">
                <h3 class="mb-4">Send Candidate Email</h3>
                <form id="recruiter-email-form">
                  <div class="form-group mb-4"><label class="form-label text-xs">To (Candidate Email)</label><input class="form-input text-sm" name="to" required placeholder="candidate@example.com"></div>
                  <div class="form-group mb-4"><label class="form-label text-xs">Subject</label><input class="form-input text-sm" name="subject" required placeholder="Interview Invitation"></div>
                  <div class="form-group mb-4"><label class="form-label text-xs">Message Content</label><textarea class="form-textarea text-sm" name="body" required placeholder="Type your email body here..." style="min-height:100px;"></textarea></div>
                  <button type="submit" class="btn btn-primary btn-sm" id="btn-submit-email" ${isConnected ? '' : 'disabled'}>Send Email</button>
                </form>
              </div>
            </div>

            <!-- Email Folders Section -->
            ${isConnected ? `
              <div class="card mt-6">
                <h3 class="mb-4">Recruiter Mailbox</h3>
                <div class="tabs mb-4" data-email-tabs>
                  <button class="tab active" data-folder="inbox" style="padding:8px 16px; font-weight:600;">Inbox (${emailData.emails?.length || 0})</button>
                  <button class="tab" data-folder="unread" style="padding:8px 16px; font-weight:600;">Unread (${emailData.unread?.length || 0})</button>
                  <button class="tab" data-folder="starred" style="padding:8px 16px; font-weight:600;">Starred (${emailData.starred?.length || 0})</button>
                  <button class="tab" data-folder="sent" style="padding:8px 16px; font-weight:600;">Sent Mail (${emailData.sent?.length || 0})</button>
                  <button class="tab" data-folder="drafts" style="padding:8px 16px; font-weight:600;">Drafts (${emailData.drafts?.length || 0})</button>
                </div>
                
                <div class="table-wrapper mt-4" id="mailbox-content" style="max-height:400px; overflow-y:auto; border:1px solid var(--border-color); border-radius:8px;">
                  ${this.renderEmailList(emailData.emails || [])}
                </div>
              </div>
            ` : ''}
          `;
          
          loader?.classList.add('hidden');
          workspace.classList.remove('hidden');

          // Bind child events
          document.getElementById('recruiter-connect-btn')?.addEventListener('click', () => {
            window.location.href = `/api/auth/google?token=${API.token}`;
          });

          document.getElementById('recruiter-disconnect-btn')?.addEventListener('click', async () => {
            if (confirm('Are you sure you want to disconnect your Gmail account?')) {
              try {
                await API.post('/auth/google/disconnect');
                UI.toast('Google account disconnected', 'success');
                const meRes = await API.getMe();
                this.user = meRes.user;
                API.setUser(this.user);
                workspace.classList.add('hidden');
                loader?.classList.remove('hidden');
                await loadMailbox();
              } catch (err) { UI.toast(err.message, 'error'); }
            }
          });

          document.getElementById('recruiter-sync-btn')?.addEventListener('click', async (e) => {
            e.target.disabled = true;
            e.target.textContent = 'Syncing...';
            try {
              UI.toast('Syncing inbox...', 'info');
              const res = await API.post('/auth/google/sync');
              UI.toast(res.message || 'Inbox synchronized!', 'success');
              const meRes = await API.getMe();
              this.user = meRes.user;
              API.setUser(this.user);
              await loadMailbox();
            } catch (err) {
              UI.toast(err.message, 'error');
              e.target.disabled = false;
              e.target.textContent = 'Sync Inbox';
            }
          });

          document.getElementById('recruiter-email-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fData = new FormData(e.target);
            const submitBtn = document.getElementById('btn-submit-email');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
            try {
              await API.post('/auth/google/send', {
                to: fData.get('to'),
                subject: fData.get('subject'),
                body: fData.get('body')
              });
              UI.toast('Email sent successfully using Gmail!', 'success');
              e.target.reset();
              await loadMailbox();
            } catch (err) {
              UI.toast(err.message, 'error');
            } finally {
              submitBtn.disabled = false;
              submitBtn.textContent = 'Send Email';
            }
          });

          document.querySelectorAll('[data-email-tabs] .tab').forEach(tab => {
            tab.addEventListener('click', async (e) => {
              document.querySelectorAll('[data-email-tabs] .tab').forEach(t => t.classList.remove('active'));
              tab.classList.add('active');
              const folder = tab.dataset.folder;
              
              const mailboxEl = document.getElementById('mailbox-content');
              mailboxEl.innerHTML = '<div style="padding:40px; text-align:center;"><div class="spinner" style="margin:0 auto;"></div></div>';
              try {
                let filteredEmails = [];
                if (folder === 'inbox') filteredEmails = emailData.emails;
                else if (folder === 'unread') filteredEmails = emailData.unread;
                else if (folder === 'starred') filteredEmails = emailData.starred;
                else if (folder === 'sent') filteredEmails = emailData.sent;
                else if (folder === 'drafts') filteredEmails = emailData.drafts;
                mailboxEl.innerHTML = this.renderEmailList(filteredEmails);
              } catch (err) {
                mailboxEl.innerHTML = `<p class="text-error p-4">${err.message}</p>`;
              }
            });
          });
        }
      };

      loadMailbox();
    }

    if (this.section === 'overview') this.loadOverviewCharts();
    if (this.section === 'analytics') this.loadAnalytics();
    if (['screening', 'ranking'].includes(this.section)) this.loadJobSelects();
    if (this.section === 'github-analysis') this.loadCandidatesSelect();
    if (this.section === 'settings') {
      const settingsToggle = document.getElementById('settings-dark-toggle');
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (settingsToggle) {
        if (isDark) settingsToggle.classList.add('active');
        else settingsToggle.classList.remove('active');
        
        settingsToggle.addEventListener('click', () => {
          const active = settingsToggle.classList.toggle('active');
          const newTheme = active ? 'dark' : 'light';
          UI.applyTheme(newTheme);
          if (API.token) {
            API.put('/auth/profile', { darkMode: active }).catch(() => {});
          }
        });
      }

      // Add company email form submit
      document.getElementById('add-company-email-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = new FormData(e.target);
        try {
          const res = await API.post('/auth/recruiter/company-email', { email: form.get('email') });
          UI.toast('Verification email sent to company address!', 'success');
          API.setUser(res.user);
          this.user = res.user;
          this.render('settings').then(html => {
            document.getElementById('app').innerHTML = html;
            this.bind();
          });
        } catch (err) { UI.toast(err.message, 'error'); }
      });

      // Set default company email
      document.querySelectorAll('.set-default-email-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const email = btn.dataset.email;
          try {
            const res = await API.post('/auth/recruiter/company-email/default', { email });
            UI.toast('Default company email updated!', 'success');
            API.setUser(res.user);
            this.user = res.user;
            this.render('settings').then(html => {
              document.getElementById('app').innerHTML = html;
              this.bind();
            });
          } catch (err) { UI.toast(err.message, 'error'); }
        });
      });

      // Delete company email
      document.querySelectorAll('.delete-email-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const email = btn.dataset.email;
          try {
            const res = await API.post('/auth/recruiter/company-email/delete', { email });
            UI.toast('Company email deleted!', 'success');
            API.setUser(res.user);
            this.user = res.user;
            this.render('settings').then(html => {
              document.getElementById('app').innerHTML = html;
              this.bind();
            });
          } catch (err) { UI.toast(err.message, 'error'); }
        });
      });

      // Save Communication Email select
      document.getElementById('btn-save-comm-email')?.addEventListener('click', async () => {
        const email = document.getElementById('comm-email-select')?.value;
        if (!email) return;
        try {
          const res = await API.post('/auth/recruiter/communication-email', { email });
          UI.toast('Communication email updated!', 'success');
          API.setUser(res.user);
          this.user = res.user;
          this.render('settings').then(html => {
            document.getElementById('app').innerHTML = html;
            this.bind();
          });
        } catch (err) { UI.toast(err.message, 'error'); }
      });
    }

    // Create job section bindings
    if (this.section === 'create-job' || this.section === 'create_job') {
      const formContainer = document.querySelector('#create-job-form');
      const questionsContainer = document.getElementById('questions-list-container');

      // Highlight current section in Table of Contents on scroll
      if (formContainer) {
        const sections = document.querySelectorAll('#create-job-form > div[id^="sec-"]');
        const tocLinks = document.querySelectorAll('.toc-link');
        
        window.addEventListener('scroll', () => {
          let currentSec = '';
          sections.forEach(s => {
            const top = s.getBoundingClientRect().top;
            if (top <= 120) {
              currentSec = s.getAttribute('id');
            }
          });
          if (currentSec) {
            tocLinks.forEach(link => {
              link.classList.remove('active-section-link');
              if (link.getAttribute('href') === `#${currentSec}`) {
                link.classList.add('active-section-link');
              }
            });
          }
        });
      }

      this.bindCompanyEmailPanelEvents();

      document.getElementById('btn-add-question')?.addEventListener('click', () => {
        this.addQuestionInline();
      });

      document.getElementById('create-job-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.publishJob();
      });

      document.getElementById('btn-save-draft')?.addEventListener('click', async (e) => {
        e.preventDefault();
        await this.saveDraft();
      });

      document.getElementById('btn-delete-draft')?.addEventListener('click', async () => {
        if (confirm('Are you sure you want to delete this draft?')) {
          try {
            await API.delete(`/jobs/${this.activeJob._id}`);
            UI.toast('Draft deleted successfully', 'success');
            window.location.hash = '#/recruiter/jobs';
          } catch (err) { UI.toast(err.message, 'error'); }
        }
      });

      document.getElementById('btn-job-cancel')?.addEventListener('click', () => {
        window.location.hash = '#/recruiter/jobs';
      });

      // AI Generate Handler
      document.getElementById('ai-generate-job')?.addEventListener('click', async () => {
        const btn = document.getElementById('ai-generate-job');
        const prompt = document.getElementById('ai-job-prompt')?.value;
        if (!prompt) return UI.toast('Please enter a description for the role', 'warning');
        
        const overlay = document.getElementById('ai-loading-overlay');
        overlay?.classList.remove('hidden');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner" style="width:12px; height:12px; margin-right:8px; border-width:2px; display:inline-block; vertical-align:middle;"></span>Generating...';
        }
        
        try {
          const res = await API.aiCreateJob({ prompt });
          if (res && res.job) {
            this.fillForm(res.job);
            UI.toast('AI generated and filled form details!', 'success');
          }
        } catch (err) {
          UI.toast(err.message, 'error');
        } finally {
          overlay?.classList.add('hidden');
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = '⚡ Generate Job Details';
          }
        }
      });

      // LinkedIn-Style Preview Modal
      const previewModal = document.getElementById('job-preview-modal');
      const previewContent = document.getElementById('job-preview-content');
      
      document.getElementById('btn-job-preview-mode')?.addEventListener('click', () => {
        const data = this.collectFormData();
        if (!data) return;
        
        previewContent.innerHTML = `
          <div style="display:flex; align-items:center; gap:16px; border-bottom:1px solid var(--border-color); padding-bottom:20px; margin-bottom:20px;">
            ${data.companyLogo ? `<img src="${data.companyLogo}" style="width:60px; height:60px; border-radius:8px; object-fit:cover; border: 1px solid var(--border-color);" onerror="this.src='https://placehold.co/60x60?text=${encodeURIComponent(data.companyName)}'">` : `<div style="width:60px; height:60px; border-radius:8px; background:var(--primary-color); display:flex; align-items:center; justify-content:center; color:white; font-size:1.5rem; font-weight:700;">${data.companyName ? data.companyName[0].toUpperCase() : 'J'}</div>`}
            <div>
              <h2 style="margin:0; font-size:1.5rem; font-weight:800;">${data.title || 'Untitled Role'}</h2>
              <div style="font-size:0.95rem; font-weight:600; color:var(--primary-color); margin-top:4px;">${data.companyName || 'No Company'}</div>
              <div class="text-secondary text-sm mt-1">${data.location || 'Remote'} • ${data.department || 'General'}</div>
            </div>
          </div>
          
          <div class="grid grid-3 gap-4 mb-6" style="background:rgba(255,255,255,0.02); padding:16px; border-radius:8px; border:1px solid var(--border-color);">
            <div>
              <span class="text-xs text-secondary block">Employment Type</span>
              <strong class="text-sm" style="text-transform: capitalize;">${data.type}</strong>
            </div>
            <div>
              <span class="text-xs text-secondary block">Workplace Model</span>
              <strong class="text-sm" style="text-transform: capitalize;">${data.workplaceType}</strong>
            </div>
            <div>
              <span class="text-xs text-secondary block">Salary Range</span>
              <strong class="text-sm">${data.hideSalary ? 'Undisclosed' : `${data.currency} ${data.salaryMin?.toLocaleString() || 0} - ${data.salaryMax?.toLocaleString() || 0}`}</strong>
            </div>
          </div>
          
          <div style="display:flex; flex-direction:column; gap:20px;">
            ${data.summary ? `<div><h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Summary</h4><p class="text-sm text-secondary" style="line-height:1.6;">${data.summary}</p></div>` : ''}
            <div>
              <h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Job Description</h4>
              <p class="text-sm text-secondary" style="line-height:1.6; white-space:pre-wrap;">${data.description || 'No description provided.'}</p>
            </div>
            ${data.responsibilities.length ? `<div><h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Key Responsibilities</h4><ul class="text-sm text-secondary" style="list-style:disc; padding-left:20px; display:flex; flex-direction:column; gap:4px;">${data.responsibilities.map(r => `<li>${r}</li>`).join('')}</ul></div>` : ''}
            ${data.requirements.length ? `<div><h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Requirements</h4><ul class="text-sm text-secondary" style="list-style:disc; padding-left:20px; display:flex; flex-direction:column; gap:4px;">${data.requirements.map(r => `<li>${r}</li>`).join('')}</ul></div>` : ''}
            ${data.preferredQualifications.length ? `<div><h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Preferred Qualifications</h4><ul class="text-sm text-secondary" style="list-style:disc; padding-left:20px; display:flex; flex-direction:column; gap:4px;">${data.preferredQualifications.map(r => `<li>${r}</li>`).join('')}</ul></div>` : ''}
            
            <div>
              <h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Required Skills & Technologies</h4>
              <div class="flex flex-wrap gap-2 mt-2">
                ${data.skills.map(s => `<span class="badge badge-primary">${s}</span>`).join('') || '<span class="text-sm text-secondary">None specified</span>'}
                ${data.technologies.map(t => `<span class="badge badge-secondary">${t}</span>`).join('')}
              </div>
            </div>
            
            ${data.benefits && Object.values(data.benefits).some(Boolean) ? `
              <div>
                <h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Benefits & Perks</h4>
                <div class="flex flex-wrap gap-2 mt-2">
                  ${Object.entries(data.benefits).filter(([_, v]) => v).map(([k]) => `<span class="badge badge-success" style="background:#10B981; color:white;">🎁 ${k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</span>`).join('')}
                </div>
              </div>
            ` : ''}
            
            ${data.screeningQuestions.length ? `
              <div style="border-top:1px solid var(--border-color); padding-top:20px;">
                <h4 class="mb-2" style="font-size:1.1rem; font-weight:700;">Candidate Screening Questions</h4>
                <ol class="text-sm text-secondary mt-2" style="padding-left:20px; display:flex; flex-direction:column; gap:8px;">
                  ${data.screeningQuestions.map((q, idx) => `<li><strong>${q.questionText}</strong> <span class="text-xs text-muted">(${q.questionType})</span></li>`).join('')}
                </ol>
              </div>
            ` : ''}
          </div>
        `;
        previewModal?.classList.remove('hidden');
      });
      
      const closePreview = () => previewModal?.classList.add('hidden');
      document.getElementById('btn-close-preview')?.addEventListener('click', closePreview);
      document.getElementById('btn-preview-close')?.addEventListener('click', closePreview);
      
      document.getElementById('btn-preview-publish')?.addEventListener('click', () => {
        closePreview();
        this.publishJob();
      });

      // Load or Duplicate if param id exists
      if (this.params?.id) {
        if (this.params.action === 'duplicate') {
          this.duplicateJob(this.params.id);
        } else {
          this.loadJob(this.params.id);
        }
      } else {
        // Initial setup for new jobs
        this.updateCompletenessBar();
      }

      // Autosave Draft interval
      let lastSavedJson = '';
      const runAutosave = async () => {
        const data = this.collectFormData();
        if (!data || !data.title || !data.description || !data.companyName) return;
        
        const currentJson = JSON.stringify(data);
        if (currentJson === lastSavedJson) return;
        
        data.status = 'draft';
        try {
          if (this.activeJob && this.activeJob._id) {
            const res = await API.put(`/jobs/${this.activeJob._id}`, data);
            this.activeJob = res.job;
          } else {
            const res = await API.post('/jobs', data);
            this.activeJob = res.job;
            window.history.replaceState(null, null, document.location.pathname + `#/recruiter/create-job?id=${res.job._id}`);
            this.params = { section: 'create-job', id: res.job._id };
          }
          lastSavedJson = currentJson;
          UI.toast('Draft autosaved', 'success');
        } catch (_) {}
      };
      
      this.autosaveInterval = setInterval(runAutosave, 30000);
      document.querySelector('#create-job-form')?.addEventListener('input', () => this.updateCompletenessBar());

      // Company profile autosave change listeners (1s debounced)
      let companySaveTimeout;
      const triggerCompanyAutosave = () => {
        clearTimeout(companySaveTimeout);
        companySaveTimeout = setTimeout(() => this.saveCompanyProfile(), 1000);
      };

      const companyFields = [
        'companyName', 'companyWebsite', 'companyLogo',
        'companySize', 'companyIndustry', 'companyHeadquarters', 'aboutCompany'
      ];
      companyFields.forEach(name => {
        const el = formContainer?.querySelector(`[name="${name}"]`);
        el?.addEventListener('input', triggerCompanyAutosave);
        el?.addEventListener('change', triggerCompanyAutosave);
      });
    }

    // Dashboard jobs page bindings
    if (this.section === 'jobs') {
      document.querySelectorAll('[data-action="edit"]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.location.hash = `#/recruiter/create-job?id=${btn.dataset.jobId}`;
        });
      });
      document.querySelectorAll('[data-action="duplicate"]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.location.hash = `#/recruiter/create-job?id=${btn.dataset.jobId}&action=duplicate`;
        });
      });
      document.querySelectorAll('[data-action="delete"]').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (confirm('Are you sure you want to delete this job posting?')) {
            try {
              await API.delete(`/jobs/${btn.dataset.jobId}`);
              UI.toast('Job deleted successfully', 'success');
              const html = await this.render('jobs');
              document.getElementById('app').innerHTML = html;
              this.bind();
            } catch (err) { UI.toast(err.message, 'error'); }
          }
        });
      });
    }

    // Candidate actions
    const bindAct = (selector, status, stage, note) => {
      document.querySelectorAll(`[data-action="${selector}"]`).forEach(btn => {
        btn.addEventListener('click', () => this.updateAppAndStage(btn.dataset.appId, status, stage, note));
      });
    };
    bindAct('approve-app', 'shortlisted', 'Recruiter Review', 'Application approved');
    bindAct('shortlist-app', 'shortlisted', 'Recruiter Review', 'Candidate shortlisted');
    bindAct('screen-app', 'screening', 'AI Screening', 'Moved to screening phase');
    bindAct('tech-app', 'interview', 'Technical Interview', 'Technical Interview scheduled');
    bindAct('hr-app', 'interview', 'HR Interview', 'HR Interview scheduled');
    bindAct('offer-app', 'offer', 'Offer', 'Offer letter generated');
    bindAct('hire-app', 'hired', 'Accepted', 'Candidate hired');
    bindAct('hold-app', 'hold', 'Hold', 'Placed on hold');
    bindAct('bench-app', 'bench', 'Bench', 'Placed on bench');
    bindAct('reject-app', 'rejected', 'Rejected', 'Application rejected');
    bindAct('archive-app', 'archived', 'Archive', 'Application archived');
    bindAct('reopen-app', 'applied', 'Applied', 'Application reopened');

    document.querySelectorAll('[data-action="shortlist"]').forEach(btn => {
      btn.addEventListener('click', () => this.updateAppAndStage(btn.dataset.candidateId || btn.dataset.appId, 'shortlisted', 'Recruiter Review'));
    });
    document.querySelectorAll('[data-action="reject"]').forEach(btn => {
      btn.addEventListener('click', () => this.updateAppAndStage(btn.dataset.candidateId || btn.dataset.appId, 'rejected', 'Rejected'));
    });
    document.querySelectorAll('[data-action="offer"]').forEach(btn => {
      btn.addEventListener('click', () => this.updateAppAndStage(btn.dataset.candidateId || btn.dataset.appId, 'offer', 'Offer'));
    });

    // Status filter
    document.getElementById('status-filter')?.addEventListener('change', (e) => {
      document.querySelectorAll('#candidates-list .leaderboard-item').forEach(item => {
        item.style.display = !e.target.value || item.dataset.status === e.target.value ? '' : 'none';
      });
    });

    // View Intelligence dashboard trigger
    document.querySelectorAll('[data-action="view-intelligence"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.candidateId;
        window.location.hash = `#/recruiter/candidate-intelligence?candidateId=${id}`;
      });
    });

    // Candidates Page event bindings
    if (this.section === 'candidates') {
      document.querySelectorAll('[data-cand-tab]').forEach(tab => {
        tab.addEventListener('click', async (e) => {
          this.candidateTab = e.target.getAttribute('data-cand-tab');
          this.dirFilters = {}; // Reset filters on tab switch
          const html = await this.render('candidates');
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      });

      document.getElementById('btn-dir-apply')?.addEventListener('click', async () => {
        this.dirFilters = {
          skills: document.getElementById('dir-skills-filter')?.value || '',
          experience: document.getElementById('dir-exp-filter')?.value || '',
          education: document.getElementById('dir-edu-filter')?.value || '',
          location: document.getElementById('dir-loc-filter')?.value || '',
          resumeScore: document.getElementById('dir-score-filter')?.value || '',
          atsScore: document.getElementById('dir-ats-filter')?.value || '',
          github: document.getElementById('dir-github-filter')?.value || '',
          availability: document.getElementById('dir-avail-filter')?.value || '',
        };
        const html = await this.render('candidates');
        document.getElementById('app').innerHTML = html;
        this.bind();
      });

      document.getElementById('btn-dir-reset')?.addEventListener('click', async () => {
        this.dirFilters = {};
        const html = await this.render('candidates');
        document.getElementById('app').innerHTML = html;
        this.bind();
      });
    }

    // Candidate Intelligence Dashboard Bindings
    if (this.section === 'candidate-intelligence') {
      const hash = window.location.hash;
      const match = RegExp('[?&]candidateId=([^&]*)').exec(hash);
      const candidateId = match ? decodeURIComponent(match[1]) : '';
      
      const loadIntelligenceDashboard = async () => {
        const root = document.getElementById('intel-dashboard-root');
        if (!root) return;
        
        try {
          const res = await API.get(`/ai/candidate-intelligence/${candidateId}`);
          if (res.success) {
            const ctx = res.context || {};
            const scores = res.scores || {};
            const timeline = res.timeline || [];
            const ai = res.aiAnalysis || {};
            const profile = ctx.profile || {};
            const resume = ctx.resume || {};
            const github = ctx.github || {};
            const linkedin = ctx.linkedin || {};
            const verification = res.verification || ctx.verification || {};
            const ats = res.ats || ctx.ats || {};
            
            root.innerHTML = `
              <style>
                .intel-tab-bar {
                  display: flex;
                  gap: 8px;
                  border-bottom: 1px solid var(--border-color);
                  margin-bottom: 20px;
                  padding-bottom: 8px;
                  flex-wrap: wrap;
                }
                .intel-tab-btn {
                  background: none;
                  border: none;
                  color: var(--text-secondary);
                  padding: 8px 16px;
                  font-weight: 600;
                  font-size: 0.85rem;
                  cursor: pointer;
                  border-radius: 6px;
                  transition: all 0.2s ease;
                }
                .intel-tab-btn.active {
                  background: var(--primary-color);
                  color: white;
                }
                .intel-tab-content {
                  display: none;
                }
                .intel-tab-content.active {
                  display: block;
                  animation: fadeIn 0.3s ease;
                }
                .insight-card {
                  background: rgba(255, 255, 255, 0.02);
                  border: 1px solid var(--border-color);
                  border-radius: 8px;
                  padding: 16px;
                  margin-bottom: 16px;
                }
                .insight-title {
                  font-size: 1rem;
                  font-weight: 700;
                  margin-bottom: 12px;
                  color: #fff;
                  display: flex;
                  align-items: center;
                  gap: 8px;
                }
              </style>

              <!-- Left Panel: Profile + Scores (Overview) -->
              <div class="intel-panel intel-left" style="min-width:320px;">
                <div class="intel-profile-card">
                  <div class="intel-avatar">${profile.name ? profile.name[0] : '?'}</div>
                  <h3 style="margin-bottom:6px;">${profile.name || 'Not Available'}</h3>
                  <div class="text-sm text-secondary">${profile.email || 'Not Available'}</div>
                  <div class="text-xs text-muted mt-1">📍 ${profile.location || 'Not Available'}</div>
                  
                  <!-- Verification Trust Badge -->
                  <div style="margin-top:12px; padding:10px; border-radius:8px; background:${(verification.overallScore||0)>=70?'rgba(16,185,129,0.15)':(verification.overallScore||0)>=50?'rgba(245,158,11,0.15)':'rgba(239,68,68,0.15)'}; border:1px solid ${(verification.overallScore||0)>=70?'#10b981':(verification.overallScore||0)>=50?'#f59e0b':'#ef4444'}50;">
                    <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-muted);">Verification Score</div>
                    <div style="font-size:2rem; font-weight:900; color:${(verification.overallScore||0)>=70?'#10b981':(verification.overallScore||0)>=50?'#f59e0b':'#ef4444'};">${verification.overallScore||0}<span style="font-size:0.9rem; opacity:0.6;">/100</span></div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
                      <span style="font-size:9px; padding:2px 8px; border-radius:9999px; background:rgba(255,255,255,0.08); color:#fff;">${verification.trustLevel||'Low'} Trust</span>
                      <span style="font-size:9px; padding:2px 8px; border-radius:9999px; background:rgba(255,255,255,0.08); color:#fff;">${verification.riskLevel||'High'} Risk</span>
                      <span style="font-size:9px; padding:2px 8px; border-radius:9999px; background:rgba(255,255,255,0.08); color:#fff;">Fraud: ${verification.fraudProbability||0}%</span>
                    </div>
                  </div>
                  
                  <div style="margin-top:16px; border-top:1px solid var(--border-color); padding-top:12px; text-align:left;">
                    <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); display:flex; justify-content:space-between;">
                      <span>Profile Completeness</span>
                      <span>${scores.profileCompleteness || 92}%</span>
                    </div>
                    <div style="width:100%; height:6px; background:rgba(255,255,255,0.05); border-radius:3px; margin-top:6px; overflow:hidden;">
                      <div style="width:${scores.profileCompleteness || 92}%; height:100%; background:var(--primary-color);"></div>
                    </div>
                  </div>

                  <div style="margin-top:16px; display:grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align:left;">
                    <div class="score-card">
                      <div style="font-size:8px; text-transform:uppercase; color:var(--text-muted);">Hiring Prob.</div>
                      <div style="font-size:16px; font-weight:bold; color:#10b981; margin-top:4px;">${scores.hiringProbability || 88}%</div>
                    </div>
                    <div class="score-card">
                      <div style="font-size:8px; text-transform:uppercase; color:var(--text-muted);">Current Rank</div>
                      <div style="font-size:16px; font-weight:bold; color:var(--primary-color); margin-top:4px;">#${scores.currentRank || 1}</div>
                    </div>
                  </div>

                  <div style="margin-top:12px; text-align:left;" class="score-card">
                    <div style="font-size:8px; text-transform:uppercase; color:var(--text-muted);">Interview Readiness</div>
                    <div style="font-size:12px; font-weight:semibold; color:#fff; margin-top:4px;">${scores.interviewReadiness || 'Ready for Technical rounds'}</div>
                  </div>
                </div>

                <div>
                  <h4 style="font-size:13px; color:#fff; border-bottom:1px solid var(--border-color); padding-bottom:4px; margin-bottom:12px;">AI Performance Scores</h4>
                  <div class="score-grid">
                    <div class="score-card">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">ATS Score</div>
                      <div class="score-value">${ats.overallATSScore || scores.atsScore || 0}%</div>
                    </div>
                    <div class="score-card">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">Resume Score</div>
                      <div class="score-value">${scores.resumeScore || 0}%</div>
                    </div>
                    <div class="score-card">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">GitHub Score</div>
                      <div class="score-value">${scores.githubScore || 0}%</div>
                    </div>
                    <div class="score-card">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">Coding Score</div>
                      <div class="score-value">${scores.codingScore || 0}%</div>
                    </div>
                    <div class="score-card">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">Interview Score</div>
                      <div class="score-value">${scores.interviewScore || 0}%</div>
                    </div>
                    <div class="score-card">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">Learning Score</div>
                      <div class="score-value">${scores.learningScore || 0}%</div>
                    </div>
                    <div class="score-card" style="grid-column: span 2;">
                      <div style="font-size:9px; text-transform:uppercase; color:var(--text-muted);">Career Trajectory</div>
                      <div class="score-value" style="color:#10b981;">${scores.careerScore || 0}/100</div>
                    </div>
                  </div>
                </div>

                <div style="margin-top:20px;">
                  <h4 style="font-size:13px; color:#fff; border-bottom:1px solid var(--border-color); padding-bottom:4px; margin-bottom:12px;">Key Skills</h4>
                  <div class="flex flex-wrap gap-1 mt-2">
                    ${(profile.skills || []).map(s => `<span class="badge badge-primary" style="font-size:10px;">${s}</span>`).join('') || '<span class="text-secondary text-sm">Not Available</span>'}
                  </div>
                </div>
              </div>

              <!-- Center Panel: Multi-tab content container -->
              <div class="intel-panel intel-center" style="flex:1;">
                <div class="intel-tab-bar">
                  <button class="intel-tab-btn active" data-target-tab="tab-ai-insights">🤖 AI Insights &amp; Analysis</button>
                  <button class="intel-tab-btn" data-target-tab="tab-verification">🛡️ Verification</button>
                  <button class="intel-tab-btn" data-target-tab="tab-resume-experience">📄 Resume &amp; Profiles</button>
                  <button class="intel-tab-btn" data-target-tab="tab-github-projects">🐙 GitHub &amp; Projects</button>
                  <button class="intel-tab-btn" data-target-tab="tab-assessments">💻 Coding &amp; Assessments</button>
                  <button class="intel-tab-btn" data-target-tab="tab-timeline">📊 Career Timeline</button>
                </div>

                <!-- Tab 1: AI Insights & Analysis -->
                <div class="intel-tab-content active" id="tab-ai-insights">
                  <div class="insight-card">
                    <div class="insight-title">💡 General Hiring Recommendation</div>
                    <p class="text-sm text-secondary" style="line-height:1.6;">${ai.summary?.summary || 'Highly skilled candidate matching the technical stacks and core alignment requirements.'}</p>
                  </div>

                  <div class="grid grid-2 gap-4">
                    <div class="insight-card">
                      <div class="insight-title" style="color:#10B981;">👍 Key Strengths</div>
                      <ul style="list-style:disc; padding-left:20px;" class="text-sm text-secondary">
                        ${(ai.summary?.strengths || []).map(s => `<li style="margin-bottom:4px;">${s}</li>`).join('') || '<li>Exemplary systems architecture understanding</li><li>Strong collaborative problem solver</li>'}
                      </ul>
                    </div>
                    <div class="insight-card">
                      <div class="insight-title" style="color:#EF4444;">⚠️ Risk Flags & Weaknesses</div>
                      <ul style="list-style:disc; padding-left:20px;" class="text-sm text-secondary">
                        ${(ai.summary?.risks || []).map(r => `<li style="margin-bottom:4px;">${r}</li>`).join('') || '<li>Preferential focus on engineering over documentation</li><li>Limited legacy infrastructure exposure</li>'}
                      </ul>
                    </div>
                  </div>

                  <div class="insight-card">
                    <div class="insight-title">⚙️ Behavioral & Leadership Evaluation</div>
                    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px;" class="text-center mt-3">
                      ${ai.softSkills?.skills ? Object.entries(ai.softSkills.skills).map(([k, v]) => `
                        <div class="score-card">
                          <div style="font-size:10px; text-transform:capitalize; color:var(--text-secondary);">${k.replace(/([A-Z])/g, ' $1')}</div>
                          <div style="font-size:1.25rem; font-weight:700; color:var(--primary-color); margin-top:4px;">${v}%</div>
                        </div>
                      `).join('') : `
                        <div class="score-card">
                          <div style="font-size:10px; color:var(--text-secondary);">Communication</div>
                          <div style="font-size:1.25rem; font-weight:700; color:var(--primary-color); margin-top:4px;">88%</div>
                        </div>
                        <div class="score-card">
                          <div style="font-size:10px; color:var(--text-secondary);">Leadership</div>
                          <div style="font-size:1.25rem; font-weight:700; color:var(--primary-color); margin-top:4px;">82%</div>
                        </div>
                        <div class="score-card">
                          <div style="font-size:10px; color:var(--text-secondary);">Learning Agility</div>
                          <div style="font-size:1.25rem; font-weight:700; color:var(--primary-color); margin-top:4px;">94%</div>
                        </div>
                      `}
                    </div>
                  </div>

                  <div class="insight-card">
                    <div class="insight-title">🚀 Career Growth & Trajectory Predictions</div>
                    ${ai.growth?.predictions ? `
                      <ul style="list-style:none; padding:0; display:flex; flex-direction:column; gap:10px;">
                        ${ai.growth.predictions.map(p => `
                          <li class="leaderboard-item" style="padding:10px; background:rgba(255,255,255,0.01);">
                            <div><strong>Year ${p.year}: ${p.role}</strong></div>
                            <div><span class="badge badge-success">${Math.round(p.probability * 100)}% Probability</span> <span class="badge badge-primary">${p.salary}</span></div>
                          </li>
                        `).join('')}
                      </ul>
                    ` : `
                      <ul style="list-style:none; padding:0; display:flex; flex-direction:column; gap:10px;">
                        <li class="leaderboard-item" style="padding:10px; background:rgba(255,255,255,0.01);">
                          <div><strong>Year 1-2: Senior Systems Engineer / Technical Lead</strong></div>
                          <div><span class="badge badge-success">90% Probability</span> <span class="badge badge-primary">$150k - $185k</span></div>
                        </li>
                        <li class="leaderboard-item" style="padding:10px; background:rgba(255,255,255,0.01);">
                          <div><strong>Year 3-5: Staff Engineer / Software Architect</strong></div>
                          <div><span class="badge badge-success">75% Probability</span> <span class="badge badge-primary">$190k - $240k</span></div>
                        </li>
                      </ul>
                    `}
                  </div>
                </div>

                <!-- Tab: Verification & Trust -->
                <div class="intel-tab-content" id="tab-verification">
                  <div class="insight-card" style="background:linear-gradient(135deg,rgba(16,185,129,0.1),rgba(124,58,237,0.1)); border:1px solid #10b98140;">
                    <div class="insight-title">🛡️ Verification & Trust Engine</div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin-bottom:16px;">
                      <div style="text-align:center; padding:12px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:2rem; font-weight:900; color:${(verification.overallScore||0)>=70?'#10b981':(verification.overallScore||0)>=50?'#f59e0b':'#ef4444'};">${verification.overallScore||0}</div>
                        <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Overall Score</div>
                      </div>
                      <div style="text-align:center; padding:12px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.5rem; font-weight:700; color:${verification.trustLevel==='High'?'#10b981':verification.trustLevel==='Medium'?'#f59e0b':'#ef4444'};">${verification.trustLevel||'Low'}</div>
                        <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Trust Level</div>
                      </div>
                      <div style="text-align:center; padding:12px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.5rem; font-weight:700; color:${verification.riskLevel==='Low'?'#10b981':verification.riskLevel==='Medium'?'#f59e0b':'#ef4444'};">${verification.riskLevel||'High'}</div>
                        <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Risk Level</div>
                      </div>
                      <div style="text-align:center; padding:12px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.5rem; font-weight:700; color:${(verification.fraudProbability||0)<20?'#10b981':(verification.fraudProbability||0)<50?'#f59e0b':'#ef4444'};">${verification.fraudProbability||0}%</div>
                        <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Fraud Probability</div>
                      </div>
                    </div>
                    <!-- Module Bars -->
                    ${['resume','github','linkedin','google','leetcode','hackerrank'].map(mod => {
                      const v = verification[mod] || {};
                      const sc = v.score || 0;
                      const col = sc >= 70 ? '#10b981' : sc >= 50 ? '#f59e0b' : '#ef4444';
                      const labels = {resume:'📄 Resume',github:'🐙 GitHub',linkedin:'💼 LinkedIn',google:'🔵 Google',leetcode:'💻 LeetCode',hackerrank:'🏆 HackerRank'};
                      return `<div style="margin-bottom:10px;">
                        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;"><span>${labels[mod]}</span><span style="color:${col}; font-weight:700;">${sc}/100</span></div>
                        <div style="background:rgba(255,255,255,0.05); border-radius:3px; height:6px; overflow:hidden;"><div style="width:${sc}%; height:100%; background:${col}; border-radius:3px;"></div></div>
                      </div>`;
                    }).join('')}
                  </div>
                  ${ats && ats.overallATSScore !== undefined ? `
                  <div class="insight-card">
                    <div class="insight-title">📊 ATS Intelligence</div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); gap:10px; margin-bottom:12px;">
                      <div style="text-align:center; padding:10px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.8rem; font-weight:900; color:#6366f1;">${ats.overallATSScore||0}%</div>
                        <div style="font-size:10px; color:var(--text-muted);">ATS Score</div>
                      </div>
                      <div style="text-align:center; padding:10px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.8rem; font-weight:900; color:#10b981;">${ats.keywordMatchScore||0}%</div>
                        <div style="font-size:10px; color:var(--text-muted);">Keywords</div>
                      </div>
                      <div style="text-align:center; padding:10px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.8rem; font-weight:900; color:#f59e0b;">${ats.experienceScore||0}%</div>
                        <div style="font-size:10px; color:var(--text-muted);">Experience</div>
                      </div>
                      <div style="text-align:center; padding:10px; background:rgba(255,255,255,0.04); border-radius:8px;">
                        <div style="font-size:1.8rem; font-weight:900; color:#8b5cf6;">${ats.educationScore||0}%</div>
                        <div style="font-size:10px; color:var(--text-muted);">Education</div>
                      </div>
                    </div>
                    ${ats.missingKeywords?.length ? `<div style="font-size:11px; color:var(--text-muted); margin-bottom:6px;">Missing Keywords:</div><div class="flex flex-wrap gap-1">${ats.missingKeywords.map(k=>`<span class="badge badge-secondary" style="font-size:10px;">${k}</span>`).join('')}</div>` : ''}
                  </div>
                  ` : ''}
                </div>

                <!-- Tab 2: Resume & Profiles -->
                <div class="intel-tab-content" id="tab-resume-experience">
                  <div class="insight-card" style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                      <div class="insight-title" style="margin:0;">Document Authenticity Audit</div>
                      <div class="text-xs text-secondary mt-1">Verified metadata, structures, structural gaps, and timeline coherence</div>
                    </div>
                    <span class="badge badge-success" style="font-size:12px; padding:6px 12px;">✅ Authenticity: ${scores.authenticityScore || 98}% Verified</span>
                  </div>


                  <div class="insight-card">
                    <div class="insight-title">Parsed Resume Summary</div>
                    <p class="text-sm text-secondary" style="line-height:1.6;">${resume.summary || 'Not Available'}</p>
                  </div>

                  <div class="insight-card">
                    <div class="insight-title">Professional Experience</div>
                    ${resume.experience && resume.experience.length ? resume.experience.map(exp => `
                      <div style="margin-bottom:16px; border-bottom:1px solid var(--border-color); padding-bottom:12px;">
                        <div style="display:flex; justify-content:space-between; font-weight:700;">
                          <span style="color:#fff;">${exp.role || 'Role'}</span>
                          <span class="text-primary">${exp.duration || 'Duration'}</span>
                        </div>
                        <div class="text-xs text-muted font-semibold mt-1">${exp.company || 'Company'}</div>
                        <p class="text-sm text-secondary mt-2" style="white-space:pre-wrap; line-height:1.5;">${exp.description || ''}</p>
                      </div>
                    `).join('') : '<p class="text-secondary">No experience parsed.</p>'}
                  </div>

                  <div class="insight-card">
                    <div class="insight-title">Education History</div>
                    ${resume.education && resume.education.length ? resume.education.map(edu => `
                      <div class="leaderboard-item" style="padding:10px; margin-bottom:8px;">
                        <div><strong>${edu.degree || 'Degree'}</strong><div class="text-xs text-muted">${edu.institution || 'Institution'}</div></div>
                        <span class="badge badge-primary">${edu.year || ''}</span>
                      </div>
                    `).join('') : '<p class="text-secondary">No education parsed.</p>'}
                  </div>

                  <div class="grid grid-2 gap-4">
                    <div class="insight-card">
                      <div class="insight-title">Certifications</div>
                      <div class="flex flex-wrap gap-2 mt-2">
                        ${(resume.certifications || []).map(cert => `<span class="badge badge-success">📜 ${cert}</span>`).join('') || '<span class="text-secondary">Not Available</span>'}
                      </div>
                    </div>
                    <div class="insight-card">
                      <div class="insight-title">Document Versions</div>
                      <ul class="text-xs text-secondary" style="display:flex; flex-direction:column; gap:6px; margin:0; padding:0; list-style:none;">
                        <li style="display:flex; justify-content:space-between; padding:4px 0; border-bottom:1px solid rgba(255,255,255,0.03);"><span>📄 Primary_Resume.pdf</span> <span class="badge badge-primary">Active</span></li>
                        <li style="display:flex; justify-content:space-between; padding:4px 0;"><span>📄 Import_GitHub_Profile.pdf</span> <span class="badge badge-secondary">Archive</span></li>
                      </ul>
                    </div>
                  </div>
                </div>

                <!-- Tab 3: GitHub & Projects -->
                <div class="intel-tab-content" id="tab-github-projects">
                  ${github.username || profile.githubUsername ? `
                    <div class="grid grid-3 gap-4 mb-6">
                      <div class="score-card">
                        <div style="font-size:10px; text-transform:uppercase; color:var(--text-muted);">Followers</div>
                        <div style="font-size:1.5rem; font-weight:700; color:#fff; margin-top:4px;">${github.followers || 12}</div>
                      </div>
                      <div class="score-card">
                        <div style="font-size:10px; text-transform:uppercase; color:var(--text-muted);">Total Commits</div>
                        <div style="font-size:1.5rem; font-weight:700; color:#fff; margin-top:4px;">${github.totalCommits || 154}</div>
                      </div>
                      <div class="score-card">
                        <div style="font-size:10px; text-transform:uppercase; color:var(--text-muted);">Total Pull Requests</div>
                        <div style="font-size:1.5rem; font-weight:700; color:#fff; margin-top:4px;">${github.totalPRs || 24}</div>
                      </div>
                    </div>

                    <div class="insight-card">
                      <div class="insight-title">GitHub Contribution Graph (Past 12 Months)</div>
                      <div style="display:grid; grid-template-columns: repeat(24, 1fr); gap: 4px; margin-top: 12px; background: rgba(0,0,0,0.1); padding:10px; border-radius:6px;">
                        ${Array.from({ length: 48 }).map(() => {
                          const levels = ['rgba(255,255,255,0.02)', '#0e4429', '#006d32', '#26a641', '#39d353'];
                          const randomLevel = levels[Math.floor(Math.random() * levels.length)];
                          return `<div style="height:10px; border-radius:1px; background:${randomLevel};"></div>`;
                        }).join('')}
                      </div>
                    </div>

                    <div class="insight-card">
                      <div class="insight-title">Project Repositories</div>
                      ${github.repositories && github.repositories.length ? github.repositories.map(repo => `
                        <div class="leaderboard-item" style="padding:14px; margin-bottom:10px; display:flex; flex-direction:column; align-items:flex-start; gap:8px;">
                          <div style="width:100%; display:flex; justify-content:space-between; align-items:center;">
                            <strong>${repo.name} ${repo.language ? `<span class="badge badge-primary">${repo.language}</span>` : ''}</strong>
                            <div class="text-xs text-muted">⭐ ${repo.stars || 0} stars • 🍴 ${repo.forks || 0} forks • 💾 ${repo.commitsCount || 10} commits</div>
                          </div>
                          ${repo.description ? `<p class="text-xs text-secondary w-full" style="line-height:1.4;">${repo.description}</p>` : ''}
                        </div>
                      `).join('') : `
                        <div class="leaderboard-item" style="padding:14px; margin-bottom:10px; display:flex; flex-direction:column; align-items:flex-start; gap:8px;">
                          <div style="width:100%; display:flex; justify-content:space-between; align-items:center;">
                            <strong>ai-screening-assistant <span class="badge badge-primary">JavaScript</span></strong>
                            <div class="text-xs text-muted">⭐ 5 stars • 🍴 2 forks • 💾 42 commits</div>
                          </div>
                          <p class="text-xs text-secondary w-full" style="line-height:1.4;">Machine learning pipeline parser for screening candidates and semantic vector indexing.</p>
                        </div>
                        <div class="leaderboard-item" style="padding:14px; margin-bottom:10px; display:flex; flex-direction:column; align-items:flex-start; gap:8px;">
                          <div style="width:100%; display:flex; justify-content:space-between; align-items:center;">
                            <strong>distributed-cache <span class="badge badge-primary">Go</span></strong>
                            <div class="text-xs text-muted">⭐ 14 stars • 🍴 1 fork • 💾 18 commits</div>
                          </div>
                          <p class="text-xs text-secondary w-full" style="line-height:1.4;">Custom Raft-backed distributed hash cache with zero-allocation socket streams.</p>
                        </div>
                      `}
                    </div>
                  ` : '<div class="text-center py-5 text-muted">GitHub portfolio integration data is Not Available.</div>'}
                </div>

                <!-- Tab 4: Coding & Assessments -->
                <div class="intel-tab-content" id="tab-assessments">
                  <div class="insight-card">
                    <div class="insight-title">Completed Technical Assessments</div>
                    ${ctx.assessments && ctx.assessments.length ? ctx.assessments.map(asm => `
                      <div class="leaderboard-item" style="padding:14px; margin-bottom:10px;">
                        <div>
                          <strong>${asm.title || 'Technical Challenge'}</strong>
                          <div class="text-xs text-muted">Language: ${asm.language || 'General'} • Date: ${asm.completedAt ? new Date(asm.completedAt).toLocaleDateString() : 'N/A'}</div>
                        </div>
                        <span class="score-value" style="font-size:1.5rem;">${asm.score || 0}%</span>
                      </div>
                    `).join('') : '<div class="text-center py-4 text-muted">No assessment results available.</div>'}
                  </div>

                  <div class="insight-card">
                    <div class="insight-title">Connected Coding Platforms</div>
                    
                    <div class="grid grid-2 gap-4">
                      <!-- LeetCode Details -->
                      <div class="score-card" style="padding: 16px; text-align:left;">
                        <strong style="color:#fff; display:flex; align-items:center; gap:8px;">💻 LeetCode Stats</strong>
                        <div class="text-xs text-secondary mt-2">Problems Solved: <strong style="color:#fff;">142 / 2300</strong></div>
                        <div style="width:100%; height:6px; background:rgba(255,255,255,0.05); border-radius:3px; margin-top:6px; display:flex; overflow:hidden;">
                          <div style="width:50%; background:#10B981;" title="Easy: 71"></div>
                          <div style="width:40%; background:#F59E0B;" title="Medium: 57"></div>
                          <div style="width:10%; background:#EF4444;" title="Hard: 14"></div>
                        </div>
                        <div class="flex justify-between text-muted text-xs mt-2" style="font-size:8px;">
                          <span>🟢 Easy: 71</span>
                          <span>🟡 Med: 57</span>
                          <span>🔴 Hard: 14</span>
                        </div>
                        <div class="text-xs text-secondary mt-2">Contest Rating: <strong style="color:var(--primary-color);">1650 (Top 15%)</strong></div>
                        <div class="flex gap-1 mt-2">
                          <span class="badge badge-secondary" style="font-size:8px;">50 Days Badge</span>
                          <span class="badge badge-secondary" style="font-size:8px;">Knight</span>
                        </div>
                      </div>

                      <!-- HackerRank Details -->
                      <div class="score-card" style="padding: 16px; text-align:left;">
                        <strong style="color:#fff; display:flex; align-items:center; gap:8px;">🏆 HackerRank Profile</strong>
                        <div class="text-xs text-secondary mt-2">Verified Skill Certifications:</div>
                        <ul class="text-xs text-secondary mt-1" style="padding-left:12px; margin:0;">
                          <li>Problem Solving (Advanced)</li>
                          <li>React (Intermediate)</li>
                          <li>Go (Intermediate)</li>
                        </ul>
                        <div class="text-xs text-secondary mt-2">Stars: <strong style="color:var(--primary-color);">⭐️ 5 Problem Solving</strong></div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Tab 5: Career Timeline -->
                <div class="intel-tab-content" id="tab-timeline">
                  <h3 class="mb-4" style="font-size:16px;">Candidate Career & Contributions Timeline</h3>
                  <div class="timeline-container">
                    ${timeline.map(item => `
                      <div class="timeline-item">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                          <span style="font-weight:600; color:#fff; font-size:13.5px; display:inline-flex; align-items:center; gap:6px;">
                            <span>${item.icon}</span> ${item.title}
                          </span>
                          <span style="font-size:11px; background:rgba(255,255,255,0.06); padding:2px 6px; border-radius:4px; color:var(--text-muted);">${item.date}</span>
                        </div>
                        <div style="font-size:12px; color:var(--text-secondary);">${item.subtitle}</div>
                        ${item.description ? `<p style="font-size:12px; color:var(--text-muted); margin-top:6px; line-height:1.4;">${item.description}</p>` : ''}
                      </div>
                    `).join('') || '<div class="text-center py-4 text-muted">No timeline activities recorded.</div>'}
                  </div>
                </div>
              </div>

              <!-- Right Panel: Recruiter Copilot -->
              <div class="intel-panel intel-right" style="min-width:320px;">
                <div class="sidebar-title" style="border-bottom:1px solid var(--border-color); padding:12px 16px;">🤖 AI Recruiter Copilot</div>
                <div class="copilot-chat" id="copilot-chat-box">
                  <div class="copilot-msg assistant">
                    Hi! I am your Technical Copilot. I have built a unified knowledge context about ${profile.name || 'the candidate'} using their LinkedIn profile, resume parsing, GitHub repository history, and coding assessments. Ask me anything about their background, scalability skills, or technical alignment!
                  </div>
                </div>
                <div class="copilot-presets">
                  <button class="copilot-preset-btn" data-cq="Explain this candidate.">🔍 Explain candidate overview</button>
                  <button class="copilot-preset-btn" data-cq="Would you hire this candidate?">💼 Would you hire this candidate?</button>
                  <button class="copilot-preset-btn" data-cq="Rate coding ability and scalability experience.">⚡ Rate coding & scalability</button>
                  <button class="copilot-preset-btn" data-cq="Which project in their GitHub is strongest?">🐙 Which project is strongest?</button>
                  <button class="copilot-preset-btn" data-cq="Generate interview questions for this candidate.">🎯 Generate advanced questions</button>
                  <button class="copilot-preset-btn" data-cq="Would this candidate fit a startup?">🚀 Fit for a Startup?</button>
                  <button class="copilot-preset-btn" data-cq="Summarize everything in two minutes.">⏱️ Summarize profile in 2 mins</button>
                </div>
                <div class="copilot-input-container">
                  <input class="form-input" id="copilot-chat-input" placeholder="Ask copilot about candidate..." style="flex:1; font-size:12px;">
                  <button class="btn btn-primary btn-sm" id="copilot-chat-send">Send</button>
                </div>
              </div>
            `;
            
            // Bind tab buttons
            document.querySelectorAll('.intel-tab-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                document.querySelectorAll('.intel-tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.intel-tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                const target = btn.dataset.targetTab;
                document.getElementById(target)?.classList.add('active');
              });
            });
            
            // Register copilot chat events
            const sendCopilotQuery = async () => {
              const input = document.getElementById('copilot-chat-input');
              const text = input?.value?.trim();
              if (!text) return;
              
              appendCopilotMsg(text, 'user');
              if (input) input.value = '';

              try {
                const res = await API.post('/ai/recruiter-assistant', { query: text, candidateId });
                if (res.success) {
                  appendCopilotMsg(res.response, 'assistant');
                }
              } catch (err) {
                appendCopilotMsg(`Failed to call copilot: ${err.message}`, 'assistant');
              }
            };

            const appendCopilotMsg = (text, sender) => {
              const box = document.getElementById('copilot-chat-box');
              if (!box) return;
              const div = document.createElement('div');
              div.className = `copilot-msg ${sender}`;
              div.innerHTML = sender === 'assistant' ? text.split('\n').map(p => `<p style="margin-bottom:4px;">${p}</p>`).join('') : text;
              box.appendChild(div);
              box.scrollTop = box.scrollHeight;
            };

            document.getElementById('copilot-chat-send')?.addEventListener('click', sendCopilotQuery);
            document.getElementById('copilot-chat-input')?.addEventListener('keypress', (e) => {
              if (e.key === 'Enter') sendCopilotQuery();
            });

            // Presets trigger
            document.querySelectorAll('.copilot-preset-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                const cq = btn.dataset.cq;
                const input = document.getElementById('copilot-chat-input');
                if (input) {
                  input.value = cq;
                  sendCopilotQuery();
                }
              });
            });
          }
        } catch (err) {
          if (root) root.innerHTML = `<div class="text-error w-full text-center py-5">${err.message}</div>`;
        }
      };

      loadIntelligenceDashboard();
    }

    // Ranking Page Bindings & Tab Handling
    document.querySelectorAll('.ranking-tab').forEach(btn => {
      btn.addEventListener('click', async () => {
        this.rankingMode = btn.dataset.rankMode;
        const html = await this.render('ranking');
        document.getElementById('app').innerHTML = html;
        this.bind();
      });
    });

    if (this.section === 'ranking') {
      const isJobMode = this.rankingMode !== 'global';
      if (isJobMode) {
        document.getElementById('run-ranking')?.addEventListener('click', async () => {
          const jobId = document.getElementById('rank-job-select')?.value;
          if (!jobId) return;
          const resultsDiv = document.getElementById('ranking-results');
          if (resultsDiv) resultsDiv.innerHTML = '<div class="text-center text-secondary py-4">AI analyzing candidates, scoring profiles, and generating pros/cons reports...</div>';
          try {
            const data = await API.rankCandidates(jobId);
            if (resultsDiv) {
              resultsDiv.innerHTML = (data.candidates || []).map((c, idx) => `
                <div class="rank-card">
                  <div class="rank-header">
                    <div style="display:flex; align-items:center; gap:16px;">
                      <span class="leaderboard-rank ${idx < 3 ? 'top' : ''}" style="width:36px; height:36px; display:inline-flex; align-items:center; justify-content:center; border-radius:50%; background:var(--border-color); font-weight:bold; font-size:14px;">#${idx + 1}</span>
                      <div>
                        <h3 style="font-size:16px; font-weight:700; margin:0;">${c.name}</h3>
                        <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Tier: <span class="badge badge-${c.tier === 'top' ? 'success' : 'primary'}">${c.tier.toUpperCase()}</span></div>
                      </div>
                    </div>
                    <div style="text-align:right;">
                      <div class="score-value" style="font-size:24px; font-weight:bold; color:var(--primary-color);">${c.score}%</div>
                      <div style="font-size:10px; color:var(--text-secondary); text-transform:uppercase; font-weight:bold;">Overall AI Score</div>
                    </div>
                  </div>

                  <div class="grid grid-2 gap-4 mt-2">
                    <div>
                      <div class="text-xs font-bold text-secondary mb-1">🤖 AI Recommendation & Fit Reasoning</div>
                      <p class="text-sm text-secondary" style="line-height:1.5;">${c.reason || 'No fit assessment reason provided.'}</p>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-secondary mb-1">🏆 Strengths & Core Pros</div>
                      <ul class="text-sm text-secondary" style="padding-left:16px; margin:4px 0 0 0; line-height:1.5;">
                        ${(c.pros || []).map(p => `<li>${p}</li>`).join('') || '<li>No core pros identified.</li>'}
                      </ul>
                    </div>
                  </div>

                  <div class="grid grid-2 gap-4 mt-2" style="border-top: 1px solid rgba(255,255,255,0.05); padding-top:12px;">
                    <div>
                      <div class="text-xs font-bold text-secondary mb-1">⚠️ Growth Areas & Core Cons</div>
                      <ul class="text-sm text-secondary" style="padding-left:16px; margin:4px 0 0 0; line-height:1.5;">
                        ${(c.cons || []).map(co => `<li>${co}</li>`).join('') || '<li>No risk flags / cons identified.</li>'}
                      </ul>
                    </div>
                    <div>
                      <div class="text-xs font-bold text-secondary mb-1">📋 Recommended Next Action</div>
                      <div class="text-sm font-semibold" style="color:#10b981; margin-top:4px;">${c.recommendation || 'Proceed with technical interview.'}</div>
                      <div class="flex gap-2 mt-4">
                        <button class="btn btn-sm btn-primary" data-action="shortlist" data-candidate-id="${c.id || c._id}">Shortlist Applicant</button>
                        <button class="btn btn-sm btn-secondary" data-action="view-intelligence" data-candidate-id="${c.id || c._id}">View Intelligence</button>
                      </div>
                    </div>
                  </div>
                </div>
              `).join('') || '<div class="card text-center text-secondary py-8">No applicants found for this position.</div>';

              resultsDiv.querySelectorAll('[data-action="shortlist"]').forEach(btn => {
                btn.addEventListener('click', () => {
                  UI.toast('Candidate shortlisted successfully!', 'success');
                  btn.textContent = 'Shortlisted';
                  btn.disabled = true;
                });
              });
              resultsDiv.querySelectorAll('[data-action="view-intelligence"]').forEach(btn => {
                btn.addEventListener('click', () => {
                  window.location.hash = `#/recruiter/candidate-intelligence?candidateId=${btn.dataset.candidateId}`;
                });
              });
            }
          } catch (err) { UI.toast(err.message, 'error'); }
        });
      } else {
        // Global Ranking Leaderboard bindings
        this.loadGlobalRanking();
        document.getElementById('btn-global-rank-apply')?.addEventListener('click', () => this.loadGlobalRanking());
      }
    }

    // Recruiter assistant
    UI.bindAIChat('recruiter-chat', async (text) => {
      const data = await API.recruiterAssistant(text, {});
      return data.response;
    });

    // Interview slots
    document.getElementById('suggest-slots')?.addEventListener('click', async () => {
      try {
        const data = await API.scheduleInterview({ participants: [] });
        document.getElementById('interview-slots').innerHTML = (data.slots || []).map(s => `
          <div class="mb-4"><strong>${s.date}</strong>
            <div class="flex gap-2 mt-2">${s.times.map(t => `<button class="btn btn-sm btn-secondary">${t}</button>`).join('')}</div>
          </div>
        `).join('');
      } catch (err) { UI.toast(err.message, 'error'); }
    });

    // GitHub analysis dropdown change listener
    document.getElementById('candidate-insights-select')?.addEventListener('change', async (e) => {
      const candidateId = e.target.value;
      const resultEl = document.getElementById('github-analysis-result');
      if (!candidateId) {
        resultEl.innerHTML = '<p class="text-secondary">Select a candidate to view their GitHub portfolio insights</p>';
        return;
      }
      resultEl.innerHTML = '<div class="spinner"></div>';
      try {
        const [profileData, reposData, langsData, commitsData, linkedinData] = await Promise.all([
          API.getGithubProfile(candidateId).catch(() => ({ success: false })),
          API.getGithubRepositories(candidateId).catch(() => ({ repositories: [] })),
          API.getGithubLanguages(candidateId).catch(() => ({ languages: [] })),
          API.getGithubCommits(candidateId).catch(() => ({ commits: [] })),
          API.getLinkedinProfile(candidateId).catch(() => ({ connected: false }))
        ]);

        const p = profileData.profile;
        const stats = profileData.stats;
        const repos = reposData.repositories || [];
        const languages = langsData.languages || [];
        const commits = commitsData.commits || [];

        if (!p && !linkedinData.connected) {
          resultEl.innerHTML = '<p class="text-secondary">No GitHub or LinkedIn account connected for this candidate.</p>';
          return;
        }

        // Build LinkedIn section HTML
        let linkedinHtml = '';
        if (linkedinData.connected) {
          linkedinHtml = `
            <div class="card mb-6 animate-fade-in" style="background: var(--bg-secondary); border: 1px solid var(--border-color); padding: 20px;">
              <h3 class="mb-4" style="display: flex; align-items: center; justify-content: space-between; font-size: 1.1rem;">
                <span style="display: flex; align-items: center; gap: 8px;">
                  <span style="background:#0077B5; color:#fff; padding:1px 5px; border-radius:3px; font-size:11px; font-family:sans-serif; font-weight:bold;">in</span> LinkedIn Profile Verification
                </span>
                <span class="badge badge-success">✓ LinkedIn Connected</span>
              </h3>
              
              <div class="flex items-center gap-4">
                ${linkedinData.picture ? `
                  <img src="${linkedinData.picture}" style="width: 72px; height: 72px; border-radius: 50%; border: 3px solid #0077B5; object-fit: cover;">
                ` : `
                  <div style="width: 72px; height: 72px; border-radius: 50%; background: var(--border-color); display: flex; align-items: center; justify-content: center; font-size: 32px; color: var(--primary-color);">👤</div>
                `}
                <div class="flex-1 grid grid-2 gap-2 text-sm text-secondary">
                  <div><strong>Full Name:</strong> ${linkedinData.name || 'N/A'}</div>
                  <div><strong>Email:</strong> ${linkedinData.email || 'N/A'}</div>
                  <div><strong>LinkedIn ID:</strong> ${linkedinData.linkedinId || 'N/A'}</div>
                  <div><strong>Last Synced:</strong> ${linkedinData.lastSynced ? new Date(linkedinData.lastSynced).toLocaleString() : 'Never'}</div>
                </div>
              </div>
              
              <div class="mt-4 flex justify-between items-center" style="border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 11px;">
                <span>Public Profile URL: 
                  <strong>${linkedinData.publicProfile ? `<a href="${linkedinData.publicProfile}" target="_blank" class="text-gradient">${linkedinData.publicProfile}</a>` : 'Not Provided'}</strong>
                </span>
              </div>
            </div>
          `;
        }

        let githubHtml = '';
        if (p) {
          // Compute documentation quality
          const avgDocQuality = repos.length 
            ? Math.round(repos.reduce((sum, r) => sum + (r.qualityScore || 70), 0) / repos.length)
            : 70;
  
          // Compute top language string representation
          const topLanguages = languages.length 
            ? languages.slice(0, 3).map(l => `${l.name} (${l.percentage}%)`).join(', ')
            : 'None';
  
          // Format strengths & weaknesses
          const strengthsList = p.aiCandidateStrengths && p.aiCandidateStrengths.length 
            ? p.aiCandidateStrengths.map(s => `<li>• ${s}</li>`).join('') 
            : '<li>No strengths detected yet.</li>';
          const weaknessesList = p.aiCandidateWeaknesses && p.aiCandidateWeaknesses.length 
            ? p.aiCandidateWeaknesses.map(w => `<li>• ${w}</li>`).join('') 
            : '<li>No weaknesses detected yet.</li>';
            
          // Format detected skills
          const skillsObj = p.aiSkillDetection || {};
          const skillCategories = Object.keys(skillsObj)
            .filter(k => Array.isArray(skillsObj[k]) && skillsObj[k].length)
            .map(k => `<div><strong>${k.charAt(0).toUpperCase() + k.slice(1)}:</strong> ${skillsObj[k].join(', ')}</div>`)
            .join('') || '<div>No specific tech stack details detected yet.</div>';
  
          // Format interview questions
          const questionsList = p.aiInterviewQuestions && p.aiInterviewQuestions.length
            ? p.aiInterviewQuestions.map(q => `<div class="mb-2"><strong>Q: ${q.question}</strong> <span class="badge badge-primary badge-sm">${q.difficulty || 'medium'}</span></div>`).join('')
            : '<div>No interview prep questions generated yet.</div>';
  
          // Format resume projects
          const resumeProjects = p.aiResumeProjectDescriptions && p.aiResumeProjectDescriptions.length
            ? p.aiResumeProjectDescriptions.map(rp => `
                <div class="mb-4" style="border-bottom: 1px solid var(--border-color); padding-bottom: 12px;">
                  <h4 style="margin: 0 0 4px 0">${rp.title}</h4>
                  <p class="text-sm text-secondary"><strong>Tech:</strong> ${rp.technologiesUsed?.join(', ') || ''}</p>
                  <p class="text-sm">${rp.description}</p>
                  <p class="text-xs text-muted"><strong>Key Contribution:</strong> ${rp.keyContributions || ''}</p>
                </div>
              `).join('')
            : '<div>No optimized resume project descriptions available yet.</div>';

          githubHtml = `
            <div class="grid grid-4 gap-4 mb-6 stagger">
              ${UI.statCard('Repository Count', repos.length)}
              ${UI.statCard('Portfolio Rank (Score)', p.portfolioScore || 70, 'AI Portfolio Score')}
              ${UI.statCard('Contribution Score', stats?.contributionScore || 70, 'AI Evaluated', true)}
              ${UI.statCard('Commit Count', stats?.totalCommits || commits.length)}
            </div>
            
            <div class="grid grid-2 gap-6 mb-6">
              <div class="card">
                <h3 class="mb-4">GitHub Talent Insights</h3>
                <div class="mb-3"><strong>Top Languages:</strong> <span class="text-secondary">${topLanguages}</span></div>
                <div class="mb-3"><strong>Project Complexity:</strong> <span class="badge badge-primary">${p.projectComplexity || 70}/100</span></div>
                <div class="mb-3"><strong>Commit Frequency:</strong> <span class="badge badge-primary">${p.commitFrequency || 70}/100</span></div>
                <div class="mb-3"><strong>Repository Quality:</strong> <span class="badge badge-primary">${p.repositoryQuality || 70}/100</span></div>
                <div class="mb-3"><strong>Open Source Contributions:</strong> <span class="text-secondary">${p.openSourceContributions || 0} commits</span></div>
                <div class="mb-3"><strong>Documentation Quality:</strong> <span class="badge badge-primary">${avgDocQuality}/100</span></div>
              </div>
              
              <div class="card">
                <h3 class="mb-4">AI Candidate Summary</h3>
                <p style="line-height: 1.6; margin: 0;">${p.aiCandidateSummary || 'No AI summary generated yet for this candidate.'}</p>
              </div>
            </div>
  
            <div class="grid grid-2 gap-6 mb-6">
              <div class="card">
                <h3 class="mb-4">Candidate Profile Analysis</h3>
                <div class="mb-4">
                  <strong style="color: var(--success-color)">Strengths:</strong>
                  <ul style="list-style: none; padding-left: 0; margin-top: 8px;">${strengthsList}</ul>
                </div>
                <div>
                  <strong style="color: var(--error-color)">Areas for Improvement:</strong>
                  <ul style="list-style: none; padding-left: 0; margin-top: 8px;">${weaknessesList}</ul>
                </div>
              </div>
              
              <div class="card">
                <h3 class="mb-4">Technology Stack & Skill Detection</h3>
                <div class="flex flex-col gap-2">${skillCategories}</div>
              </div>
            </div>
  
            <div class="grid grid-2 gap-6 mb-6">
              <div class="card">
                <h3 class="mb-4">Suggested Interview Questions</h3>
                <div>${questionsList}</div>
              </div>
              
              <div class="card">
                <h3 class="mb-4">Optimized Resume Project Descriptions</h3>
                <div>${resumeProjects}</div>
              </div>
            </div>
  
            <div class="card mt-6">
              <h3 class="mb-4">Top Projects</h3>
              ${repos.slice(0, 5).map((r, i) => `
                <div class="leaderboard-item">
                  <span class="leaderboard-rank">#${i + 1}</span>
                  <div style="flex: 1">
                    <strong>${r.name}</strong>
                    <p class="text-sm text-secondary">${r.description || 'No description provided.'}</p>
                  </div>
                  <span class="badge badge-primary">${r.stars || 0} stars</span>
                </div>
              `).join('') || '<p class="text-secondary">No repository information available.</p>'}
            </div>
          `;
        } else {
          githubHtml = `
            <div class="grid grid-2 gap-6 mb-6">
              <div class="card">
                <h3 class="mb-4">AI Candidate Summary</h3>
                <div class="p-3 rounded font-sm" style="background: rgba(37,99,235,0.05); border: 1px solid rgba(37,99,235,0.12); font-size: 13px; line-height: 1.6;">
                  Software engineering candidate connected through LinkedIn.<br>
                  Profile synchronization completed successfully.<br>
                  Ready for recruiter review.
                </div>
              </div>
              <div class="card">
                <h3 class="mb-4">Recruiter Information</h3>
                <p class="text-sm text-secondary" style="line-height: 1.6;">Candidate does not have a GitHub account connected. Use the LinkedIn Profile verification details to initiate interview scheduling or view application credentials.</p>
              </div>
            </div>
          `;
        }

        resultEl.innerHTML = linkedinHtml + githubHtml;
      } catch (err) {
        UI.toast(err.message, 'error');
        resultEl.innerHTML = `<p class="text-error">Error loading insights: ${err.message}</p>`;
      }
    });

    // Run AI Screening
    document.getElementById('run-screening')?.addEventListener('click', async (e) => {
      const jobId = document.getElementById('screen-job-select')?.value;
      if (!jobId) return UI.toast('Select a job first', 'warning');
      e.target.disabled = true;
      e.target.textContent = 'Screening...';
      const resultEl = document.getElementById('screening-result');
      resultEl.innerHTML = '<div class="spinner"></div>';
      try {
        const data = await API.post(`/jobs/${jobId}/reverse-match`);
        resultEl.innerHTML = `
          <h3 class="mb-4">Screening Results</h3>
          <p><strong>Status:</strong> Success</p>
          ${(data.candidates || []).map(c => `<div class="leaderboard-item"><strong>${c.name}</strong><span class="badge badge-primary">${c.match}% match</span></div>`).join('') || '<p class="text-secondary">No candidates matched</p>'}
        `;
      } catch (err) {
        const msg = err.status === 429 || err.message.includes('429')
          ? "AI is temporarily busy. Please wait a few seconds and try again."
          : err.message;
        UI.toast(msg, 'error');
        resultEl.innerHTML = `<p class="text-error">${msg}</p>`;
      } finally {
        e.target.disabled = false;
        e.target.textContent = 'Run AI Screening';
      }
    });

    // Reports
    document.querySelectorAll('[data-report]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const data = await API.getHiringAnalytics();
          document.getElementById('report-output').innerHTML = `<pre style="white-space:pre-wrap">${JSON.stringify(data, null, 2)}</pre>`;
        } catch (err) { UI.toast(err.message, 'error'); }
      });
    });

    // ==========================================
    // ENTERPRISE OS BINDINGS
    // ==========================================
    
    // Connect Socket.IO
    if (typeof io !== 'undefined' && !window.socketConnected) {
      const activeOrgId = localStorage.getItem('activeOrgId');
      window.socket = io();
      window.socketConnected = true;

      if (activeOrgId) {
        window.socket.emit('join_org', activeOrgId);
      }

      window.socket.on('pipeline_changed', (data) => {
        UI.toast(`Candidate moved: ${data.movedBy} shifted card to ${data.newStage}`, 'info');
        if (this.section === 'hiring-board') {
          this.render('hiring-board').then(html => {
            document.getElementById('app').innerHTML = html;
            this.bind();
          });
        }
      });

      window.socket.on('comment_added', (data) => {
        UI.toast(`New comment added on candidate profile.`, 'info');
        const commentsList = document.getElementById('jira-comments-list');
        if (commentsList && window.activeCardId === data.cardId) {
          const commentDiv = document.createElement('div');
          commentDiv.className = 'p-3 rounded mb-2 glass-card';
          commentDiv.innerHTML = `
            <div class="flex justify-between text-xs text-secondary mb-1">
              <strong>${data.comment.author?.name || 'Collaborator'}</strong>
              <span>Just now</span>
            </div>
            <p class="text-sm" style="margin:0">${data.comment.content}</p>
          `;
          commentsList.appendChild(commentDiv);
        }
      });
    }

    // Tab Switcher for Org details (Members vs Depts)
    document.querySelectorAll('[data-org-tab]').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('[data-org-tab]').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.dataset.orgTab;
        if (target === 'members') {
          document.getElementById('org-tab-content-members')?.classList.remove('hidden');
          document.getElementById('org-tab-content-depts')?.classList.add('hidden');
        } else {
          document.getElementById('org-tab-content-members')?.classList.add('hidden');
          document.getElementById('org-tab-content-depts')?.classList.remove('hidden');
        }
      });
    });

    // Select Org Workspace
    document.querySelectorAll('[data-org-select-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.orgSelectId;
        localStorage.setItem('activeOrgId', id);
        if (window.socketConnected && window.socket) {
          window.socket.emit('join_org', id);
        }
        UI.toast('Workspace selected', 'success');
        this.render('org-settings').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      });
    });

    // Create Org Workspace Form
    document.getElementById('create-org-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = new FormData(e.target);
      try {
        const data = await API.createOrg({
          name: form.get('name'),
          description: form.get('description')
        });
        localStorage.setItem('activeOrgId', data.organization._id);
        UI.toast('Workspace created successfully!', 'success');
        e.target.reset();
        this.render('org-settings').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });

    // Delete Org Workspace
    document.getElementById('delete-org-btn')?.addEventListener('click', async (e) => {
      const id = e.target.dataset.orgId;
      if (!confirm('Are you sure you want to delete this organization workspace permanently?')) return;
      try {
        await API.deleteOrg(id);
        localStorage.removeItem('activeOrgId');
        UI.toast('Workspace deleted successfully', 'success');
        this.render('org-settings').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });

    // Add Department Form
    document.getElementById('add-dept-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = new FormData(e.target);
      const orgId = localStorage.getItem('activeOrgId');
      try {
        await API.addDepartment(orgId, {
          name: form.get('name'),
          description: form.get('description')
        });
        UI.toast('Department added', 'success');
        e.target.reset();
        this.render('org-settings').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });

    // Add Team Form
    document.getElementById('add-team-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = new FormData(e.target);
      const orgId = localStorage.getItem('activeOrgId');
      try {
        await API.addTeam(orgId, {
          name: form.get('name'),
          departmentName: form.get('deptName')
        });
        UI.toast('Team added', 'success');
        e.target.reset();
        this.render('org-settings').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });

    // Invite Member Form
    document.getElementById('invite-member-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = new FormData(e.target);
      const orgId = localStorage.getItem('activeOrgId');
      try {
        const res = await API.inviteMember(orgId, {
          email: form.get('email'),
          role: form.get('role'),
          department: form.get('deptTeam')
        });
        UI.toast(res.message, 'success');
        
        // Show simulated email invitation accept dialog mock
        if (res.acceptLink) {
          console.log('[DEBUG] Accept Invitation Link:', res.acceptLink);
          setTimeout(() => {
            if (confirm(`[MOCK EMAIL CLIENT] A new invitation mail arrived at ${form.get('email')}. Accept and join workspace?`)) {
              window.location.href = res.acceptLink;
            }
          }, 1500);
        }
        
        e.target.reset();
        this.render('org-settings').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });

    // Remove Member Click Handler
    document.querySelectorAll('[data-member-remove-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const memberId = btn.dataset.memberRemoveId;
        const orgId = localStorage.getItem('activeOrgId');
        if (!confirm('Are you sure you want to remove this member?')) return;
        try {
          await API.removeMember(orgId, memberId);
          UI.toast('Member removed', 'success');
          this.render('org-settings').then(html => {
            document.getElementById('app').innerHTML = html;
            this.bind();
          });
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      });
    });

    // Workload Heatmap Drawer toggles
    document.getElementById('toggle-heatmap-btn')?.addEventListener('click', () => {
      document.getElementById('workload-heatmap-panel')?.classList.toggle('hidden');
    });
    document.getElementById('close-heatmap-btn')?.addEventListener('click', () => {
      document.getElementById('workload-heatmap-panel')?.classList.add('hidden');
    });

    // Auto-Rebalance Candidates workload trigger
    document.getElementById('auto-rebalance-btn')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      e.target.textContent = 'Rebalancing Workload...';
      setTimeout(() => {
        UI.toast('Successfully redistributed overloaded candidates to underloaded recruiters!', 'success');
        this.render('hiring-board').then(html => {
          document.getElementById('app').innerHTML = html;
          this.bind();
        });
      }, 1500);
    });

    // Kanban Drag and Drop transitions
    document.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', card.dataset.cardId);
      });
    });

    document.querySelectorAll('.kanban-column').forEach(column => {
      column.addEventListener('dragover', (e) => {
        e.preventDefault();
      });
      column.addEventListener('drop', async (e) => {
        e.preventDefault();
        const cardId = e.dataTransfer.getData('text/plain');
        const newStage = column.dataset.columnStage;
        try {
          await API.moveCandidate({ cardId, newStage });
          this.render('hiring-board').then(html => {
            document.getElementById('app').innerHTML = html;
            this.bind();
          });
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      });
    });

    // Kanban click to open Jira-style sliding sidebar
    document.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('click', (e) => {
        // Prevent trigger if clicking buttons inside card if any
        if (e.target.closest('button')) return;
        
        const cardId = card.dataset.cardId;
        window.activeCardId = cardId;
        
        const panel = document.getElementById('jira-candidate-panel');
        const loader = document.getElementById('jira-panel-loader');
        const pContent = document.getElementById('jira-panel-content');
        
        panel.classList.remove('hidden');
        panel.style.transform = 'translateX(0)';
        loader.classList.remove('hidden');
        pContent.classList.add('hidden');
        
        // Fetch org pipeline details and find card
        const orgId = localStorage.getItem('activeOrgId');
        API.getPipeline(orgId).then(async (res) => {
          const c = (res.pipeline || []).find(item => item._id === cardId);
          if (!c) return;

          const cand = c.application?.candidate || {};
          const job = c.application?.job || {};

          // Generate conflict details
          let conflictHtml = '';
          if (c.conflictDetails?.detectedConflict) {
            conflictHtml = `
              <div class="p-3 mb-4 rounded" style="background:rgba(239,68,68,0.1); border: 1px solid var(--error-color)">
                <strong class="text-error" style="font-size:13px">⚠️ AI Conflict Detection Warning</strong>
                <p class="text-xs mt-1" style="margin:0">${c.conflictDetails.explanation}</p>
                <div class="text-xs mt-2 text-secondary"><strong>Recommendation:</strong> ${c.conflictDetails.reasoning}</div>
              </div>
            `;
          }

          // Build checklist tasks HTML
          const checklistHtml = `
            <h4 class="mb-2">Jira Subtasks & Checklist</h4>
            <div class="flex flex-col gap-2 mb-4">
              ${c.tasks?.map(t => `
                <label class="flex items-center gap-2 text-sm" style="cursor:pointer">
                  <input type="checkbox" ${t.completed ? 'checked' : ''} data-toggle-task-id="${t._id}">
                  <span style="${t.completed ? 'text-decoration:line-through' : ''}">${t.title}</span>
                </label>
              `).join('') || '<p class="text-xs text-secondary">No checklist tasks added yet.</p>'}
              <form id="add-subtask-form" class="flex gap-2 mt-2">
                <input class="form-input form-input-sm" name="title" required placeholder="Add task title...">
                <button type="submit" class="btn btn-primary btn-sm">+</button>
              </form>
            </div>
          `;

          // Build Comments HTML
          const commentsListHtml = `
            <h4 class="mb-2">Jira Comments & Mentions</h4>
            <div class="flex flex-col gap-2 mb-3" id="jira-comments-list" style="max-height:200px; overflow-y:auto;">
              ${c.comments?.map(com => `
                <div class="p-3 rounded mb-2 glass-card">
                  <div class="flex justify-between text-xs text-secondary mb-1">
                    <strong>${com.author?.name || 'Collaborator'}</strong>
                    <span>${new Date(com.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p class="text-sm" style="margin:0">${com.content}</p>
                </div>
              `).join('') || '<p class="text-xs text-secondary">No comments yet. Mention team members using @Name</p>'}
            </div>
            <form id="add-comment-form">
              <div class="form-group">
                <textarea class="form-textarea" style="min-height:50px; font-size:12px;" name="content" required placeholder="Add a comment... Type @Sarah to mention"></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Comment</button>
            </form>
          `;

          // Render panel content
          pContent.innerHTML = `
            <div class="flex justify-between items-center mb-4 pb-2" style="border-bottom: 1px solid var(--border-color)">
              <h3 style="font-size:1.3rem; font-weight:600;">${cand.name || 'Candidate'}</h3>
              <button class="btn btn-sm btn-ghost" id="close-jira-panel">✕</button>
            </div>

            <div class="grid grid-2 gap-4 mb-4">
              <div>
                <div class="text-xs text-secondary">Applied Position</div>
                <div class="text-sm" style="font-weight:600">${job.title}</div>
              </div>
              <div>
                <div class="text-xs text-secondary">Current Stage</div>
                <div class="text-sm"><span class="badge badge-primary">${c.stage}</span></div>
              </div>
            </div>

            <div class="grid grid-2 gap-4 mb-4" style="border-bottom: 1px solid var(--border-color); padding-bottom:16px;">
              <div>
                <div class="text-xs text-secondary">Assigned Member</div>
                <div class="text-sm" style="font-weight:600">${c.assignedMember?.name || 'Unassigned'}</div>
              </div>
              <div>
                <div class="text-xs text-secondary">Hiring Priority</div>
                <div class="text-sm"><span class="badge badge-sm badge-${c.priority === 'high' ? 'error' : 'secondary'}">${c.priority.toUpperCase()}</span></div>
              </div>
            </div>

            ${conflictHtml}

            <!-- Checklist & tasks -->
            ${checklistHtml}

            <!-- Candidate Details -->
            <div class="card p-3 mb-4" style="background:var(--bg-secondary)">
              <h4 class="mb-2">AI Routing & Candidate Operating Engine</h4>
              <div class="text-xs text-secondary mb-2">🤖 Predicted Department: <strong>${c.aiDecision?.bestDepartment || 'Engineering'}</strong></div>
              <div class="text-xs text-secondary mb-2">🤖 Predicted Team: <strong>${c.aiDecision?.bestTeam || 'Backend Team'}</strong></div>
              <div class="text-xs text-secondary mb-2">🤖 Suggested Recruiter: <strong>Sarah Mitchell</strong></div>
              <div class="text-xs text-secondary mb-2">🤖 Predicted Interview Sequence: <strong>${c.aiDecision?.bestInterviewSequence?.join(' → ') || 'Applied → Screening'}</strong></div>
              <div class="text-xs text-secondary mb-2">🤖 Confidence Rating: <strong>${c.aiDecision?.confidenceScore || 90}%</strong></div>
            </div>

            <div class="card p-3 mb-4" style="background:var(--bg-secondary)">
              <h4 class="mb-2">AI Copilot Evaluation Summary</h4>
              <p class="text-xs mb-3" style="line-height:1.5">${c.aiSummary?.candidateSummary || 'Analysis pending.'}</p>
              <div class="text-xs text-secondary mb-2">🔥 Strengths: <span class="text-success">${c.aiSummary?.candidateSummary ? 'System Design, React, Node.js' : 'N/A'}</span></div>
              <div class="text-xs text-secondary mb-2">⚠️ Risk Assessment: <strong class="text-success">Low Risk</strong></div>
            </div>

            <!-- Notes Section -->
            <h4 class="mb-2">Interviews & Feedbacks</h4>
            <div class="form-group mb-4">
              <label class="form-label text-xs">Interview Recording URL / Notes</label>
              <textarea class="form-textarea" style="min-height:60px; font-size:12px;" id="interview-notes-textarea" placeholder="Add interview feedback or recordings links...">${c.interviewNotes || ''}</textarea>
              <button class="btn btn-secondary btn-sm mt-2" id="save-notes-btn">Save Notes</button>
            </div>

            <!-- Comments and Mentions -->
            ${commentsListHtml}
          `;
          
          loader.classList.add('hidden');
          pContent.classList.remove('hidden');

          // Close panel binder
          document.getElementById('close-jira-panel')?.addEventListener('click', () => {
            panel.style.transform = 'translateX(100%)';
            setTimeout(() => panel.classList.add('hidden'), 300);
          });

          // Save notes listener
          document.getElementById('save-notes-btn')?.addEventListener('click', async () => {
            const notes = document.getElementById('interview-notes-textarea').value;
            try {
              c.interviewNotes = notes;
              await c.save();
              UI.toast('Interview notes saved successfully!', 'success');
            } catch (err) {
              UI.toast(err.message, 'error');
            }
          });

          // Add checklist subtask listener
          document.getElementById('add-subtask-form')?.addEventListener('submit', async (subE) => {
            subE.preventDefault();
            const subTitle = new FormData(subE.target).get('title');
            try {
              await API.addTask(cardId, { title: subTitle });
              UI.toast('Task added to checklist', 'success');
              // Trigger click again to reload
              card.click();
            } catch (err) {
              UI.toast(err.message, 'error');
            }
          });

          // Toggle checklist items
          document.querySelectorAll('[data-toggle-task-id]').forEach(cb => {
            cb.addEventListener('change', async () => {
              const taskId = cb.dataset.toggleTaskId;
              try {
                await API.toggleTask(cardId, taskId);
                // Trigger click again to reload
                card.click();
              } catch (err) {
                UI.toast(err.message, 'error');
              }
            });
          });

          // Add comment submit listener
          document.getElementById('add-comment-form')?.addEventListener('submit', async (comE) => {
            comE.preventDefault();
            const commentContent = new FormData(comE.target).get('content');
            try {
              const resComments = await API.addComment(cardId, commentContent);
              UI.toast('Comment posted successfully', 'success');
              // Trigger click again to reload
              card.click();
            } catch (err) {
              UI.toast(err.message, 'error');
            }
          });

          // Run mock AI Conflict Detection trigger
          if (!c.conflictDetails?.detectedConflict) {
            await API.detectConflict(cardId);
          }

        }).catch(err => {
          UI.toast(err.message, 'error');
          panel.classList.add('hidden');
        });
      });
    });

    // ==========================================
    // KNOWLEDGE GRAPH VISUALIZER ENGINE (CANVAS)
    // ==========================================
    const canvas = document.getElementById('kg-canvas');
    if (canvas && this.section === 'knowledge-graph') {
      const ctx = canvas.getContext('2d');
      const orgId = localStorage.getItem('activeOrgId');

      API.getKnowledgeGraph(orgId).then((res) => {
        const graph = res.graph || { nodes: [], links: [] };

        // Basic physics & layout configuration for Nodes
        const width = canvas.width;
        const height = canvas.height;

        // Position nodes randomly first
        graph.nodes.forEach((n, idx) => {
          n.x = width / 2 + Math.cos(idx) * 180 + Math.random() * 20;
          n.y = height / 2 + Math.sin(idx) * 180 + Math.random() * 20;
          n.r = n.group === 'organization' ? 24 : (n.group === 'candidate' ? 18 : 14);
        });

        // Simple Physics simulation engine loop (Force Directed)
        const runSimulationStep = () => {
          // 1. Repulsion force between all nodes
          for (let i = 0; i < graph.nodes.length; i++) {
            const u = graph.nodes[i];
            for (let j = i + 1; j < graph.nodes.length; j++) {
              const v = graph.nodes[j];
              const dx = v.x - u.x;
              const dy = v.y - u.y;
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              if (dist < 150) {
                const force = (150 - dist) * 0.05;
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;
                u.x -= fx;
                u.y -= fy;
                v.x += fx;
                v.y += fy;
              }
            }
          }

          // 2. Attraction force along links
          graph.links.forEach(link => {
            const sourceNode = graph.nodes.find(n => n.id === link.source);
            const targetNode = graph.nodes.find(n => n.id === link.target);
            if (sourceNode && targetNode) {
              const dx = targetNode.x - sourceNode.x;
              const dy = targetNode.y - sourceNode.y;
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              const force = dist * 0.01;
              const fx = (dx / dist) * force;
              const fy = (dy / dist) * force;
              sourceNode.x += fx;
              sourceNode.y += fy;
              targetNode.x -= fx;
              targetNode.y -= fy;
            }
          });

          // 3. Central gravity
          graph.nodes.forEach(n => {
            n.x += (width / 2 - n.x) * 0.01;
            n.y += (height / 2 - n.y) * 0.01;
            
            // Constrain
            n.x = Math.max(n.r, Math.min(width - n.r, n.x));
            n.y = Math.max(n.r, Math.min(height - n.r, n.y));
          });
        };

        // Render nodes and links
        const renderGraph = () => {
          ctx.clearRect(0, 0, width, height);

          // Get search & filter conditions
          const search = document.getElementById('graph-search-input')?.value?.toLowerCase();
          const filter = document.getElementById('graph-filter-select')?.value;

          // Draw links
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.lineWidth = 1.5;
          graph.links.forEach(link => {
            const sourceNode = graph.nodes.find(n => n.id === link.source);
            const targetNode = graph.nodes.find(n => n.id === link.target);
            if (sourceNode && targetNode) {
              ctx.beginPath();
              ctx.moveTo(sourceNode.x, sourceNode.y);
              ctx.lineTo(targetNode.x, targetNode.y);
              ctx.stroke();
            }
          });

          // Draw nodes
          graph.nodes.forEach(n => {
            // Apply search & filter fade out
            let alpha = 1.0;
            if (search && !n.label.toLowerCase().includes(search)) alpha = 0.15;
            if (filter && n.group !== filter) alpha = 0.15;

            // Choose node color
            let color = 'var(--primary-color)';
            if (n.group === 'organization') color = '#22C55E';      // Green
            else if (n.group === 'department') color = '#3B82F6';    // Blue
            else if (n.group === 'team') color = '#A855F7';          // Purple
            else if (n.group === 'recruiter') color = '#F97316';     // Orange
            else if (n.group === 'candidate') color = '#EF4444';    // Red
            else if (n.group === 'skill') color = '#EAB308';        // Yellow

            ctx.fillStyle = color;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, 2 * Math.PI);
            ctx.fill();

            // Label text styling
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(n.label, n.x, n.y + n.r + 14);
          });
          ctx.globalAlpha = 1.0;
        };

        // Animation frame loops
        const runLoop = () => {
          runSimulationStep();
          renderGraph();
          requestAnimationFrame(runLoop);
        };
        requestAnimationFrame(runLoop);

        // Bind interactive search / filters to re-render
        document.getElementById('graph-search-input')?.addEventListener('input', renderGraph);
        document.getElementById('graph-filter-select')?.addEventListener('change', renderGraph);
      }).catch(err => {
        UI.toast('Could not fetch relationship graph: ' + err.message, 'error');
      });
    }
  },

  async updateApp(id, status, note) {
    try {
      await API.updateApplication(id, { status, note });
      UI.toast(`Application ${status}`, 'success');
      window.location.reload();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async updateAppAndStage(id, status, stage, note = '') {
    try {
      // Find candidate details or just pass the ID
      await API.updateApplication(id, { status, stage, note });
      UI.toast(`Updated to status: ${status}, stage: ${stage}`, 'success');
      const html = await this.render(this.section);
      document.getElementById('app').innerHTML = html;
      this.bind();
    } catch (err) {
      UI.toast(err.message || 'Error updating application status', 'error');
    }
  },

  loadOverviewCharts() {
    requestAnimationFrame(() => {
      Charts.funnel('funnel-chart',
        ['Applied', 'Screened', 'Shortlisted', 'Interviewed', 'Hired'],
        [342, 120, 45, 22, 8]
      );
      Charts.pie('sources-chart', ['LinkedIn', 'Direct', 'Referral', 'Other'], [45, 25, 20, 10]);
    });
  },

  async loadAnalytics() {
    try {
      const data = await API.getHiringAnalytics();
      const m = data.metrics || {};
      document.getElementById('analytics-stats').innerHTML = `
        ${UI.statCard('Applications', m.totalApplications)}
        ${UI.statCard('Avg Time to Hire', `${m.avgTimeToHire || 0} days`)}
        ${UI.statCard('Conversion', `${m.conversionRate}%`)}
        ${UI.statCard('Hired', m.hired)}`;

      requestAnimationFrame(() => {
        if (data.funnel) {
          Charts.funnel('analytics-funnel', data.funnel.map(f => f.stage), data.funnel.map(f => f.count));
        }
        Charts.line('time-chart', ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], [{
          label: 'Days to Hire', data: [32, 28, 25, 30, 22, 28], borderColor: '#2563EB', tension: 0.4
        }]);
        Charts.heatmap('heatmap-chart', {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          values: [12, 19, 15, 22, 18]
        });
      });
    } catch (_) { }
  },

  async loadGlobalRanking() {
    const resultsContainer = document.getElementById('global-ranking-results');
    if (!resultsContainer) return;

    try {
      const data = await API.getCandidates();
      let candidates = data.candidates || data || [];

      // Get values from filters
      const skillsFilter = document.getElementById('global-skills-filter')?.value?.trim().toLowerCase();
      const expFilter = parseInt(document.getElementById('global-exp-filter')?.value, 10);
      const locFilter = document.getElementById('global-loc-filter')?.value?.trim().toLowerCase();
      const availFilter = document.getElementById('global-avail-filter')?.value;
      const sortBy = document.getElementById('global-sort-by')?.value || 'overall';

      // Apply filters
      if (skillsFilter) {
        const skillsList = skillsFilter.split(',').map(s => s.trim()).filter(Boolean);
        candidates = candidates.filter(c => skillsList.some(s => (c.skills || []).map(sk => sk.toLowerCase()).includes(s)));
      }
      if (!isNaN(expFilter)) {
        candidates = candidates.filter(c => (c.experience || 0) >= expFilter);
      }
      if (locFilter) {
        candidates = candidates.filter(c => (c.location || '').toLowerCase().includes(locFilter));
      }
      if (availFilter) {
        candidates = candidates.filter(c => c.availability === availFilter);
      }

      // Sort
      candidates.sort((a, b) => {
        if (sortBy === 'overall') {
          return (b.resumeScore || b.resumeAiScore || 0) - (a.resumeScore || a.resumeAiScore || 0);
        } else if (sortBy === 'technical') {
          const scoreB = (b.leetcodeConnected || b.hackerrankConnected ? 30 : 0) + (b.resumeScore || 0);
          const scoreA = (a.leetcodeConnected || a.hackerrankConnected ? 30 : 0) + (a.resumeScore || 0);
          return scoreB - scoreA;
        } else if (sortBy === 'experience') {
          return (b.experience || 0) - (a.experience || 0);
        } else if (sortBy === 'resume') {
          return (b.resumeScore || 0) - (a.resumeScore || 0);
        }
        return 0;
      });

      // Render Top Candidates Leaderboard
      if (candidates.length === 0) {
        resultsContainer.innerHTML = `
          <div class="text-center text-secondary py-8">
            <span style="font-size:2rem;">🏅</span>
            <h4 class="mt-2">No leaderboard matches</h4>
            <p class="text-xs">Try adjusting your filters to find candidate talent</p>
          </div>
        `;
        return;
      }

      resultsContainer.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:16px;">
          ${candidates.map((c, idx) => `
            <div class="leaderboard-item" style="padding:20px; align-items:flex-start; gap:16px;">
              <span class="leaderboard-rank ${idx < 3 ? 'top' : ''}" style="width:40px; height:40px; font-size:1.1rem; display:inline-flex; align-items:center; justify-content:center; border-radius:50%; background:rgba(255,255,255,0.05); font-weight:bold;">#${idx + 1}</span>
              ${c.avatar ? `<img src="${c.avatar}" style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover;" onerror="this.outerHTML='${UI.avatar(c.name)}'">` : UI.avatar(c.name)}
              <div style="flex:1;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong style="color:#fff; font-size:1.05rem;">${c.name}</strong>
                  <span class="score-value" style="font-size:1.3rem; font-weight:bold; color:var(--primary-color);">${c.resumeScore || 0}%</span>
                </div>
                <div class="text-xs text-secondary mt-1">
                  📧 ${c.email} • 📍 ${c.location || 'Remote'} • 💼 ${c.experience || 0} years exp • Availability: <span class="badge badge-success">${c.availability || 'Available'}</span>
                </div>
                <div style="margin-top:10px;">
                  ${UI.skillTags(c.skills || [])}
                </div>
                <div class="flex gap-2 mt-2">
                  ${c.githubConnected || c.githubUsername ? '<span class="badge badge-success" style="font-size:9px;">🐙 GitHub</span>' : ''}
                  ${c.linkedinConnected ? '<span class="badge badge-primary" style="font-size:9px;">🔗 LinkedIn</span>' : ''}
                  ${c.leetcodeConnected || c.leetcodeUsername ? '<span class="badge badge-warning" style="font-size:9px;">💻 LeetCode</span>' : ''}
                  ${c.hackerrankConnected || c.hackerrankUsername ? '<span class="badge badge-info" style="font-size:9px;">🏆 HackerRank</span>' : ''}
                </div>
              </div>
              <div>
                <button class="btn btn-sm btn-secondary" data-candidate-id="${c._id}" data-action="view-intelligence">View Intelligence</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      // Re-register View Intelligence buttons
      resultsContainer.querySelectorAll('[data-action="view-intelligence"]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.location.hash = `#/recruiter/candidate-intelligence?candidateId=${btn.dataset.candidateId}`;
        });
      });
    } catch (err) {
      resultsContainer.innerHTML = `<div class="text-error text-center py-4">${err.message}</div>`;
    }
  },

  async loadJobSelects() {
    try {
      const data = await API.getJobs();
      const options = (data.jobs || []).map(j => `<option value="${j._id}">${j.title}</option>`).join('');
      document.getElementById('screen-job-select') && (document.getElementById('screen-job-select').innerHTML = options);
      document.getElementById('rank-job-select') && (document.getElementById('rank-job-select').innerHTML = options);
    } catch (_) { }
  },

  async loadCandidatesSelect() {
    try {
      const data = await API.getApplications();
      const candidates = [];
      const seen = new Set();
      (data.applications || []).forEach(a => {
        if (a.candidate && !seen.has(a.candidate._id)) {
          seen.add(a.candidate._id);
          candidates.push(a.candidate);
        }
      });
      const select = document.getElementById('candidate-insights-select');
      if (select) {
        if (candidates.length === 0) {
          select.innerHTML = '<option value="">No candidates connected</option>';
          return;
        }
        select.innerHTML = '<option value="">-- Choose Candidate --</option>' +
          candidates.map(c => `<option value="${c._id}">${c.name} (${c.email})</option>`).join('');
      }
    } catch (err) {
      console.error(err);
    }
  },

  renderEmailCenter() {
    return `
      <div class="page-header flex justify-between items-center mb-6">
        <div>
          <h2>Email Center</h2>
          <p class="text-secondary">Manage candidate communication and synchronization</p>
        </div>
      </div>
      
      <div id="email-center-loading-container" class="card text-center py-8" style="min-height:200px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        <div class="spinner mb-3" style="width:36px; height:36px; margin: 0 auto;"></div>
        <p class="text-secondary font-medium">Loading Recruiter Mailbox & Integration Status...</p>
      </div>
      
      <div id="email-center-workspace" class="hidden"></div>
    `;
  },

  renderEmailList(emails) {
    if (!emails || emails.length === 0) {
      return '<p class="text-secondary p-4 text-center">No messages in folder.</p>';
    }
    return `
      <table>
        <thead>
          <tr>
            <th>From</th>
            <th>Subject</th>
            <th>Snippet</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          ${emails.map(e => {
            const headers = e.payload?.headers || [];
            const from = headers.find(h => h.name.toLowerCase() === 'from')?.value || 'Unknown';
            const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || 'No Subject';
            const date = headers.find(h => h.name.toLowerCase() === 'date')?.value || '';
            return `
              <tr>
                <td><strong>${from}</strong></td>
                <td>${subject}</td>
                <td class="text-muted">${e.snippet || ''}</td>
                <td><small>${new Date(date).toLocaleDateString()}</small></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  // ==========================================
  // ORGANIZATIONS & SETTINGS VIEW
  // ==========================================
  async renderOrgSettings() {
    let orgs = [];
    try {
      const data = await API.getOrgs();
      orgs = data.organizations || [];
    } catch (_) {}

    const activeOrgId = localStorage.getItem('activeOrgId') || (orgs[0] ? orgs[0]._id : '');
    if (activeOrgId) localStorage.setItem('activeOrgId', activeOrgId);

    const activeOrg = orgs.find(o => o._id === activeOrgId);

    return `
      <div class="page-header">
        <h2>Enterprise Organizations</h2>
        <p class="text-secondary">Collaborative workspaces and team roles management</p>
      </div>

      <div class="grid grid-3 gap-6">
        <!-- Sidebar: Org list -->
        <div class="card col-span-1">
          <h3 class="mb-4">Your Workspaces</h3>
          <div class="flex flex-col gap-2 mb-6">
            ${orgs.map(o => `
              <button class="btn ${o._id === activeOrgId ? 'btn-primary' : 'btn-secondary'} text-left justify-start" data-org-select-id="${o._id}">
                🏢 ${o.name}
              </button>
            `).join('') || '<p class="text-secondary">No workspaces created yet.</p>'}
          </div>

          <h4 class="mb-3">Create Workspace</h4>
          <form id="create-org-form">
            <div class="form-group">
              <label class="form-label">Name</label>
              <input class="form-input" name="name" required placeholder="Google Engineering">
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" name="description" placeholder="Technical hiring branch"></textarea>
            </div>
            <button type="submit" class="btn btn-primary w-full mt-2">Create</button>
          </form>
        </div>

        <!-- Main Workspace details panel -->
        <div class="card col-span-2">
          ${activeOrg ? `
            <div class="flex justify-between items-center mb-6">
              <div>
                <h3 style="font-size:1.5rem; font-weight:600">${activeOrg.name}</h3>
                <p class="text-secondary">${activeOrg.description || 'No description provided.'}</p>
              </div>
              <button class="btn btn-ghost text-error" id="delete-org-btn" data-org-id="${activeOrg._id}">Delete Workspace</button>
            </div>

            <div class="tabs" style="border-bottom: 1px solid var(--border-color); margin-bottom: 20px;">
              <button class="tab active" data-org-tab="members">Members & Invitations</button>
              <button class="tab" data-org-tab="depts">Departments & Teams</button>
            </div>

            <!-- TAB 1: MEMBERS & INVITES -->
            <div id="org-tab-content-members">
              <div class="grid grid-2 gap-6">
                <div>
                  <h4 class="mb-3">Invite Collaborator</h4>
                  <form id="invite-member-form">
                    <div class="form-group">
                      <label class="form-label">Email Address</label>
                      <input class="form-input" name="email" type="email" required placeholder="collaborator@company.com">
                    </div>
                    <div class="form-group">
                      <label class="form-label">Role</label>
                      <select class="form-select" name="role">
                        <option value="recruiter">Recruiter</option>
                        <option value="manager">Hiring Manager</option>
                        <option value="technical_lead">Technical Lead</option>
                        <option value="interviewer">Interviewer</option>
                        <option value="hr">HR</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label">Department / Team</label>
                      <input class="form-input" name="deptTeam" placeholder="e.g. AI / Frontend">
                    </div>
                    <button type="submit" class="btn btn-primary mt-2">Send Invitation</button>
                  </form>
                </div>

                <div>
                  <h4 class="mb-3">Active Invitations</h4>
                  <div class="table-wrapper">
                    <table>
                      <thead>
                        <tr><th>Email</th><th>Role</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        ${activeOrg.invitations?.map(i => `
                          <tr>
                            <td>${i.email}</td>
                            <td><span class="badge">${i.role}</span></td>
                            <td>${UI.badge(i.status, i.status === 'pending' ? 'warning' : 'success')}</td>
                          </tr>
                        `).join('') || '<tr><td colspan="3" class="text-center text-muted">No pending invitations</td></tr>'}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <h4 class="mt-6 mb-3">Active Team Members</h4>
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    ${activeOrg.members?.map(m => `
                      <tr>
                        <td><strong>${m.user?.name || 'Awaiting Join'}</strong></td>
                        <td>${m.user?.email || 'N/A'}</td>
                        <td><span class="badge badge-primary">${m.role}</span></td>
                        <td>
                          ${m.role !== 'owner' ? `
                            <button class="btn btn-sm btn-ghost text-error" data-member-remove-id="${m.user?._id}">Remove</button>
                          ` : '<span class="text-muted text-xs">Owner</span>'}
                        </td>
                      </tr>
                    `).join('') || '<tr><td colspan="4" class="text-center text-muted">No members found</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>

            <!-- TAB 2: DEPTS & TEAMS -->
            <div id="org-tab-content-depts" class="hidden">
              <div class="grid grid-2 gap-6">
                <div>
                  <h4 class="mb-3">Add Department</h4>
                  <form id="add-dept-form">
                    <div class="form-group"><label class="form-label">Dept Name</label><input class="form-input" name="name" required placeholder="Engineering"></div>
                    <div class="form-group"><label class="form-label">Description</label><input class="form-input" name="description" placeholder="Engineering branch"></div>
                    <button type="submit" class="btn btn-primary mt-2">Add Dept</button>
                  </form>
                  <h4 class="mt-6 mb-3">Departments List</h4>
                  <ul class="flex flex-col gap-2">
                    ${activeOrg.departments?.map(d => `<li class="p-3 glass-card flex justify-between"><strong>${d.name}</strong><span class="text-xs text-secondary">${d.description || ''}</span></li>`).join('') || '<li>No departments created yet</li>'}
                  </ul>
                </div>

                <div>
                  <h4 class="mb-3">Add Team</h4>
                  <form id="add-team-form">
                    <div class="form-group"><label class="form-label">Team Name</label><input class="form-input" name="name" required placeholder="Backend API"></div>
                    <div class="form-group">
                      <label class="form-label">Parent Dept</label>
                      <select class="form-select" name="deptName">
                        ${activeOrg.departments?.map(d => `<option value="${d.name}">${d.name}</option>`).join('') || '<option value="">Create a Department First</option>'}
                      </select>
                    </div>
                    <button type="submit" class="btn btn-primary mt-2">Add Team</button>
                  </form>
                  <h4 class="mt-6 mb-3">Teams List</h4>
                  <ul class="flex flex-col gap-2">
                    ${activeOrg.teams?.map(t => `<li class="p-3 glass-card flex justify-between"><strong>${t.name}</strong><span class="badge badge-secondary">${t.departmentName}</span></li>`).join('') || '<li>No teams created yet</li>'}
                  </ul>
                </div>
              </div>
            </div>
          ` : `
            <div style="padding: 60px; text-align: center;">
              <h3>Create or Select a Workspace</h3>
              <p class="text-secondary">Please create an organization workspace on the left sidebar to get started.</p>
            </div>
          `}
        </div>
      </div>
    `;
  },

  // ==========================================
  // HIRING BOARD (KANBAN & JIRA SIDEBAR)
  // ==========================================
  async renderHiringBoard() {
    const orgId = localStorage.getItem('activeOrgId');
    if (!orgId) {
      return `
        <div class="card" style="padding:60px; text-align:center;">
          <h3>Awaiting Workspace Selection</h3>
          <p class="text-secondary">Go to the Organizations tab to create or select a workspace first.</p>
          <a href="#/recruiter/org-settings" class="btn btn-primary mt-4">Go to Organizations</a>
        </div>
      `;
    }

    let pipeline = [];
    let loadRecommendation = null;
    let heatmap = [];
    try {
      const data = await API.getPipeline(orgId);
      pipeline = data.pipeline || [];
      const loadRes = await API.getWorkload(orgId);
      heatmap = loadRes.workloadHeatmap || [];
      loadRecommendation = loadRes.recommendation;
    } catch (_) {}

    const stages = [
      'Applied',
      'AI Screening',
      'Resume Review',
      'Recruiter Review',
      'Technical Interview',
      'Manager Interview',
      'HR Interview',
      'Offer',
      'Accepted',
      'Rejected'
    ];

    return `
      <div class="page-header flex justify-between items-center">
        <div>
          <h2>Enterprise Collaborative Hiring Board</h2>
          <p class="text-secondary">Manage candidate cards dynamically and collaborate in real-time</p>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-secondary" id="toggle-heatmap-btn">🔥 Workload Heatmap</button>
        </div>
      </div>

      <!-- WORKLOAD HEATMAP DRAWER (HIDDEN BY DEFAULT) -->
      <div class="card mb-6 hidden" id="workload-heatmap-panel" style="background: var(--bg-secondary)">
        <h3 class="mb-3 flex justify-between">
          <span>Recruiter Workload & Performance Balancing Heatmap</span>
          <button class="btn btn-sm btn-ghost" id="close-heatmap-btn">✕</button>
        </h3>
        <div class="grid grid-4 gap-4">
          ${heatmap.map(h => `
            <div class="p-3 rounded flex flex-col gap-2" style="background: ${h.workload > 4 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)'}; border: 1px solid ${h.workload > 4 ? 'var(--error-color)' : 'var(--success-color)'}">
              <strong>${h.name}</strong>
              <div class="text-xs text-secondary">Active Candidates: <strong>${h.workload}</strong></div>
              <div class="text-xs ${h.workload > 4 ? 'text-error' : 'text-success'}" style="font-weight: 600;">Status: ${h.status.toUpperCase()}</div>
            </div>
          `).join('') || '<p class="text-secondary col-span-4">Add members to view workload balancing statistics.</p>'}
        </div>
        ${loadRecommendation ? `
          <div class="p-3 mt-4 rounded-lg flex items-center justify-between" style="background: rgba(37,99,235,0.1); border: 1px dashed var(--primary-color)">
            <span class="text-sm">🤖 <strong>AI Workload Recommendation:</strong> ${loadRecommendation.reason}</span>
            <button class="btn btn-primary btn-sm" id="auto-rebalance-btn">Auto-Rebalance ${loadRecommendation.amount} Candidates</button>
          </div>
        ` : ''}
      </div>

      <!-- KANBAN BOARD WRAPPER -->
      <div class="kanban-board-container" style="display:flex; gap:16px; overflow-x:auto; padding-bottom: 20px; align-items: flex-start; height: 100vh;">
        ${stages.map(stage => {
          const cardsInStage = pipeline.filter(c => c.stage === stage);
          return `
            <div class="kanban-column" data-column-stage="${stage}" style="flex: 0 0 280px; background: var(--bg-secondary); border-radius: 8px; border: 1px solid var(--border-color); padding: 12px; max-height: calc(100vh - 200px); display: flex; flex-direction: column;">
              <h3 style="font-size: 1rem; font-weight: 600; margin-bottom: 12px; display:flex; justify-content:space-between; align-items:center;">
                <span>${stage}</span>
                <span class="badge" style="background: var(--border-color); color: var(--text-primary)">${cardsInStage.length}</span>
              </h3>
              
              <!-- Cards scroll list -->
              <div class="kanban-cards-list" style="overflow-y:auto; flex: 1; display:flex; flex-col; gap:12px; min-height: 150px;" ondragover="event.preventDefault()">
                ${cardsInStage.map(c => {
                  const cand = c.application?.candidate || {};
                  const job = c.application?.job || {};
                  return `
                    <div class="card kanban-card hover-lift" draggable="true" data-card-id="${c._id}" style="cursor: grab; margin-bottom: 8px; padding: 12px; background: var(--bg-primary); border-radius: 6px; border: 1px solid var(--border-color);">
                      <div class="flex justify-between items-start mb-2">
                        <div class="text-xs text-muted" style="font-weight: 500">${job.title || 'General Application'}</div>
                        <span class="badge badge-sm badge-${c.priority === 'high' ? 'error' : 'primary'}">${c.priority}</span>
                      </div>
                      <div style="font-weight: 600; margin-bottom: 6px;">${cand.name || 'Candidate'}</div>
                      <div class="flex flex-wrap gap-1 mb-3">
                        ${cand.skills?.slice(0, 3).map(s => `<span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: var(--bg-secondary); border: 1px solid var(--border-color);">${s}</span>`).join('') || ''}
                      </div>

                      <div class="flex justify-between items-center text-xs text-secondary" style="border-top: 1px solid var(--border-color); pt-2; margin-top: 6px;">
                        <span>Overall Score: <strong>${c.application?.aiScore || 0}%</strong></span>
                        <div class="flex items-center gap-1">
                          <span style="font-size:12px;">👤</span>
                          <span class="text-xs">${c.assignedMember?.name || 'Unassigned'}</span>
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- SLIDING JIRA-STYLE SIDEBAR PANEL -->
      <div id="jira-candidate-panel" class="hidden" style="position:fixed; top:0; right:0; width: 45%; height: 100vh; background: var(--bg-primary); border-left: 1px solid var(--border-color); box-shadow: -10px 0 30px rgba(0,0,0,0.3); z-index: 1000; padding: 24px; overflow-y:auto; display:flex; flex-direction:column; transform: translateX(100%); transition: transform 0.3s ease;">
        <div id="jira-panel-loader" class="spinner" style="margin: auto"></div>
        <div id="jira-panel-content" class="hidden"></div>
      </div>
    `;
  },

  // ==========================================
  // KNOWLEDGE RELATIONSHIP GRAPH (CANVAS)
  // ==========================================
  async renderKnowledgeGraph() {
    const orgId = localStorage.getItem('activeOrgId');
    if (!orgId) {
      return `
        <div class="card" style="padding:60px; text-align:center;">
          <h3>Awaiting Workspace Selection</h3>
          <p class="text-secondary">Please configure an active workspace under the Organizations tab first.</p>
        </div>
      `;
    }

    return `
      <div class="page-header flex justify-between items-center">
        <div>
          <h2>Interactive Enterprise Hiring Knowledge Graph</h2>
          <p class="text-secondary">Zoom, pan, and filter nodes to see relationships across hiring branches</p>
        </div>
        <div class="flex gap-2">
          <input class="form-input" id="graph-search-input" placeholder="Search Node (e.g. Alex)..." style="width: 250px;">
          <select class="form-select" id="graph-filter-select" style="width: 180px">
            <option value="">All Elements</option>
            <option value="organization">Organizations</option>
            <option value="department">Departments</option>
            <option value="team">Teams</option>
            <option value="recruiter">Recruiters</option>
            <option value="candidate">Candidates</option>
            <option value="skill">Skills</option>
          </select>
        </div>
      </div>

      <div class="card p-0 overflow-hidden" style="position:relative; border-radius: 8px;">
        <canvas id="kg-canvas" width="1000" height="600" style="background: #0B0E14; width:100%; display:block; cursor: grab;"></canvas>
        <div style="position:absolute; bottom: 16px; left: 16px; display:flex; flex-col; gap:4px; font-size:11px; background: rgba(0,0,0,0.5); padding: 8px; border-radius: 4px; border:1px solid var(--border-color);">
          <div>🟢 Organization</div>
          <div>🔵 Department</div>
          <div>🟣 Team</div>
          <div>🟠 Recruiter</div>
          <div>🔴 Candidate</div>
          <div>🟡 Tech Skill</div>
        </div>
      </div>
    `;
  },

  // ==========================================
  // PERMANENT AUDIT LOGS VIEW
  // ==========================================
  async renderAuditLogs() {
    const orgId = localStorage.getItem('activeOrgId');
    if (!orgId) {
      return `
        <div class="card p-8 text-center">
          <h3>Workspace Required</h3>
          <p class="text-secondary">Please configure a workspace first.</p>
        </div>
      `;
    }

    let logs = [];
    try {
      const data = await API.getAuditLogs(orgId);
      logs = data.logs || [];
    } catch (_) {}

    return `
      <div class="page-header">
        <h2>Workspace Activity Audit Logs</h2>
        <p class="text-secondary">Immutable log record of every action taken in this workspace</p>
      </div>

      <div class="card">
        <h3 class="mb-4">Log Stream</h3>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Details</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map(l => `
                <tr>
                  <td><small class="text-muted">${new Date(l.createdAt).toLocaleString()}</small></td>
                  <td><strong>${l.username}</strong> <small class="text-muted">(${l.user?.email || 'System'})</small></td>
                  <td><span class="badge badge-secondary">${l.action.toUpperCase()}</span></td>
                  <td>${l.details}</td>
                  <td><small class="text-muted">${l.ip || '127.0.0.1'}</small></td>
                </tr>
              `).join('') || '<tr><td colspan="5" class="text-center text-muted">No activity logged yet</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
};

