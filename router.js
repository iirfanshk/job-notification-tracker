/**
 * Job Notification Tracker - Client-Side Router
 * Premium SaaS webapp with intelligent matching and scoring
 */

// ============================================
// STATE MANAGEMENT
// ============================================

let currentFilters = {
  keyword: '',
  location: '',
  mode: '',
  experience: '',
  source: '',
  status: '',
  sort: 'latest'
};


let showOnlyMatches = false;
let currentModal = null;

// ============================================
// PREFERENCES MANAGEMENT
// ============================================

// Get preferences from localStorage
function getPreferences() {
  const prefs = localStorage.getItem('jobTrackerPreferences');
  return prefs ? JSON.parse(prefs) : null;
}

// Save preferences to localStorage
function savePreferences(preferences) {
  localStorage.setItem('jobTrackerPreferences', JSON.stringify(preferences));
}

// Check if preferences are set
function hasPreferences() {
  return getPreferences() !== null;
}

// ============================================
// MATCH SCORE ENGINE
// ============================================

/**
 * Calculate match score for a job based on user preferences
 * 
 * Scoring Rules:
 * +25 if any roleKeyword appears in job.title (case-insensitive)
 * +15 if any roleKeyword appears in job.description
 * +15 if job.location matches preferredLocations
 * +10 if job.mode matches preferredMode
 * +10 if job.experience matches experienceLevel
 * +15 if overlap between job.skills and user.skills (any match)
 * +5 if postedDaysAgo <= 2
 * +5 if source is LinkedIn
 * 
 * Cap score at 100
 */
function calculateMatchScore(job) {
  const prefs = getPreferences();

  // If no preferences set, return 0
  if (!prefs) return 0;

  let score = 0;

  // +25 if any roleKeyword appears in job.title
  if (prefs.roleKeywords && prefs.roleKeywords.length > 0) {
    const titleLower = job.title.toLowerCase();
    const hasKeywordInTitle = prefs.roleKeywords.some(keyword =>
      titleLower.includes(keyword.toLowerCase().trim())
    );
    if (hasKeywordInTitle) score += 25;
  }

  // +15 if any roleKeyword appears in job.description
  if (prefs.roleKeywords && prefs.roleKeywords.length > 0) {
    const descLower = job.description.toLowerCase();
    const hasKeywordInDesc = prefs.roleKeywords.some(keyword =>
      descLower.includes(keyword.toLowerCase().trim())
    );
    if (hasKeywordInDesc) score += 15;
  }

  // +15 if job.location matches preferredLocations
  if (prefs.preferredLocations && prefs.preferredLocations.length > 0) {
    const locationMatch = prefs.preferredLocations.some(loc =>
      loc.toLowerCase() === job.location.toLowerCase()
    );
    if (locationMatch) score += 15;
  }

  // +10 if job.mode matches preferredMode
  if (prefs.preferredMode && prefs.preferredMode.length > 0) {
    const modeMatch = prefs.preferredMode.some(mode =>
      mode.toLowerCase() === job.mode.toLowerCase()
    );
    if (modeMatch) score += 10;
  }

  // +10 if job.experience matches experienceLevel
  if (prefs.experienceLevel && prefs.experienceLevel === job.experience) {
    score += 10;
  }

  // +15 if overlap between job.skills and user.skills
  if (prefs.skills && prefs.skills.length > 0 && job.skills && job.skills.length > 0) {
    const userSkillsLower = prefs.skills.map(s => s.toLowerCase().trim());
    const jobSkillsLower = job.skills.map(s => s.toLowerCase().trim());
    const hasSkillMatch = userSkillsLower.some(skill =>
      jobSkillsLower.includes(skill)
    );
    if (hasSkillMatch) score += 15;
  }

  // +5 if postedDaysAgo <= 2
  if (job.postedDaysAgo <= 2) {
    score += 5;
  }

  // +5 if source is LinkedIn
  if (job.source === 'LinkedIn') {
    score += 5;
  }

  // Cap score at 100
  return Math.min(score, 100);
}

// Get match score badge class
function getMatchScoreBadgeClass(score) {
  if (score >= 80) return 'jnt-match-badge--excellent';
  if (score >= 60) return 'jnt-match-badge--good';
  if (score >= 40) return 'jnt-match-badge--fair';
  return 'jnt-match-badge--low';
}

// ============================================
// SAVED JOBS MANAGEMENT
// ============================================

// Get saved jobs from localStorage
function getSavedJobs() {
  const saved = localStorage.getItem('savedJobs');
  return saved ? JSON.parse(saved) : [];
}

// Save job to localStorage
function saveJob(jobId) {
  const savedJobs = getSavedJobs();
  if (!savedJobs.includes(jobId)) {
    savedJobs.push(jobId);
    localStorage.setItem('savedJobs', JSON.stringify(savedJobs));
  }
}

// Unsave job from localStorage
function unsaveJob(jobId) {
  const savedJobs = getSavedJobs();
  const filtered = savedJobs.filter(id => id !== jobId);
  localStorage.setItem('savedJobs', JSON.stringify(filtered));
}

// Check if job is saved
function isJobSaved(jobId) {
  return getSavedJobs().includes(jobId);
}

// ============================================
// JOB STATUS MANAGEMENT
// ============================================

// Get all job statuses from localStorage
function getJobStatuses() {
  const statuses = localStorage.getItem('jobTrackerStatus');
  return statuses ? JSON.parse(statuses) : {};
}

// Get status for a specific job
function getJobStatus(jobId) {
  const statuses = getJobStatuses();
  return statuses[jobId] || 'Not Applied';
}

// Set status for a job
function setJobStatus(jobId, status) {
  const statuses = getJobStatuses();
  statuses[jobId] = status;
  localStorage.setItem('jobTrackerStatus', JSON.stringify(statuses));

  // Add to status history
  addStatusHistory(jobId, status);

  // Show toast notification
  showToast(`Status updated: ${status}`);
}

// Get status history
function getStatusHistory() {
  const history = localStorage.getItem('jobTrackerStatusHistory');
  return history ? JSON.parse(history) : [];
}

// Add status change to history
function addStatusHistory(jobId, status) {
  const history = getStatusHistory();
  const job = jobsDataset.find(j => j.id === jobId);

  if (!job) return;

  const entry = {
    jobId,
    title: job.title,
    company: job.company,
    status,
    date: new Date().toISOString()
  };

  // Add to beginning of array (most recent first)
  history.unshift(entry);

  // Keep only last 50 entries
  const trimmed = history.slice(0, 50);

  localStorage.setItem('jobTrackerStatusHistory', JSON.stringify(trimmed));
}

// Get status badge class
function getStatusBadgeClass(status) {
  switch (status) {
    case 'Applied':
      return 'jnt-status-badge--applied';
    case 'Rejected':
      return 'jnt-status-badge--rejected';
    case 'Selected':
      return 'jnt-status-badge--selected';
    default:
      return 'jnt-status-badge--not-applied';
  }
}

