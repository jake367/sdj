// Global Data Storage
let candidates = [];
let savedSearches = [];
let currentEditingCandidate = null;

// Initialize Dashboard
// Tab Navigation
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const targetTab = this.dataset.tab;
            
            // Remove active class from all buttons and panes
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabPanes.forEach(pane => pane.classList.remove('active'));
            
            // Add active class to clicked button and corresponding pane
            this.classList.add('active');
            const targetPane = document.getElementById(targetTab);
            if (targetPane) {
                targetPane.classList.add('active');
            }
            
            // Refresh data when switching to certain tabs
            if (targetTab === 'candidates') {
                updateCandidatesTable();
            } else if (targetTab === 'pipeline') {
                updatePipeline();
            } else if (targetTab === 'analytics') {
                updateAnalytics();
            } else if (targetTab === 'saved-searches') {
                updateSavedSearchesTable();
            }
        });
    });
}

// JakedIn Search Builder
function initializeJakedIn() {
    const generateBtn = document.getElementById('generate-queries');
    if (generateBtn) {
        generateBtn.addEventListener('click', generateQueries);
    }
}

function generateQueries() {
    const formData = {
        targetSite: document.getElementById('target-site').value,
        roleContext: document.getElementById('role-context').value,
        titlesInclude: document.getElementById('titles-include').value,
        titlesExclude: document.getElementById('titles-exclude').value,
        aiKeywords: document.getElementById('ai-keywords').value,
        productKeywords: document.getElementById('product-keywords').value,
        techKeywords: document.getElementById('tech-keywords').value,
        domains: document.getElementById('domains').value,
        locations: document.getElementById('locations').value,
        dateAfter: document.getElementById('date-after').value,
        dateBefore: document.getElementById('date-before').value,
        extraWords: document.getElementById('extra-words').value,
        excludeWords: document.getElementById('exclude-words').value
    };

    const queries = buildSearchQueries(formData);
    displayQueries(queries, formData);
}

function buildSearchQueries(data) {
    const baseQuery = `site:${data.targetSite}`;
    
    // Build include terms
    const includeTerms = [];
    if (data.titlesInclude) {
        const titles = data.titlesInclude.split(',').map(t => `"${t.trim()}"`);
        includeTerms.push(`(${titles.join(' OR ')})`);
    }
    if (data.aiKeywords) {
        const keywords = data.aiKeywords.split(',').map(k => `"${k.trim()}"`);
        includeTerms.push(`(${keywords.join(' OR ')})`);
    }
    if (data.productKeywords) {
        const keywords = data.productKeywords.split(',').map(k => `"${k.trim()}"`);
        includeTerms.push(`(${keywords.join(' OR ')})`);
    }
    if (data.locations) {
        const locations = data.locations.split(',').map(l => `"${l.trim()}"`);
        includeTerms.push(`(${locations.join(' OR ')})`);
    }

    // Build exclude terms
    const excludeTerms = [];
    if (data.titlesExclude) {
        const titles = data.titlesExclude.split(',').map(t => `-"${t.trim()}"`);
        excludeTerms.push(...titles);
    }
    if (data.excludeWords) {
        const words = data.excludeWords.split(',').map(w => `-"${w.trim()}"`);
        excludeTerms.push(...words);
    }

    // Build date range
    let dateRange = '';
    if (data.dateAfter && data.dateBefore) {
        dateRange = ` after:${data.dateAfter} before:${data.dateBefore}`;
    } else if (data.dateAfter) {
        dateRange = ` after:${data.dateAfter}`;
    } else if (data.dateBefore) {
        dateRange = ` before:${data.dateBefore}`;
    }

    // Generate three variants
    const focused = `${baseQuery} ${includeTerms.slice(0, 2).join(' ')} ${excludeTerms.join(' ')}${dateRange}`;
    
    const broader = `${baseQuery} ${includeTerms.slice(0, 3).join(' ')} ${excludeTerms.slice(0, -1).join(' ')}${dateRange}`;
    
    const experimental = `${baseQuery} ${includeTerms.join(' ')} ${data.extraWords ? `"${data.extraWords}"` : ''} ${excludeTerms.slice(0, 1).join(' ')}${dateRange}`;

    return {
        focused: focused.replace(/\s+/g, ' ').trim(),
        broader: broader.replace(/\s+/g, ' ').trim(),
        experimental: experimental.replace(/\s+/g, ' ').trim()
    };
}

function displayQueries(queries, formData) {
    const outputDiv = document.getElementById('query-output');
    const variantsDiv = document.getElementById('query-variants');
    
    if (!outputDiv || !variantsDiv) return;
    
    outputDiv.classList.remove('hidden');
    
    variantsDiv.innerHTML = Object.keys(queries).map(variant => `
        <div class="query-variant">
            <h4>
                ${variant.charAt(0).toUpperCase() + variant.slice(1)} Query
                <button class="btn btn--secondary save-search-btn" onclick="openSaveSearchModal('${variant}', \`${queries[variant]}\`, '${formData.targetSite}')">
                    Save Search
                </button>
            </h4>
            <div class="query-text">${queries[variant]}</div>
            <div class="query-actions">
                <button class="btn btn--primary" onclick="copyToClipboard(\`${queries[variant]}\`)">Copy</button>
                <button class="btn btn--secondary" onclick="openInGoogle(\`${queries[variant]}\`)">Open in Google</button>
            </div>
        </div>
    `).join('');
}

function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            console.log('Query copied to clipboard');
        }).catch(err => {
            console.error('Failed to copy: ', err);
            fallbackCopyTextToClipboard(text);
        });
    } else {
        fallbackCopyTextToClipboard(text);
    }
}

function fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
        document.execCommand('copy');
        console.log('Query copied to clipboard (fallback)');
    } catch (err) {
        console.error('Fallback copy failed: ', err);
    }
    document.body.removeChild(textArea);
}

function openInGoogle(query) {
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    window.open(googleUrl, '_blank');
}

// Save Search Modal
function openSaveSearchModal(variant, query, targetSite) {
    const modal = document.getElementById('save-search-modal');
    const searchNameInput = document.getElementById('search-name');
    
    if (!modal || !searchNameInput) return;
    
    // Store current search data
    modal.dataset.variant = variant;
    modal.dataset.query = query;
    modal.dataset.targetSite = targetSite;
    
    searchNameInput.value = `${variant.charAt(0).toUpperCase() + variant.slice(1)} - VP Product`;
    
    modal.classList.remove('hidden');
    searchNameInput.focus();
}

function closeSaveSearchModal() {
    const modal = document.getElementById('save-search-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Initialize save search form
document.addEventListener('DOMContentLoaded', function() {
    const saveSearchForm = document.getElementById('save-search-form');
    if (saveSearchForm) {
        saveSearchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const modal = document.getElementById('save-search-modal');
            const searchName = document.getElementById('search-name').value;
            
            if (!modal || !searchName) return;
            
            const searchData = {
                id: Date.now(),
                name: searchName,
                variant: modal.dataset.variant,
                query: modal.dataset.query,
                targetSite: modal.dataset.targetSite,
                createdAt: new Date().toISOString()
            };
            
            savedSearches.push(searchData);
            updateSavedSearchesTable();
            closeSaveSearchModal();
        });
    }
});

// Candidate Management
function initializeCandidates() {
    updateCandidatesTable();
    
    // Initialize candidate form
    const candidateForm = document.getElementById('candidate-form');
    if (candidateForm) {
        candidateForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveCandidate();
        });
    }
}