// Show toast notification
function showToast(message) {
  // Remove existing toast if any
  const existingToast = document.querySelector('.jnt-toast');
  if (existingToast) {
    existingToast.remove();
  }

  // Create toast
  const toast = document.createElement('div');
  toast.className = 'jnt-toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  // Show toast
  setTimeout(() => {
    toast.classList.add('jnt-toast--show');
  }, 10);

  // Hide and remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove('jnt-toast--show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}


// ============================================
// UTILITY FUNCTIONS
// ============================================

// Format posted time
function formatPostedTime(daysAgo) {
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return '1 day ago';
  return `${daysAgo} days ago`;
}

// Extract numeric salary for sorting
function extractSalary(salaryRange) {
  // Extract first number from salary range
  const match = salaryRange.match(/(\d+)/);
  return match ? parseInt(match[1]) : 0;
}

// Filter and sort jobs
function filterJobs(jobs) {
  let filtered = [...jobs];

  // Add match scores to all jobs
  filtered = filtered.map(job => ({
    ...job,
    matchScore: calculateMatchScore(job)
  }));

  // Filter by match threshold if enabled
  const prefs = getPreferences();
  if (showOnlyMatches && prefs && prefs.minMatchScore !== undefined) {
    filtered = filtered.filter(job => job.matchScore >= prefs.minMatchScore);
  }

  // Keyword filter (title + company)
  if (currentFilters.keyword) {
    const keyword = currentFilters.keyword.toLowerCase();
    filtered = filtered.filter(job =>
      job.title.toLowerCase().includes(keyword) ||
      job.company.toLowerCase().includes(keyword)
    );
  }

  // Location filter
  if (currentFilters.location) {
    filtered = filtered.filter(job =>
      job.location.toLowerCase() === currentFilters.location.toLowerCase()
    );
  }

  // Mode filter
  if (currentFilters.mode) {
    filtered = filtered.filter(job =>
      job.mode.toLowerCase() === currentFilters.mode.toLowerCase()
    );
  }

  // Experience filter
  if (currentFilters.experience) {
    filtered = filtered.filter(job =>
      job.experience.toLowerCase() === currentFilters.experience.toLowerCase()
    );
  }

  // Source filter
  if (currentFilters.source) {
    filtered = filtered.filter(job =>
      job.source.toLowerCase() === currentFilters.source.toLowerCase()
    );
  }

  // Status filter
  if (currentFilters.status) {
    filtered = filtered.filter(job =>
      getJobStatus(job.id) === currentFilters.status
    );
  }

  // Sort
  if (currentFilters.sort === 'latest') {
    filtered.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
  } else if (currentFilters.sort === 'oldest') {
    filtered.sort((a, b) => b.postedDaysAgo - a.postedDaysAgo);
  } else if (currentFilters.sort === 'match') {
    filtered.sort((a, b) => b.matchScore - a.matchScore);
  } else if (currentFilters.sort === 'salary') {
    filtered.sort((a, b) => extractSalary(b.salaryRange) - extractSalary(a.salaryRange));
  }

  return filtered;
}

// Get unique values for filters
function getUniqueLocations() {
  return [...new Set(jobsDataset.map(job => job.location))].sort();
}

function getUniqueModes() {
  return ['Remote', 'Hybrid', 'Onsite'];
}

function getUniqueExperience() {
  return ['Fresher', '0-1', '1-3', '3-5'];
}

function getUniqueSources() {
  return ['LinkedIn', 'Naukri', 'Indeed'];
}

// ============================================
// DIGEST UTILITIES
// ============================================

// Get today's date string (YYYY-MM-DD)
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Format date for display
function formatDigestDate(dateString) {
  const date = new Date(dateString);
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

// Get digest for a specific date
function getDigestForDate(dateString) {
  const key = `jobTrackerDigest_${dateString}`;
  const digest = localStorage.getItem(key);
  return digest ? JSON.parse(digest) : null;
}

// Save digest for a specific date
function saveDigestForDate(dateString, jobs) {
  const key = `jobTrackerDigest_${dateString}`;
  const digest = {
    date: dateString,
    jobs: jobs,
    generatedAt: new Date().toISOString()
  };
  localStorage.setItem(key, JSON.stringify(digest));
  return digest;
}

// Generate digest (top 10 jobs by match score and recency)
function generateDigestJobs() {
  // Get all jobs with match scores
  const jobsWithScores = jobsDataset.map(job => ({
    ...job,
    matchScore: calculateMatchScore(job)
  }));

  // Sort by: 1) matchScore descending, 2) postedDaysAgo ascending
  const sortedJobs = jobsWithScores.sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    return a.postedDaysAgo - b.postedDaysAgo;
  });

  // Take top 10
  return sortedJobs.slice(0, 10);
}

// Format digest as plain text
function formatDigestAsText(digest) {
  const { date, jobs } = digest;
  const formattedDate = formatDigestDate(date);

  let text = `TOP ${jobs.length} JOBS FOR YOU — 9AM DIGEST\n`;
  text += `${formattedDate}\n`;
  text += `\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  jobs.forEach((job, index) => {
    text += `${index + 1}. ${job.title}\n`;
    text += `   ${job.company}\n`;
    text += `   📍 ${job.location} | 💼 ${job.experience} | ${job.matchScore}% Match\n`;
    text += `   Apply: ${job.applyUrl}\n`;
    text += `\n`;
  });

  text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  text += `This digest was generated based on your preferences.\n`;
  text += `Demo Mode: Daily 9AM trigger simulated manually.`;

  return text;
}


// ============================================
// COMPONENT RENDERERS
// ============================================

// Render preference banner
function renderPreferenceBanner() {
  if (hasPreferences()) return '';

  return `
    <div class="jnt-banner jnt-banner--info">
      <div class="jnt-banner__content">
        <strong>Set your preferences to activate intelligent matching.</strong>
        <p>Configure your job preferences to get personalized match scores for each job.</p>
      </div>
      <a href="#/settings" class="kn-btn kn-btn--primary kn-btn--small">Set Preferences</a>
    </div>
  `;
}

// Render match toggle
function renderMatchToggle() {
  const prefs = getPreferences();
  if (!prefs) return '';

  return `
    <div class="jnt-match-toggle">
      <label class="kn-checkbox-wrapper">
        <input 
          type="checkbox" 
          class="kn-checkbox" 
          id="showOnlyMatches"
          ${showOnlyMatches ? 'checked' : ''}
          onchange="toggleShowOnlyMatches()"
        >
        <span class="kn-checkbox-label">
          Show only jobs above my threshold (${prefs.minMatchScore || 40}%)
        </span>
      </label>
    </div>
  `;
}

// Render filter bar
function renderFilters() {
  const locations = getUniqueLocations();
  const modes = getUniqueModes();
  const experiences = getUniqueExperience();
  const sources = getUniqueSources();
  const hasPrefs = hasPreferences();

  return `
    <div class="jnt-filters">
      <div class="jnt-filters__grid">
        <div class="kn-form-group">
          <input 
            type="text" 
            class="kn-input" 
            id="filterKeyword"
            placeholder="Search by title or company"
            value="${currentFilters.keyword}"
          >
        </div>
        
        <div class="kn-form-group">
          <select class="kn-select" id="filterLocation">
            <option value="">All Locations</option>
            ${locations.map(loc => `
              <option value="${loc}" ${currentFilters.location === loc ? 'selected' : ''}>${loc}</option>
            `).join('')}
          </select>
        </div>
        
        <div class="kn-form-group">
          <select class="kn-select" id="filterMode">
            <option value="">All Modes</option>
            ${modes.map(mode => `
              <option value="${mode}" ${currentFilters.mode === mode ? 'selected' : ''}>${mode}</option>
            `).join('')}
          </select>
        </div>
        
        <div class="kn-form-group">
          <select class="kn-select" id="filterExperience">
            <option value="">All Experience</option>
            ${experiences.map(exp => `
              <option value="${exp}" ${currentFilters.experience === exp ? 'selected' : ''}>${exp}</option>
            `).join('')}
          </select>
        </div>
        
        <div class="kn-form-group">
          <select class="kn-select" id="filterSource">
            <option value="">All Sources</option>
            ${sources.map(src => `
              <option value="${src}" ${currentFilters.source === src ? 'selected' : ''}>${src}</option>
            `).join('')}
          </select>
        </div>
        
        <div class="kn-form-group">
          <select class="kn-select" id="filterStatus">
            <option value="">All Statuses</option>
            <option value="Not Applied" ${currentFilters.status === 'Not Applied' ? 'selected' : ''}>Not Applied</option>
            <option value="Applied" ${currentFilters.status === 'Applied' ? 'selected' : ''}>Applied</option>
            <option value="Rejected" ${currentFilters.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
            <option value="Selected" ${currentFilters.status === 'Selected' ? 'selected' : ''}>Selected</option>
          </select>
        </div>
        
        <div class="kn-form-group">
          <select class="kn-select" id="filterSort">
            <option value="latest" ${currentFilters.sort === 'latest' ? 'selected' : ''}>Latest First</option>
            ${hasPrefs ? '<option value="match" ' + (currentFilters.sort === 'match' ? 'selected' : '') + '>Match Score</option>' : ''}
            <option value="salary" ${currentFilters.sort === 'salary' ? 'selected' : ''}>Salary</option>
            <option value="oldest" ${currentFilters.sort === 'oldest' ? 'selected' : ''}>Oldest First</option>
          </select>
        </div>
      </div>
      
      <div class="jnt-filters__actions">
        <button class="kn-btn kn-btn--secondary kn-btn--small" onclick="clearFilters()">Clear Filters</button>
      </div>
    </div>
  `;
}

// Render job card
function renderJobCard(job) {
  const saved = isJobSaved(job.id);
  const matchScore = job.matchScore || 0;
  const showScore = hasPreferences();
  const status = getJobStatus(job.id);

  return `
    <div class="jnt-job-card ${saved ? 'jnt-job-card--saved' : ''}" data-job-id="${job.id}">
      <div class="jnt-job-card__header">
        <div>
          <h3 class="jnt-job-card__title">${job.title}</h3>
          <div class="jnt-job-card__company">${job.company}</div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 4px; align-items: flex-end;">
          <span class="jnt-job-card__source">${job.source}</span>
          ${showScore ? `<span class="jnt-match-badge ${getMatchScoreBadgeClass(matchScore)}">${matchScore}%</span>` : ''}
        </div>
      </div>
      
      <div class="jnt-job-card__meta">
        <div class="jnt-job-card__meta-item">
          📍 ${job.location} • ${job.mode}
        </div>
        <div class="jnt-job-card__meta-item">
          💼 ${job.experience}
        </div>
      </div>
      
      <div class="jnt-job-card__salary">${job.salaryRange}</div>
      
      <div class="jnt-job-card__posted">${formatPostedTime(job.postedDaysAgo)}</div>
      
      <div class="jnt-job-card__status">
        <label class="jnt-status-label">Status:</label>
        <select class="jnt-status-select ${getStatusBadgeClass(status)}" onchange="updateJobStatus('${job.id}', this.value)">
          <option value="Not Applied" ${status === 'Not Applied' ? 'selected' : ''}>Not Applied</option>
          <option value="Applied" ${status === 'Applied' ? 'selected' : ''}>Applied</option>
          <option value="Rejected" ${status === 'Rejected' ? 'selected' : ''}>Rejected</option>
          <option value="Selected" ${status === 'Selected' ? 'selected' : ''}>Selected</option>
        </select>
      </div>
      
      <div class="jnt-job-card__actions">
        <button class="kn-btn kn-btn--secondary kn-btn--small jnt-job-card__btn" onclick="viewJob('${job.id}')">
          View
        </button>
        <button class="kn-btn kn-btn--${saved ? 'success' : 'secondary'} kn-btn--small jnt-job-card__btn" onclick="toggleSaveJob('${job.id}')">
          ${saved ? 'Saved ★' : 'Save'}
        </button>
        <a href="${job.applyUrl}" target="_blank" class="kn-btn kn-btn--primary kn-btn--small jnt-job-card__btn">
          Apply
        </a>
      </div>
    </div>
  `;
}

// Render job modal
function renderJobModal(job) {
  const matchScore = calculateMatchScore(job);
  const showScore = hasPreferences();

  return `
    <div class="jnt-modal" onclick="closeModal(event)">
      <div class="jnt-modal__content" onclick="event.stopPropagation()">
        <div class="jnt-modal__header">
          <div>
            <h2 class="jnt-modal__title">${job.title}</h2>
            <div class="jnt-modal__company">${job.company}</div>
          </div>
          <button class="jnt-modal__close" onclick="closeModal()">&times;</button>
        </div>
        
        <div class="jnt-modal__body">
          ${showScore ? `
            <div class="jnt-modal__match">
              <span class="jnt-modal__match-label">Match Score</span>
              <span class="jnt-match-badge jnt-match-badge--large ${getMatchScoreBadgeClass(matchScore)}">${matchScore}%</span>
            </div>
          ` : ''}
          
          <div class="jnt-modal__meta">
            <div class="jnt-modal__meta-item">
              <span class="jnt-modal__meta-label">Location</span>
              ${job.location}
            </div>
            <div class="jnt-modal__meta-item">
              <span class="jnt-modal__meta-label">Mode</span>
              ${job.mode}
            </div>
            <div class="jnt-modal__meta-item">
              <span class="jnt-modal__meta-label">Experience</span>
              ${job.experience}
            </div>
            <div class="jnt-modal__meta-item">
              <span class="jnt-modal__meta-label">Source</span>
              ${job.source}
            </div>
            <div class="jnt-modal__meta-item">
              <span class="jnt-modal__meta-label">Salary</span>
              ${job.salaryRange}
            </div>
            <div class="jnt-modal__meta-item">
              <span class="jnt-modal__meta-label">Posted</span>
              ${formatPostedTime(job.postedDaysAgo)}
            </div>
          </div>
          
          <div class="jnt-modal__section">
            <h3 class="jnt-modal__section-title">Description</h3>
            <p class="jnt-modal__description">${job.description}</p>
          </div>
          
          <div class="jnt-modal__section">
            <h3 class="jnt-modal__section-title">Required Skills</h3>
            <div class="jnt-modal__skills">
              ${job.skills.map(skill => `<span class="jnt-modal__skill">${skill}</span>`).join('')}
            </div>
          </div>
        </div>
        
        <div class="jnt-modal__footer">
          <button class="kn-btn kn-btn--${isJobSaved(job.id) ? 'success' : 'secondary'}" onclick="toggleSaveJob('${job.id}')">
            ${isJobSaved(job.id) ? 'Saved ★' : 'Save Job'}
          </button>
          <a href="${job.applyUrl}" target="_blank" class="kn-btn kn-btn--primary" style="flex: 1;">
            Apply Now
          </a>
        </div>
      </div>
    </div>
  `;
}

// ============================================
// GLOBAL FUNCTIONS (called from HTML)
// ============================================

window.viewJob = function (jobId) {
  const job = jobsDataset.find(j => j.id === jobId);
  if (job) {
    currentModal = document.createElement('div');
    currentModal.innerHTML = renderJobModal(job);
    document.body.appendChild(currentModal.firstElementChild);
  }
};

window.closeModal = function (event) {
  if (event && event.target.classList.contains('jnt-modal__content')) {
    return;
  }
  const modal = document.querySelector('.jnt-modal');
  if (modal) {
    modal.remove();
  }
};

window.toggleSaveJob = function (jobId) {
  if (isJobSaved(jobId)) {
    unsaveJob(jobId);
  } else {
    saveJob(jobId);
  }

  // Re-render current page
  const hash = window.location.hash.slice(1) || '/';
  navigateTo(hash);

  // Update modal if open
  const modal = document.querySelector('.jnt-modal');
  if (modal) {
    modal.remove();
    viewJob(jobId);
  }
};

window.updateJobStatus = function (jobId, status) {
  setJobStatus(jobId, status);

  // Re-render current page
  const hash = window.location.hash.slice(1) || '/';
  navigateTo(hash);
};


window.toggleShowOnlyMatches = function () {
  showOnlyMatches = !showOnlyMatches;
  navigateTo('/dashboard');
};

window.applyFilters = function () {
  currentFilters.keyword = document.getElementById('filterKeyword')?.value || '';
  currentFilters.location = document.getElementById('filterLocation')?.value || '';
  currentFilters.mode = document.getElementById('filterMode')?.value || '';
  currentFilters.experience = document.getElementById('filterExperience')?.value || '';
  currentFilters.source = document.getElementById('filterSource')?.value || '';
  currentFilters.status = document.getElementById('filterStatus')?.value || '';
  currentFilters.sort = document.getElementById('filterSort')?.value || 'latest';

  // Re-render dashboard
  navigateTo('/dashboard');
};

window.clearFilters = function () {
  currentFilters = {
    keyword: '',
    location: '',
    mode: '',
    experience: '',
    source: '',
    status: '',
    sort: 'latest'
  };

  navigateTo('/dashboard');
};


window.saveUserPreferences = function () {
  // Get form values
  const roleKeywordsInput = document.getElementById('roleKeywords')?.value || '';
  const roleKeywords = roleKeywordsInput.split(',').map(k => k.trim()).filter(k => k);

  const skillsInput = document.getElementById('userSkills')?.value || '';
  const skills = skillsInput.split(',').map(s => s.trim()).filter(s => s);

  const locationSelects = document.querySelectorAll('#preferredLocations option:checked');
  const preferredLocations = Array.from(locationSelects).map(opt => opt.value);

  const modeCheckboxes = document.querySelectorAll('input[name="preferredMode"]:checked');
  const preferredMode = Array.from(modeCheckboxes).map(cb => cb.value);

  const experienceLevel = document.getElementById('experienceLevel')?.value || '';
  const minMatchScore = parseInt(document.getElementById('minMatchScore')?.value || '40');

  // Save to localStorage
  const preferences = {
    roleKeywords,
    preferredLocations,
    preferredMode,
    experienceLevel,
    skills,
    minMatchScore
  };

  savePreferences(preferences);

  // Show success message
  alert('Preferences saved successfully! Match scores will now be calculated.');

  // Navigate to dashboard
  window.location.hash = '#/dashboard';
};

// ============================================
// DIGEST GLOBAL FUNCTIONS
// ============================================

window.generateDigest = function () {
  const today = getTodayDateString();
  const jobs = generateDigestJobs();
  saveDigestForDate(today, jobs);
  navigateTo('/digest');
};

window.regenerateDigest = function () {
  const today = getTodayDateString();
  const key = `jobTrackerDigest_${today}`;
  localStorage.removeItem(key);
  generateDigest();
};

window.copyDigestToClipboard = function () {
  const today = getTodayDateString();
  const digest = getDigestForDate(today);

  if (!digest) return;

  const text = formatDigestAsText(digest);

  // Copy to clipboard
  navigator.clipboard.writeText(text).then(() => {
    alert('Digest copied to clipboard!');
  }).catch(err => {
    console.error('Failed to copy:', err);
    alert('Failed to copy to clipboard. Please try again.');
  });
};

window.createEmailDraft = function () {
  const today = getTodayDateString();
  const digest = getDigestForDate(today);

  if (!digest) return;

  const text = formatDigestAsText(digest);
  const subject = 'My 9AM Job Digest';
  const body = encodeURIComponent(text);

  // Create mailto link
  const mailtoLink = `mailto:?subject=${encodeURIComponent(subject)}&body=${body}`;

  // Open email client
  window.location.href = mailtoLink;
};


// ============================================
// PAGE RENDERERS
// ============================================

// Landing Page (/)
function renderLanding() {
  return `
    <div class="jnt-landing">
      <div class="jnt-landing__content">
        <h1 class="jnt-landing__headline">Stop Missing The Right Jobs.</h1>
        <p class="jnt-landing__subtext">Precision-matched job discovery delivered daily at 9AM.</p>
        <a href="#/settings" class="kn-btn kn-btn--primary jnt-landing__cta">Start Tracking</a>
      </div>
    </div>
  `;
}

// Settings Page
function renderSettings() {
  const prefs = getPreferences() || {};
  const locations = getUniqueLocations();

  return `
    <div class="jnt-settings">
      <div class="jnt-settings__header">
        <h1 class="jnt-settings__title">Preferences</h1>
        <p class="jnt-settings__subtitle">Configure your job tracking preferences for intelligent matching</p>
      </div>
      
      <div class="jnt-settings__form">
        <div class="kn-card">
          <div class="kn-card__body">
            
            <div class="kn-form-group">
              <label class="kn-label">Role Keywords</label>
              <input 
                type="text" 
                class="kn-input" 
                id="roleKeywords"
                placeholder="e.g., React Developer, Backend Engineer, SDE"
                value="${prefs.roleKeywords ? prefs.roleKeywords.join(', ') : ''}"
              >
              <div class="kn-form-hint">Comma-separated job titles or keywords (+25 pts for title match, +15 for description)</div>
            </div>
            
            <div class="kn-form-group">
              <label class="kn-label">Preferred Locations</label>
              <select class="kn-select" id="preferredLocations" multiple size="5">
                ${locations.map(loc => `
                  <option value="${loc}" ${prefs.preferredLocations && prefs.preferredLocations.includes(loc) ? 'selected' : ''}>${loc}</option>
                `).join('')}
              </select>
              <div class="kn-form-hint">Hold Ctrl/Cmd to select multiple (+15 pts per match)</div>
            </div>
            
            <div class="kn-form-group">
              <label class="kn-label">Work Mode Preferences</label>
              <div style="display: flex; flex-direction: column; gap: var(--space-1); margin-top: var(--space-1);">
                <label class="kn-checkbox-wrapper">
                  <input type="checkbox" class="kn-checkbox" name="preferredMode" value="Remote" ${prefs.preferredMode && prefs.preferredMode.includes('Remote') ? 'checked' : ''}>
                  <span class="kn-checkbox-label">Remote</span>
                </label>
                <label class="kn-checkbox-wrapper">
                  <input type="checkbox" class="kn-checkbox" name="preferredMode" value="Hybrid" ${prefs.preferredMode && prefs.preferredMode.includes('Hybrid') ? 'checked' : ''}>
                  <span class="kn-checkbox-label">Hybrid</span>
                </label>
                <label class="kn-checkbox-wrapper">
                  <input type="checkbox" class="kn-checkbox" name="preferredMode" value="Onsite" ${prefs.preferredMode && prefs.preferredMode.includes('Onsite') ? 'checked' : ''}>
                  <span class="kn-checkbox-label">Onsite</span>
                </label>
              </div>
              <div class="kn-form-hint">Select all that work for you (+10 pts per match)</div>
            </div>
            
            <div class="kn-form-group">
              <label class="kn-label">Experience Level</label>
              <select class="kn-select" id="experienceLevel">
                <option value="">Any</option>
                <option value="Fresher" ${prefs.experienceLevel === 'Fresher' ? 'selected' : ''}>Fresher</option>
                <option value="0-1" ${prefs.experienceLevel === '0-1' ? 'selected' : ''}>0-1 years</option>
                <option value="1-3" ${prefs.experienceLevel === '1-3' ? 'selected' : ''}>1-3 years</option>
                <option value="3-5" ${prefs.experienceLevel === '3-5' ? 'selected' : ''}>3-5 years</option>
              </select>
              <div class="kn-form-hint">Your current experience level (+10 pts for exact match)</div>
            </div>
            
            <div class="kn-form-group">
              <label class="kn-label">Your Skills</label>
              <input 
                type="text" 
                class="kn-input" 
                id="userSkills"
                placeholder="e.g., JavaScript, React, Node.js, Python"
                value="${prefs.skills ? prefs.skills.join(', ') : ''}"
              >
              <div class="kn-form-hint">Comma-separated skills you have (+15 pts for any overlap with job requirements)</div>
            </div>
            
            <div class="kn-form-group">
              <label class="kn-label">Minimum Match Score: <span id="minMatchScoreValue">${prefs.minMatchScore || 40}</span>%</label>
              <input 
                type="range" 
                class="jnt-slider" 
                id="minMatchScore"
                min="0" 
                max="100" 
                value="${prefs.minMatchScore || 40}"
                oninput="document.getElementById('minMatchScoreValue').textContent = this.value"
              >
              <div class="kn-form-hint">Jobs below this score can be hidden with the "Show only matches" toggle</div>
            </div>
            
          </div>
          
          <div class="kn-card__footer">
            <button class="kn-btn kn-btn--primary" onclick="saveUserPreferences()">Save Preferences</button>
            <a href="#/dashboard" class="kn-btn kn-btn--secondary">Cancel</a>
          </div>
        </div>
        
        <div class="kn-card" style="margin-top: var(--space-3);">
          <div class="kn-card__body">
            <h3 style="font-size: var(--text-base); font-weight: var(--weight-semibold); margin-bottom: var(--space-2);">How Match Scoring Works</h3>
            <ul style="font-size: var(--text-sm); color: var(--color-text-secondary); line-height: 1.8; padding-left: var(--space-3);">
              <li>+25 points if role keyword appears in job title</li>
              <li>+15 points if role keyword appears in description</li>
              <li>+15 points if location matches your preferences</li>
              <li>+10 points if work mode matches your preferences</li>
              <li>+10 points if experience level matches exactly</li>
              <li>+15 points if any of your skills match job requirements</li>
              <li>+5 points if job was posted within 2 days</li>
              <li>+5 points if source is LinkedIn</li>
            </ul>
            <p style="font-size: var(--text-sm); color: var(--color-text-muted); margin-top: var(--space-2);">Maximum score: 100 points</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Dashboard Page
function renderDashboard() {
  const filteredJobs = filterJobs(jobsDataset);
  const hasPrefs = hasPreferences();

  // Check if no matches found
  if (filteredJobs.length === 0) {
    return `
      <div class="jnt-dashboard">
        <div class="jnt-dashboard__header">
          <h1 class="jnt-dashboard__title">Dashboard</h1>
          <p class="jnt-dashboard__subtitle">Your personalized job feed</p>
        </div>
        
        ${renderPreferenceBanner()}
        ${renderFilters()}
        ${hasPrefs ? renderMatchToggle() : ''}
        
        <div class="jnt-empty-state">
          <h3 class="jnt-empty-state__title">No roles match your criteria</h3>
          <p class="jnt-empty-state__message">Adjust filters or lower threshold to see more jobs.</p>
          <div style="display: flex; gap: var(--space-2); margin-top: var(--space-2);">
            <button class="kn-btn kn-btn--secondary" onclick="clearFilters()">Clear Filters</button>
            ${showOnlyMatches ? '<button class="kn-btn kn-btn--secondary" onclick="toggleShowOnlyMatches()">Show All Jobs</button>' : ''}
            <a href="#/settings" class="kn-btn kn-btn--primary">Adjust Preferences</a>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="jnt-dashboard">
      <div class="jnt-dashboard__header">
        <h1 class="jnt-dashboard__title">Dashboard</h1>
        <p class="jnt-dashboard__subtitle">Showing ${filteredJobs.length} job${filteredJobs.length !== 1 ? 's' : ''}</p>
      </div>
      
      ${renderPreferenceBanner()}
      ${renderFilters()}
      ${hasPrefs ? renderMatchToggle() : ''}
      
      <div class="jnt-jobs-grid">
        ${filteredJobs.map(job => renderJobCard(job)).join('')}
      </div>
    </div>
  `;
}

// Saved Page
function renderSaved() {
  const savedJobIds = getSavedJobs();
  const savedJobs = jobsDataset.filter(job => savedJobIds.includes(job.id));

  // Add match scores
  const savedJobsWithScores = savedJobs.map(job => ({
    ...job,
    matchScore: calculateMatchScore(job)
  }));

  if (savedJobsWithScores.length === 0) {
    return `
      <div class="jnt-saved">
        <div class="jnt-saved__header">
          <h1 class="jnt-saved__title">Saved Jobs</h1>
          <p class="jnt-saved__subtitle">Jobs you've bookmarked for later review</p>
        </div>
        
        <div class="jnt-empty-state">
          <h3 class="jnt-empty-state__title">No saved jobs</h3>
          <p class="jnt-empty-state__message">Jobs you save from your dashboard will appear here.</p>
          <a href="#/dashboard" class="kn-btn kn-btn--secondary">Browse Jobs</a>
        </div>
      </div>
    `;
  }

  return `
    <div class="jnt-saved">
      <div class="jnt-saved__header">
        <h1 class="jnt-saved__title">Saved Jobs</h1>
        <p class="jnt-saved__subtitle">${savedJobsWithScores.length} saved job${savedJobsWithScores.length !== 1 ? 's' : ''}</p>
      </div>
      
      <div class="jnt-jobs-grid">
        ${savedJobsWithScores.map(job => renderJobCard(job)).join('')}
      </div>
    </div>
  `;
}

// Digest Page
function renderDigest() {
  const hasPrefs = hasPreferences();

  // If no preferences, show blocking message
  if (!hasPrefs) {
    return `
      <div class="jnt-digest">
        <div class="jnt-digest__header">
          <h1 class="jnt-digest__title">Daily Digest</h1>
          <p class="jnt-digest__subtitle">Your curated job matches delivered at 9AM</p>
        </div>
        
        <div class="jnt-empty-state">
          <h3 class="jnt-empty-state__title">Set preferences to generate a personalized digest</h3>
          <p class="jnt-empty-state__message">Configure your job preferences to receive a daily digest of top matching jobs.</p>
          <a href="#/settings" class="kn-btn kn-btn--primary">Set Preferences</a>
        </div>
      </div>
    `;
  }

  // Check if digest exists for today
  const today = getTodayDateString();
  const digest = getDigestForDate(today);

  // If no digest generated yet, show generate button
  if (!digest) {
    return `
      <div class="jnt-digest">
        <div class="jnt-digest__header">
          <h1 class="jnt-digest__title">Daily Digest</h1>
          <p class="jnt-digest__subtitle">Your curated job matches delivered at 9AM</p>
        </div>
        
        <div class="jnt-digest__generate">
          <div class="kn-card">
            <div class="kn-card__body" style="text-align: center; padding: var(--space-4);">
              <h3 style="font-size: var(--text-lg); margin-bottom: var(--space-2);">Ready to generate your digest?</h3>
              <p style="color: var(--color-text-secondary); margin-bottom: var(--space-3);">
                We'll select the top 10 jobs matching your preferences.
              </p>
              <button class="kn-btn kn-btn--primary" onclick="generateDigest()">
                Generate Today's 9AM Digest (Simulated)
              </button>
              <p style="font-size: var(--text-xs); color: var(--color-text-muted); margin-top: var(--space-2);">
                Demo Mode: Daily 9AM trigger simulated manually.
              </p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Render existing digest
  return renderDigestView(digest);
}

// Render digest view (email-style layout)
function renderDigestView(digest) {
  const { date, jobs } = digest;
  const formattedDate = formatDigestDate(date);

  if (jobs.length === 0) {
    return `
      <div class="jnt-digest">
        <div class="jnt-digest__header">
          <h1 class="jnt-digest__title">Daily Digest</h1>
          <p class="jnt-digest__subtitle">${formattedDate}</p>
        </div>
        
        <div class="jnt-empty-state">
          <h3 class="jnt-empty-state__title">No matching roles today</h3>
          <p class="jnt-empty-state__message">Check again tomorrow or adjust your preferences to see more matches.</p>
          <div style="display: flex; gap: var(--space-2); margin-top: var(--space-2);">
            <a href="#/settings" class="kn-btn kn-btn--primary">Adjust Preferences</a>
            <button class="kn-btn kn-btn--secondary" onclick="regenerateDigest()">Regenerate Digest</button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="jnt-digest">
      <div class="jnt-digest__header">
        <h1 class="jnt-digest__title">Daily Digest</h1>
        <p class="jnt-digest__subtitle">${formattedDate}</p>
      </div>
      
      <div class="jnt-digest__actions">
        <button class="kn-btn kn-btn--secondary kn-btn--small" onclick="copyDigestToClipboard()">
          📋 Copy Digest to Clipboard
        </button>
        <button class="kn-btn kn-btn--secondary kn-btn--small" onclick="createEmailDraft()">
          ✉️ Create Email Draft
        </button>
        <button class="kn-btn kn-btn--secondary kn-btn--small" onclick="regenerateDigest()">
          🔄 Regenerate
        </button>
      </div>
      
      <div class="jnt-digest__email-card">
        <div class="jnt-digest__email-header">
          <h2 class="jnt-digest__email-title">Top ${jobs.length} Jobs For You — 9AM Digest</h2>
          <p class="jnt-digest__email-date">${formattedDate}</p>
        </div>
        
        <div class="jnt-digest__email-body">
          ${jobs.map((job, index) => renderDigestJobCard(job, index + 1)).join('')}
        </div>
        
        <div class="jnt-digest__email-footer">
          <p>This digest was generated based on your preferences.</p>
          <p style="font-size: var(--text-xs); color: var(--color-text-muted); margin-top: var(--space-1);">
            Demo Mode: Daily 9AM trigger simulated manually.
          </p>
        </div>
      </div>

      <div class="jnt-status-history">
        <h3 class="jnt-status-history__title">Recent Status Updates</h3>
        <div class="kn-card">
          <div class="kn-card__body" style="padding: 0;">
            ${renderStatusHistory()}
          </div>
        </div>
      </div>
    </div>
  `;
}

// Render status history list
function renderStatusHistory() {
  const history = getStatusHistory();

  if (history.length === 0) {
    return `<div style="padding: var(--space-3); text-align: center; color: var(--color-text-muted);">No recent status updates.</div>`;
  }

  return history.map(item => `
    <div class="jnt-history-item">
      <div class="jnt-history-item__job">
        <span class="jnt-history-item__title">${item.title}</span>
        <span class="jnt-history-item__meta">${item.company} • ${new Date(item.date).toLocaleDateString()}</span>
      </div>
      <span class="jnt-status-select ${getStatusBadgeClass(item.status)}" style="pointer-events: none; background-image: none; padding-right: 8px;">
        ${item.status}
      </span>
    </div>
  `).join('');
}


// Render individual job in digest
function renderDigestJobCard(job, index) {
  return `
    <div class="jnt-digest__job">
      <div class="jnt-digest__job-number">${index}</div>
      <div class="jnt-digest__job-content">
        <h3 class="jnt-digest__job-title">${job.title}</h3>
        <div class="jnt-digest__job-company">${job.company}</div>
        <div class="jnt-digest__job-meta">
          <span>📍 ${job.location}</span>
          <span>•</span>
          <span>💼 ${job.experience}</span>
          <span>•</span>
          <span class="jnt-match-badge ${getMatchScoreBadgeClass(job.matchScore)}">${job.matchScore}% Match</span>
        </div>
      </div>
      <div class="jnt-digest__job-action">
        <a href="${job.applyUrl}" target="_blank" class="kn-btn kn-btn--primary kn-btn--small">Apply</a>
      </div>
    </div>
  `;
}


// ============================================
// PROOF & SUBMISSION LOGIC
// ============================================

const submissionSteps = [
  { id: 1, label: 'Design System & Layout', description: 'Core aesthetic and responsive foundation' },
  { id: 2, label: 'Job Feed Dashboard', description: 'Main interaction hub with filtering' },
  { id: 3, label: 'Matching Logic Engine', description: 'Intelligent scoring based on user preferences' },
  { id: 4, label: 'Persistence Management', description: 'localStorage integration for all user data' },
  { id: 5, label: 'Insight Delivery System', description: 'Daily 9AM digest and simulation' },
  { id: 6, label: 'Lifecycle tracking', description: 'Job status updates and history logs' },
  { id: 7, label: 'System Integrity Verification', description: '10-point test checklist enforcement' },
  { id: 8, label: 'Artifact Submission', description: 'Lovable, GitHub, and Live Deployment links' }
];

function getProjectArtifacts() {
  const stored = localStorage.getItem('jobTrackerArtifacts');
  return stored ? JSON.parse(stored) : { lovable: '', github: '', deployed: '' };
}

function saveProjectArtifacts(artifacts) {
  localStorage.setItem('jobTrackerArtifacts', JSON.stringify(artifacts));
}

function isStepCompleted(stepId) {
  switch (stepId) {
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
      return true; // Core features implemented
    case 7:
      return isAllTestsPassed();
    case 8:
      const arts = getProjectArtifacts();
      return isValidUrl(arts.lovable) && isValidUrl(arts.github) && isValidUrl(arts.deployed);
    default:
      return false;
  }
}

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

window.updateArtifact = function (key, value) {
  const artifacts = getProjectArtifacts();
  artifacts[key] = value;
  saveProjectArtifacts(artifacts);

  // Surgical DOM updates to prevent focus loss
  const input = document.querySelector(`input[oninput*="'${key}'"]`);
  if (input) {
    const group = input.closest('.kn-form-group');
    let hint = group.querySelector('.kn-form-hint');

    if (value && !isValidUrl(value)) {
      if (!hint) {
        hint = document.createElement('div');
        hint.className = 'kn-form-hint';
        hint.style.color = 'var(--color-error)';
        hint.innerText = 'Please enter a valid URL';
        group.appendChild(hint);
      }
    } else if (hint) {
      hint.remove();
    }
  }

  // Update Summary Card
  const completedSteps = submissionSteps.filter(s => isStepCompleted(s.id)).length;
  const totalSteps = submissionSteps.length;
  const summaryBadge = document.querySelector('.jnt-proof .kn-card__header .kn-badge');
  if (summaryBadge) {
    summaryBadge.innerText = `${completedSteps} / ${totalSteps} Completed`;
    summaryBadge.className = `kn-badge ${completedSteps === totalSteps ? 'kn-badge--success' : 'kn-badge--info'}`;
  }

  // Update Step List
  const stepItems = document.querySelectorAll('.jnt-step-item');
  submissionSteps.forEach((step, idx) => {
    if (stepItems[idx]) {
      const statusDiv = stepItems[idx].querySelector('.jnt-step-item__status');
      const isDone = isStepCompleted(step.id);
      statusDiv.innerHTML = isDone ?
        '<span class="jnt-step-badge jnt-step-badge--completed">Completed</span>' :
        '<span class="jnt-step-badge jnt-step-badge--pending">Pending</span>';
    }
  });
};

window.copyFinalSubmission = function () {
  const arts = getProjectArtifacts();
  const text = `------------------------------------------
Job Notification Tracker — Final Submission

Lovable Project:
${arts.lovable || 'Not provided'}

GitHub Repository:
${arts.github || 'Not provided'}

Live Deployment:
${arts.deployed || 'Not provided'}

Core Features:
- Intelligent match scoring
- Daily digest simulation
- Status tracking
- Test checklist enforced
------------------------------------------`;

  navigator.clipboard.writeText(text).then(() => {
    showToast('Final submission copied to clipboard');
  });
};

// Proof Page
function renderProof() {
  const artifacts = getProjectArtifacts();
  const completedSteps = submissionSteps.filter(s => isStepCompleted(s.id)).length;
  const totalSteps = submissionSteps.length;

  return `
    <div class="jnt-proof">
      <div class="jnt-proof__header">
        <h1 class="jnt-proof__title">Project 1 — Job Notification Tracker</h1>
        <p class="jnt-proof__subtitle">Artifact collection and final system verification</p>
      </div>

      <div class="kn-grid kn-grid--2">
        <!-- Section A: Step Completion Summary -->
        <div class="kn-card">
          <div class="kn-card__header">
            <h2 class="kn-card__title">Step Completion Summary</h2>
            <span class="kn-badge ${completedSteps === totalSteps ? 'kn-badge--success' : 'kn-badge--info'}">
              ${completedSteps} / ${totalSteps} Completed
            </span>
          </div>
          <div class="kn-card__body">
            <div class="jnt-steps-list">
              ${submissionSteps.map(step => `
                <div class="jnt-step-item">
                  <div class="jnt-step-item__status">
                    ${isStepCompleted(step.id) ?
      '<span class="jnt-step-badge jnt-step-badge--completed">Completed</span>' :
      '<span class="jnt-step-badge jnt-step-badge--pending">Pending</span>'
    }
                  </div>
                  <div class="jnt-step-item__info">
                    <div class="jnt-step-item__label">${step.label}</div>
                    <div class="jnt-step-item__desc">${step.description}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Section B: Artifact Collection -->
        <div class="kn-card">
          <div class="kn-card__header">
            <h2 class="kn-card__title">Artifact Collection</h2>
          </div>
          <div class="kn-card__body">
            <div class="kn-form-group">
              <label class="kn-label">Lovable Project Link</label>
              <input type="url" class="kn-input" placeholder="https://lovable.dev/projects/..." 
                value="${artifacts.lovable}" oninput="updateArtifact('lovable', this.value)">
              ${artifacts.lovable && !isValidUrl(artifacts.lovable) ? '<div class="kn-form-hint" style="color: var(--color-error)">Please enter a valid URL</div>' : ''}
            </div>
            
            <div class="kn-form-group">
              <label class="kn-label">GitHub Repository Link</label>
              <input type="url" class="kn-input" placeholder="https://github.com/user/repo" 
                value="${artifacts.github}" oninput="updateArtifact('github', this.value)">
              ${artifacts.github && !isValidUrl(artifacts.github) ? '<div class="kn-form-hint" style="color: var(--color-error)">Please enter a valid URL</div>' : ''}
            </div>

            <div class="kn-form-group">
              <label class="kn-label">Deployed URL</label>
              <input type="url" class="kn-input" placeholder="https://project.vercel.app" 
                value="${artifacts.deployed}" oninput="updateArtifact('deployed', this.value)">
              ${artifacts.deployed && !isValidUrl(artifacts.deployed) ? '<div class="kn-form-hint" style="color: var(--color-error)">Please enter a valid URL</div>' : ''}
            </div>
          </div>
          <div class="kn-card__footer">
            <button class="kn-btn kn-btn--primary kn-btn--full" onclick="copyFinalSubmission()">
              Copy Final Submission
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ============================================
// TEST CHECKLIST LOGIC
// ============================================

const checklistItems = [
  { label: 'Preferences persist after refresh', hint: 'Set preferences, refresh page, and verify they are still there.' },
  { label: 'Match score calculates correctly', hint: 'Verify match score badge matches the specified rules for a job.' },
  { label: '"Show only matches" toggle works', hint: 'Enable toggle and verify jobs below threshold are hidden.' },
  { label: 'Save job persists after refresh', hint: 'Save a job, refresh, and verify it stays in the saved list.' },
  { label: 'Apply opens in new tab', hint: 'Click Apply and verify it opens a new browser tab.' },
  { label: 'Status update persists after refresh', hint: 'Change job status, refresh, and verify the status remains.' },
  { label: 'Status filter works correctly', hint: 'Filter by "Applied" and verify only applied jobs are shown.' },
  { label: 'Digest generates top 10 by score', hint: 'Generate digest and verify it contains top 10 jobs by match score.' },
  { label: 'Digest persists for the day', hint: 'Generate digest, refresh, and verify the same digest loads.' },
  { label: 'No console errors on main pages', hint: 'Open browser console and verify no red errors appear.' }
];

function getTestChecklist() {
  const stored = localStorage.getItem('jobTrackerTestChecklist');
  return stored ? JSON.parse(stored) : new Array(checklistItems.length).fill(false);
}

window.updateTestItem = function (index, value) {
  const checklist = getTestChecklist();
  checklist[index] = value;
  localStorage.setItem('jobTrackerTestChecklist', JSON.stringify(checklist));
  // Re-render to update summary
  navigateTo('/jt/07-test');
};

window.resetTestChecklist = function () {
  localStorage.removeItem('jobTrackerTestChecklist');
  navigateTo('/jt/07-test');
};

function isAllTestsPassed() {
  const checklist = getTestChecklist();
  return checklist.every(item => item === true);
}

// ============================================
// PAGE RENDERERS (Cont.)
// ============================================

// Test Checklist Page
function renderTestChecklist() {
  const checklist = getTestChecklist();
  const passedCount = checklist.filter(Boolean).length;
  const totalCount = checklistItems.length;
  const isAllPassed = passedCount === totalCount;

  return `
    <div class="jnt-test">
      <div class="jnt-test__header">
        <h1 class="jnt-test__title">Launch Checklist</h1>
        <p class="jnt-test__subtitle">Verify system integrity before distribution</p>
      </div>

      <div class="jnt-test__summary ${isAllPassed ? 'jnt-test__summary--passed' : 'jnt-test__summary--warning'}">
        <div class="jnt-test__summary-info">
          <span class="jnt-test__summary-text">Tests Passed: ${passedCount} / ${totalCount}</span>
          ${!isAllPassed ? '<span class="jnt-test__summary-hint">Resolve all issues before shipping.</span>' : '<span class="jnt-test__summary-hint">System ready for deployment.</span>'}
        </div>
        <button class="kn-btn kn-btn--secondary kn-btn--small" onclick="resetTestChecklist()">Reset Test Status</button>
      </div>

      <div class="kn-card">
        <div class="kn-card__body">
          <div class="jnt-checklist">
            ${checklistItems.map((item, index) => `
              <div class="jnt-checklist__item">
                <label class="kn-checkbox">
                  <input type="checkbox" onchange="updateTestItem(${index}, this.checked)" ${checklist[index] ? 'checked' : ''}>
                  <span class="kn-checkbox-label">
                    ${item.label}
                    <span class="jnt-checklist__tooltip" title="${item.hint}">ⓘ</span>
                  </span>
                </label>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="kn-card__footer" style="padding: var(--space-3); border-top: 1px solid var(--color-border); display: flex; justify-content: flex-end;">
          <a href="#/jt/08-ship" class="kn-btn ${isAllPassed ? 'kn-btn--primary' : 'kn-btn--disabled'}">
            Continue to Ship
          </a>
        </div>
      </div>
    </div>
  `;
}

// Ship Page
function renderShip() {
  const checklistPassed = isAllTestsPassed();
  const artifacts = getProjectArtifacts();
  const artifactsProvided = isValidUrl(artifacts.lovable) && isValidUrl(artifacts.github) && isValidUrl(artifacts.deployed);
  const isShipped = checklistPassed && artifactsProvided;

  let statusBadge = '<span class="kn-badge kn-badge--secondary">Not Started</span>';
  if (isShipped) {
    statusBadge = '<span class="kn-badge kn-badge--success">Shipped</span>';
  } else if (checklistPassed || artifactsProvided || getTestChecklist().some(Boolean)) {
    statusBadge = '<span class="kn-badge kn-badge--info">In Progress</span>';
  }

  if (!checklistPassed || !artifactsProvided) {
    return `
      <div class="jnt-ship">
        <div class="jnt-ship__header">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <h1 class="jnt-ship__title">Ship Lock Active</h1>
            ${statusBadge}
          </div>
          <p class="jnt-ship__subtitle">Security protocol: System must pass all verification steps</p>
        </div>
        
        <div class="jnt-empty-state">
          <div style="font-size: 48px; margin-bottom: var(--space-2);">🔒</div>
          <h3 class="jnt-empty-state__title">Verification Required</h3>
          <p class="jnt-empty-state__message">To unlock shipping, you must:<br>
          1. Pass all 10 items in the launch checklist (${isAllTestsPassed() ? '✅' : '❌'})<br>
          2. Provide all 3 valid project artifacts (${artifactsProvided ? '✅' : '❌'})</p>
          <div style="display: flex; gap: var(--space-2); margin-top: var(--space-2);">
            <a href="#/jt/07-test" class="kn-btn kn-btn--primary">Go to Launch Checklist</a>
            <a href="#/jt/proof" class="kn-btn kn-btn--secondary">Go to Proof Page</a>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="jnt-ship">
      <div class="jnt-ship__header">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <h1 class="jnt-ship__title">Ready to Ship</h1>
          ${statusBadge}
        </div>
        <p class="jnt-ship__subtitle">System integrity verified. Distribution authorized.</p>
      </div>

      <div class="kn-card jnt-ship__success-card">
        <div class="kn-card__body" style="text-align: center; padding: var(--space-4);">
          <div style="font-size: 48px; margin-bottom: var(--space-2);">🚀</div>
          <h2 style="font-family: var(--font-serif); margin-bottom: var(--space-2);">Deployment Ready</h2>
          <p style="color: var(--color-text-secondary); margin-bottom: var(--space-4);">
            All regression tests passed and artifacts collected. The Job Notification Tracker is stable and functional.
          </p>
          <p class="jnt-ship__success-msg">Project 1 Shipped Successfully.</p>
          <div style="display: flex; gap: var(--space-2); justify-content: center; margin-top: var(--space-4);">
            <a href="#/dashboard" class="kn-btn kn-btn--primary">Back to Dashboard</a>
            <button class="kn-btn kn-btn--secondary" onclick="alert('System distribution phase activated.')">Execute Ship</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ============================================
// ROUTING LOGIC
// ============================================

// Route definitions
const routes = {
  '/': renderLanding,
  '/dashboard': renderDashboard,
  '/settings': renderSettings,
  '/saved': renderSaved,
  '/digest': renderDigest,
  '/jt/proof': renderProof,
  '/jt/07-test': renderTestChecklist,
  '/jt/08-ship': renderShip
};


// Update active navigation link
function updateActiveLink(route) {
  const links = document.querySelectorAll('.jnt-nav__link');

  links.forEach(link => {
    const linkRoute = link.getAttribute('data-route');

    // Special handling for landing page
    if (route === '/' && linkRoute === '/') {
      link.classList.remove('active');
    } else if (linkRoute === route) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// Navigate to route
function navigateTo(route) {
  // Get renderer for route
  const renderer = routes[route] || routes['/'];

  // Render content
  const content = document.getElementById('appContent');
  if (content) {
    content.innerHTML = renderer();
  }

  // Attach filter event listeners if on dashboard
  if (route === '/dashboard') {
    attachFilterListeners();
  }

  // Update active link
  updateActiveLink(route);

  // Close mobile menu if open
  const navLinks = document.getElementById('navLinks');
  const navToggle = document.getElementById('navToggle');
  if (navLinks && navToggle) {
    navLinks.classList.remove('active');
    navToggle.classList.remove('active');
  }

  // Scroll to top
  window.scrollTo(0, 0);
}

// Attach filter event listeners
function attachFilterListeners() {
  const filterKeyword = document.getElementById('filterKeyword');
  const filterLocation = document.getElementById('filterLocation');
  const filterMode = document.getElementById('filterMode');
  const filterExperience = document.getElementById('filterExperience');
  const filterSource = document.getElementById('filterSource');
  const filterStatus = document.getElementById('filterStatus');
  const filterSort = document.getElementById('filterSort');

  if (filterKeyword) { filterKeyword.addEventListener('input', applyFilters); }
  if (filterLocation) { filterLocation.addEventListener('change', applyFilters); }
  if (filterMode) { filterMode.addEventListener('change', applyFilters); }
  if (filterExperience) { filterExperience.addEventListener('change', applyFilters); }
  if (filterSource) { filterSource.addEventListener('change', applyFilters); }
  if (filterStatus) { filterStatus.addEventListener('change', applyFilters); }
  if (filterSort) { filterSort.addEventListener('change', applyFilters); }
}

// Handle hash change
function handleRouteChange() {
  const hash = window.location.hash.slice(1) || '/';
  navigateTo(hash);
}

// Mobile menu toggle
function initMobileMenu() {
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close menu when clicking a link
    const links = document.querySelectorAll('.jnt-nav__link');
    links.forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        navToggle.classList.remove('active');
      });
    });
  }
}

// Initialize router
function initRouter() {
  // Listen for hash changes
  window.addEventListener('hashchange', handleRouteChange);

  // Initialize mobile menu
  initMobileMenu();

  // Handle initial route
  handleRouteChange();
}

// Start router when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRouter);
} else {
  initRouter();
}