function updateCandidatesTable() {
    const tableDiv = document.getElementById('candidates-table');
    if (!tableDiv) return;
    
    if (candidates.length === 0) {
        tableDiv.innerHTML = '<div class="empty-state">No candidates added yet. Click "Add Candidate" to get started.</div>';
        return;
    }
    
    const tableHTML = `
        <div class="candidates-table">
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Title</th>
                        <th>Company</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Source</th>
                        <th>Resume</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${candidates.map(candidate => `
                        <tr>
                            <td>${candidate.name}</td>
                            <td>${candidate.title}</td>
                            <td>${candidate.company}</td>
                            <td>${candidate.location}</td>
                            <td><span class="status status--info">${candidate.status}</span></td>
                            <td>${candidate.source}</td>
                            <td>${candidate.resumeUrl ? `<a href="${candidate.resumeUrl}" target="_blank" class="resume-link">View Resume</a>` : '-'}</td>
                            <td>
                                <div class="table-actions">
                                    <button class="btn btn--secondary" onclick="editCandidate(${candidate.id})">Edit</button>
                                    <button class="btn btn--outline" onclick="deleteCandidate(${candidate.id})">Delete</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    tableDiv.innerHTML = tableHTML;
}

function openAddCandidateModal() {
    currentEditingCandidate = null;
    const modalTitle = document.getElementById('modal-title');
    const candidateForm = document.getElementById('candidate-form');
    const modal = document.getElementById('add-candidate-modal');
    const nameInput = document.getElementById('candidate-name');
    
    if (modalTitle) modalTitle.textContent = 'Add Candidate';
    if (candidateForm) candidateForm.reset();
    if (modal) modal.classList.remove('hidden');
    if (nameInput) nameInput.focus();
}

function editCandidate(candidateId) {
    currentEditingCandidate = candidates.find(c => c.id === candidateId);
    if (!currentEditingCandidate) return;
    
    const modalTitle = document.getElementById('modal-title');
    if (modalTitle) modalTitle.textContent = 'Edit Candidate';
    
    // Fill form fields
    const fields = [
        'candidate-name', 'candidate-title', 'candidate-company', 
        'candidate-location', 'candidate-skills', 'candidate-status',
        'candidate-source', 'candidate-notes'
    ];
    
    fields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            const fieldName = fieldId.replace('candidate-', '');
            field.value = currentEditingCandidate[fieldName] || '';
        }
    });
    
    const modal = document.getElementById('add-candidate-modal');
    if (modal) modal.classList.remove('hidden');
}

function deleteCandidate(candidateId) {
    if (confirm('Are you sure you want to delete this candidate?')) {
        candidates = candidates.filter(c => c.id !== candidateId);
        updateCandidatesTable();
        updatePipeline();
        updateAnalytics();
    }
}

function saveCandidate() {
    const formData = {
        name: getValue('candidate-name'),
        title: getValue('candidate-title'),
        company: getValue('candidate-company'),
        location: getValue('candidate-location'),
        skills: getValue('candidate-skills'),
        status: getValue('candidate-status'),
        source: getValue('candidate-source'),
        notes: getValue('candidate-notes')
    };
    
    function getValue(id) {
        const el = document.getElementById(id);
        return el ? el.value : '';
    }
    
    // Handle resume upload
    const resumeFile = document.getElementById('candidate-resume');
    let resumeUrl = null;
    if (resumeFile && resumeFile.files[0]) {
        resumeUrl = URL.createObjectURL(resumeFile.files[0]);
    }
    
    if (currentEditingCandidate) {
        // Update existing candidate
        Object.assign(currentEditingCandidate, formData);
        if (resumeUrl) {
            // Clean up old URL if exists
            if (currentEditingCandidate.resumeUrl) {
                URL.revokeObjectURL(currentEditingCandidate.resumeUrl);
            }
            currentEditingCandidate.resumeUrl = resumeUrl;
        }
    } else {
        // Add new candidate
        const candidate = {
            id: Date.now(),
            ...formData,
            resumeUrl,
            createdAt: new Date().toISOString()
        };
        candidates.push(candidate);
    }
    
    updateCandidatesTable();
    updatePipeline();
    updateAnalytics();
    closeModal();
}

function closeModal() {
    const modal = document.getElementById('add-candidate-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
    currentEditingCandidate = null;
}

// Pipeline Management
function initializePipeline() {
    updatePipeline();
}

function updatePipeline() {
    const stages = ['Sourced', 'Contacted', 'Screening', 'Interview', 'Offer', 'Hired'];
    const stageCounts = stages.reduce((acc, stage) => {
        acc[stage] = candidates.filter(c => c.status === stage).length;
        return acc;
    }, {});
    
    const pipelineDiv = document.getElementById('pipeline-funnel');
    if (!pipelineDiv) return;
    
    if (candidates.length === 0) {
        pipelineDiv.innerHTML = '<div class="empty-state">No candidates in pipeline yet. Add candidates to see the funnel visualization.</div>';
        return;
    }
    
    const pipelineHTML = stages.map(stage => `
        <div class="pipeline-stage">
            <h4>
                ${stage}
                <span class="stage-count">${stageCounts[stage]}</span>
            </h4>
        </div>
    `).join('');
    
    pipelineDiv.innerHTML = pipelineHTML;
}

// Analytics
function initializeAnalytics() {
    updateAnalytics();
}

function updateAnalytics() {
    const analyticsDiv = document.getElementById('analytics-content');
    if (!analyticsDiv) return;
    
    if (candidates.length === 0) {
        analyticsDiv.innerHTML = '<div class="empty-state">No data available yet. Add candidates to see analytics and insights.</div>';
        return;
    }
    
    const totalCandidates = candidates.length;
    const sources = candidates.reduce((acc, c) => {
        acc[c.source] = (acc[c.source] || 0) + 1;
        return acc;
    }, {});
    
    const stages = candidates.reduce((acc, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
    }, {});
    
    const sourcedCount = candidates.filter(c => c.status === 'Sourced').length;
    const hiredCount = candidates.filter(c => c.status === 'Hired').length;
    const conversionRate = sourcedCount > 0 ? ((hiredCount / sourcedCount) * 100).toFixed(1) : '0';
    
    analyticsDiv.innerHTML = `
        <div class="kpi-grid">
            <div class="kpi-card">
                <h3 class="kpi-value">${totalCandidates}</h3>
                <p class="kpi-label">Total Candidates</p>
            </div>
            <div class="kpi-card">
                <h3 class="kpi-value">${hiredCount}</h3>
                <p class="kpi-label">Hired</p>
            </div>
            <div class="kpi-card">
                <h3 class="kpi-value">${conversionRate}%</h3>
                <p class="kpi-label">Conversion Rate</p>
            </div>
            <div class="kpi-card">
                <h3 class="kpi-value">${Object.keys(sources).length}</h3>
                <p class="kpi-label">Active Sources</p>
            </div>
        </div>
        
        <div class="analytics-grid">
            <div class="analytics-card">
                <h3>Source Distribution</h3>
                <div class="chart-container" style="position: relative; height: 300px;">
                    <canvas id="source-chart"></canvas>
                </div>
            </div>
            <div class="analytics-card">
                <h3>Pipeline Status</h3>
                <div class="chart-container" style="position: relative; height: 300px;">
                    <canvas id="status-chart"></canvas>
                </div>
            </div>
        </div>
    `;
    
    // Create charts after a short delay to ensure DOM is ready
    setTimeout(() => {
        createSourceChart(sources);
        createStatusChart(stages);
    }, 100);
}

function createSourceChart(sources) {
    const ctx = document.getElementById('source-chart');
    if (!ctx || !window.Chart) return;
    
    // Destroy existing chart if it exists
    if (ctx.chart) {
        ctx.chart.destroy();
    }
    
    ctx.chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(sources),
            datasets: [{
                data: Object.values(sources),
                backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function createStatusChart(stages) {
    const ctx = document.getElementById('status-chart');
    if (!ctx || !window.Chart) return;
    
    // Destroy existing chart if it exists
    if (ctx.chart) {
        ctx.chart.destroy();
    }
    
    ctx.chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(stages),
            datasets: [{
                label: 'Candidates',
                data: Object.values(stages),
                backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// Saved Searches Management
function initializeSavedSearches() {
    updateSavedSearchesTable();
}

function updateSavedSearchesTable() {
    const tableDiv = document.getElementById('saved-searches-table');
    if (!tableDiv) return;
    
    if (savedSearches.length === 0) {
        tableDiv.innerHTML = '<div class="empty-state">No saved searches yet. Save searches from the JakedIn tab to see them here.</div>';
        return;
    }
    
    const tableHTML = `
        <div class="saved-searches-table">
            <table>
                <thead>
                    <tr>
                        <th>Search Name</th>
                        <th>Target Site</th>
                        <th>Variant</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${savedSearches.map(search => `
                        <tr>
                            <td>${search.name}</td>
                            <td>${search.targetSite}</td>
                            <td>${search.variant}</td>
                            <td>${new Date(search.createdAt).toLocaleDateString()}</td>
                            <td>
                                <div class="table-actions">
                                    <button class="btn btn--secondary" onclick="copyToClipboard(\`${search.query}\`)">Copy Query</button>
                                    <button class="btn btn--outline" onclick="deleteSavedSearch(${search.id})">Delete</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    tableDiv.innerHTML = tableHTML;
}

function deleteSavedSearch(searchId) {
    if (confirm('Are you sure you want to delete this saved search?')) {
        savedSearches = savedSearches.filter(s => s.id !== searchId);
        updateSavedSearchesTable();
    }
}

// How to Use Tab
function initializeHowToUse() {
    const readmeContent = `JakedIn — X‑Ray Boolean Builder (Single‑File)
================================================

What is it?
-----------
JakedIn is a single HTML file that helps you build reliable, copy‑pastable Google "X‑Ray" search strings
to find people on specific sites (LinkedIn, GitHub, Notion, etc.). You choose a site and set a few filters;
JakedIn outputs three ready‑to‑use Google queries.

Requirements
-----------
• A modern desktop browser (Chrome, Edge, Firefox, or Safari)
• Internet access (you'll paste queries into google.com)

How to run
----------
1) Save the HTML file to your computer (e.g., JakedIn.html).
2) Double‑click to open it in your browser. No install, no servers.

Quick start (2 minutes)
-----------------------
1) Pick a Target site from the dropdown (e.g., linkedin.com).
2) Adjust the filters (titles, keywords, locations, exclusions, dates). Defaults are set for Product Manager @ AI.
3) Click Generate queries.
4) In the Output panel, click Copy on one of the variants.
5) Paste the query into Google and review results.`;

    // Set up README download
    const downloadBtn = document.getElementById('download-readme');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', function() {
            const blob = new Blob([readmeContent], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'README.txt';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }

    // Display README sections
    const readmeSectionsDiv = document.getElementById('readme-sections');
    if (!readmeSectionsDiv) return;
    
    const sections = [
        {
            title: 'What is it?',
            content: 'JakedIn is a single HTML file that helps you build reliable, copy‑pastable Google "X‑Ray" search strings to find people on specific sites (LinkedIn, GitHub, Notion, etc.). You choose a site and set a few filters; JakedIn outputs three ready‑to‑use Google queries.'
        },
        {
            title: 'Requirements',
            content: '• A modern desktop browser (Chrome, Edge, Firefox, or Safari)<br>• Internet access (you\'ll paste queries into google.com)'
        },
        {
            title: 'How to run',
            content: '1) Save the HTML file to your computer (e.g., JakedIn.html).<br>2) Double‑click to open it in your browser. No install, no servers.'
        },
        {
            title: 'Quick start (2 minutes)',
            content: '1) Pick a Target site from the dropdown (e.g., linkedin.com).<br>2) Adjust the filters (titles, keywords, locations, exclusions, dates). Defaults are set for Product Manager @ AI.<br>3) Click Generate queries.<br>4) In the Output panel, click Copy on one of the variants.<br>5) Paste the query into Google and review results.'
        }
    ];
    
    readmeSectionsDiv.innerHTML = sections.map(section => `
        <div class="readme-section">
            <h3>${section.title}</h3>
            <div>${section.content}</div>
        </div>
    `).join('');
}


// --- Supabase integration bootstrap ---
let sessionInitialized = false;

async function sendMagicLink(){
  const email = document.getElementById('email').value;
  const { error } = await supabase.auth.signInWithOtp({ email });
  if(error) alert(error.message); else alert("Magic link sent. Check your email.");
}

supabase.auth.getSession().then(({ data }) => {
  handleSessionChange(data.session);
});
supabase.auth.onAuthStateChange((_event, _session) => {
  handleSessionChange(_session);
});

async function handleSessionChange(session){
  const appRoot = document.getElementById('app-root');
  const authPanel = document.getElementById('auth');
  if(session){
    if(authPanel) authPanel.style.display = 'none';
    if(appRoot) appRoot.style.display = 'block';
    if(!sessionInitialized){
      sessionInitialized = true;
      await loadCandidates();
      await loadSavedSearches();
      // Run existing component initializers (from original file)
      initializeTabs?.();
      initializeJakedIn?.();
      initializeCandidates?.();
      initializePipeline?.();
      initializeAnalytics?.();
      initializeSavedSearches?.();
      initializeHowToUse?.();
    }
  } else {
    if(appRoot) appRoot.style.display = 'none';
    if(authPanel) authPanel.style.display = 'block';
  }
}

async function getUserId(){
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id;
}

// --- Data loaders (replace in-memory fetch) ---
async function loadCandidates(){
  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .order('created_at', { ascending: false });
  if(error){ console.error(error); return; }
  candidates = data || [];
  updateCandidatesTable?.();
  updatePipeline?.();
  updateAnalytics?.();
}

async function loadSavedSearches(){
  const { data, error } = await supabase
    .from('saved_searches')
    .select('*')
    .order('created_at', { ascending: false });
  if(error){ console.error(error); return; }
  savedSearches = data || [];
  updateSavedSearchesTable?.();
}

// --- Candidate CRUD (override) ---
async function saveCandidate() {
  const getValue = id => (document.getElementById(id)?.value || '');
  const formData = {
    user_id: await getUserId(),
    name: getValue('candidate-name'),
    title: getValue('candidate-title'),
    company: getValue('candidate-company'),
    location: getValue('candidate-location'),
    skills: getValue('candidate-skills'),
    status: getValue('candidate-status'),
    source: getValue('candidate-source'),
    notes: getValue('candidate-notes')
  };

  // Resume upload to private bucket 'resumes'
  const resumeFile = document.getElementById('candidate-resume');
  if (resumeFile && resumeFile.files && resumeFile.files[0]) {
    const file = resumeFile.files[0];
    const uid = await getUserId();
    const path = `${uid}/${Date.now()}_${file.name}`;
    const { data: up, error: upErr } = await supabase.storage.from('resumes').upload(path, file);
    if(upErr){ alert(upErr.message); return; }
    formData.resume_path = path;
  }

  if (currentEditingCandidate?.id) {
    const { error } = await supabase.from('candidates').update(formData).eq('id', currentEditingCandidate.id);
    if(error){ alert(error.message); return; }
  } else {
    const { error } = await supabase.from('candidates').insert(formData);
    if(error){ alert(error.message); return; }
  }

  closeModal?.();
  await loadCandidates();
}

async function deleteCandidate(candidateId) {
  const { error } = await supabase.from('candidates').delete().eq('id', candidateId);
  if(error){ alert(error.message); return; }
  await loadCandidates();
}

async function getResumeUrl(path){
  if(!path) return null;
  const { data, error } = await supabase.storage.from('resumes').createSignedUrl(path, 600);
  if(error){ console.error(error); return null; }
  return data.signedUrl;
}

// --- Saved searches ---
async function saveSearch(searchData) {
  const row = {
    user_id: await getUserId(),
    ...searchData,
    created_at: new Date().toISOString()
  };
  const { error } = await supabase.from('saved_searches').insert(row);
  if(error){ alert(error.message); return; }
  await loadSavedSearches();
}

async function deleteSavedSearch(searchId) {
  const { error } = await supabase.from('saved_searches').delete().eq('id', searchId);
  if(error){ alert(error.message); return; }
  await loadSavedSearches();
}
