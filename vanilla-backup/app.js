// Chronos - Timesheet Application Logic with Tabs & Theme Switcher

// --- Constants & Configurations ---
const DEFAULT_PROJECTS = [
    { id: '1', name: 'Internal Work', color: '#6366f1' },
    { id: '2', name: 'Client Project X', color: '#a855f7' },
    { id: '3', name: 'Learning & Development', color: '#10b981' }
];

// Generate sample entries relative to the current week
const getSampleEntries = (projects) => {
    const today = new Date();
    const formatDate = (daysOffset) => {
        const d = new Date();
        d.setDate(today.getDate() - daysOffset);
        return d.toISOString().split('T')[0];
    };
    
    return [
        {
            id: 'sample-1',
            projectId: projects[1].id, // Client Project X
            category: 'Development',
            date: formatDate(0), // Today
            hours: 5.5, // 5 hours 30 mins (5.30)
            description: 'Refactored user dashboard layout, added dark/light theme switcher and separated projects configuration.'
        },
        {
            id: 'sample-2',
            projectId: projects[1].id, // Client Project X
            category: 'Meeting',
            date: formatDate(1), // Yesterday
            hours: 1.5, // 1 hour 30 mins (1.30)
            description: 'Sprint planning and UI design review with client stakeholders.'
        },
        {
            id: 'sample-3',
            projectId: projects[0].id, // Internal Work
            category: 'Admin',
            date: formatDate(2), // 2 days ago
            hours: 4.0, // 4 hours (4.00)
            description: 'Configured project workspaces, created standard design theme tokens and structured stylesheets.'
        },
        {
            id: 'sample-4',
            projectId: projects[2].id, // Learning & Development
            category: 'Research',
            date: formatDate(3), // 3 days ago
            hours: 2.25, // 2 hours 15 mins (2.15)
            description: 'Researched SVG-based donut charts and custom H.MM float-to-decimal conversion functions.'
        }
    ];
};

// --- App State ---
let state = {
    projects: [],
    entries: []
};

// --- Initialization ---
function init() {
    // Initialize Theme
    initTheme();

    // Load from local storage or set defaults
    const storedProjects = localStorage.getItem('chronos_projects');
    const storedEntries = localStorage.getItem('chronos_entries');
    
    if (storedProjects) {
        state.projects = JSON.parse(storedProjects);
    } else {
        state.projects = [...DEFAULT_PROJECTS];
        localStorage.setItem('chronos_projects', JSON.stringify(state.projects));
    }
    
    if (storedEntries) {
        state.entries = JSON.parse(storedEntries);
    } else {
        state.entries = getSampleEntries(state.projects);
        localStorage.setItem('chronos_entries', JSON.stringify(state.entries));
    }
    
    // Set default date in forms to today
    const todayStr = new Date().toISOString().split('T')[0];
    document.getElementById('entry-date').value = todayStr;
    document.getElementById('stat-today-date').textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric'
    });
    
    setupEventListeners();
    renderAll();
    lucide.createIcons();
}

// --- Theme Switcher Logic ---
function initTheme() {
    const savedTheme = localStorage.getItem('chronos_theme') || 'light';
    applyTheme(savedTheme);
}

function applyTheme(theme) {
    const themeIcon = document.getElementById('theme-icon');
    const themeText = document.getElementById('theme-text');
    
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
        if (themeIcon) themeIcon.setAttribute('data-lucide', 'sun');
        if (themeText) themeText.textContent = 'Light Mode';
    } else {
        document.body.classList.remove('dark-theme');
        if (themeIcon) themeIcon.setAttribute('data-lucide', 'moon');
        if (themeText) themeText.textContent = 'Dark Mode';
    }
    
    localStorage.setItem('chronos_theme', theme);
    lucide.createIcons();
}

function toggleTheme() {
    const isDark = document.body.classList.contains('dark-theme');
    applyTheme(isDark ? 'light' : 'dark');
}

// --- LocalStorage Persistence Helper ---
function saveState() {
    localStorage.setItem('chronos_projects', JSON.stringify(state.projects));
    localStorage.setItem('chronos_entries', JSON.stringify(state.entries));
}

// --- Dynamic Hours Parsing (H.MM Input Parser) ---
// Parses "0.30" to 0.5 decimal hours, "1.15" to 1.25 hours, "1.5" to 1.5 hours (1h 30m)
function parseHoursInput(valStr) {
    if (!valStr || isNaN(parseFloat(valStr))) {
        return { decimal: 0, text: '', hours: 0, mins: 0 };
    }
    
    const num = parseFloat(valStr);
    if (num <= 0) return { decimal: 0, text: '', hours: 0, mins: 0 };
    
    if (valStr.includes('.')) {
        const parts = valStr.split('.');
        const h = parseInt(parts[0]) || 0;
        let mStr = parts[1] || '0';
        
        let mins = 0;
        if (mStr.length === 1) {
            if (mStr === '5') {
                mins = 30;
            } else {
                mins = parseInt(mStr) * 10;
            }
        } else {
            mStr = mStr.substring(0, 2);
            mins = parseInt(mStr);
        }
        
        // If minutes are >= 60 (e.g. .75, .80), they probably entered it in standard decimal format.
        if (mins >= 60) {
            const dec = parseFloat(valStr);
            const decHours = Math.floor(dec);
            const decMins = Math.round((dec - decHours) * 60);
            return {
                decimal: dec,
                text: `${decHours}h ${decMins}m`,
                hours: decHours,
                mins: decMins
            };
        } else {
            const decimal = h + (mins / 60);
            return {
                decimal: decimal,
                text: `${h}h ${mins}m`,
                hours: h,
                mins: mins
            };
        }
    } else {
        // Whole number
        const h = parseInt(valStr);
        return {
            decimal: h,
            text: `${h}h 0m`,
            hours: h,
            mins: 0
        };
    }
}

// --- Format Decimal Hours back to readable string ---
function formatDecimalHours(dec) {
    const hours = Math.floor(dec);
    const mins = Math.round((dec - hours) * 60);
    
    if (hours === 0) {
        return `${mins}m`;
    }
    if (mins === 0) {
        return `${hours}h`;
    }
    return `${hours}h ${mins}m`;
}

// --- Convert Decimal back to H.MM representation for input editing ---
function decimalToHMM(dec) {
    const hours = Math.floor(dec);
    const mins = Math.round((dec - hours) * 60);
    if (mins === 0) return hours.toString();
    return `${hours}.${mins.toString().padStart(2, '0')}`;
}

// --- Live Input Preview Helper ---
function setupHoursPreview(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    
    input.addEventListener('input', () => {
        const val = input.value.trim();
        const parsed = parseHoursInput(val);
        if (parsed.text) {
            preview.textContent = `⏱️ interpreted: ${parsed.text} (${parsed.decimal.toFixed(2)} decimal hrs)`;
        } else {
            preview.textContent = '';
        }
    });
}

// --- Event Listeners Setup ---
function setupEventListeners() {
    // Navigation view switching
    const navItems = document.querySelectorAll('.nav-item');
    const viewPanes = document.querySelectorAll('.view-pane');
    const viewTitle = document.getElementById('view-title');
    const viewSubtitle = document.getElementById('view-subtitle');
    
    const viewMeta = {
        dashboard: {
            title: 'Dashboard Workspace',
            subtitle: 'Track your daily project hours instantly. All entries saved in local browser storage.'
        },
        projects: {
            title: 'Project Portfolios',
            subtitle: 'Configure your active project configurations and customize color coding.'
        }
    };
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetView = item.getAttribute('data-view');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            viewPanes.forEach(pane => pane.classList.remove('active'));
            
            item.classList.add('active');
            const activePane = document.getElementById(`${targetView}-view`);
            if (activePane) activePane.classList.add('active');
            
            // Update Title & Subtitle
            if (viewMeta[targetView]) {
                viewTitle.textContent = viewMeta[targetView].title;
                viewSubtitle.textContent = viewMeta[targetView].subtitle;
            }
            
            renderAll();
            lucide.createIcons();
        });
    });

    // Theme Switcher Trigger
    document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

    // Form Submissions
    document.getElementById('log-time-form').addEventListener('submit', handleLogTime);
    document.getElementById('add-project-form').addEventListener('submit', handleAddProject);
    document.getElementById('edit-time-form').addEventListener('submit', handleEditTimeSubmit);
    
    // Project Color Picker Selection
    const colorOptions = document.querySelectorAll('#project-color-picker .color-option');
    colorOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            colorOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
        });
    });
    
    // Live Previews
    setupHoursPreview('entry-hours', 'entry-hours-preview');
    setupHoursPreview('edit-entry-hours', 'edit-entry-hours-preview');
    
    // Filters Event Listeners
    document.getElementById('filter-project').addEventListener('change', renderTimesheetTable);
    document.getElementById('filter-category').addEventListener('change', renderTimesheetTable);
    document.getElementById('filter-search').addEventListener('input', renderTimesheetTable);
    
    // Action Buttons
    document.getElementById('export-csv-btn').addEventListener('click', exportCSV);
    document.getElementById('clear-data-btn').addEventListener('click', clearAllData);
    
    // Modal Close
    document.getElementById('close-modal-btn').addEventListener('click', hideEditModal);
    document.getElementById('cancel-edit-btn').addEventListener('click', hideEditModal);
    document.getElementById('edit-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('edit-modal')) hideEditModal();
    });
}

// --- Toast Notification System ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';
    if (type === 'info') iconName = 'info';
    
    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    // Trigger transition
    setTimeout(() => toast.classList.add('show'), 50);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- Handler Functions ---

// Log new time entry
function handleLogTime(e) {
    e.preventDefault();
    
    const projectId = document.getElementById('entry-project').value;
    const category = document.getElementById('entry-category').value;
    const date = document.getElementById('entry-date').value;
    const rawHours = document.getElementById('entry-hours').value;
    const description = document.getElementById('entry-desc').value.trim();
    
    const parsed = parseHoursInput(rawHours);
    const hours = parsed.decimal;
    
    if (!projectId || !category || !date || hours <= 0 || !description) {
        showToast('Please fill all fields with valid information.', 'error');
        return;
    }
    
    const newEntry = {
        id: 'entry-' + Date.now(),
        projectId,
        category,
        date,
        hours,
        description
    };
    
    state.entries.unshift(newEntry);
    saveState();
    renderAll();
    
    // Reset fields except date and category to keep logging fast
    document.getElementById('entry-hours').value = '';
    document.getElementById('entry-desc').value = '';
    document.getElementById('entry-hours-preview').textContent = '';
    
    showToast('Time entry logged successfully!');
}

// Add new project
function handleAddProject(e) {
    e.preventDefault();
    
    const nameInput = document.getElementById('project-name');
    const name = nameInput.value.trim();
    const activeColorOpt = document.querySelector('#project-color-picker .color-option.active');
    const color = activeColorOpt ? activeColorOpt.getAttribute('data-color') : '#6366f1';
    
    if (!name) {
        showToast('Please enter a valid project name.', 'error');
        return;
    }
    
    // Check duplicates
    if (state.projects.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        showToast('A project with this name already exists.', 'error');
        return;
    }
    
    const newProject = {
        id: 'proj-' + Date.now(),
        name,
        color
    };
    
    state.projects.push(newProject);
    saveState();
    renderAll();
    
    nameInput.value = '';
    showToast(`Project "${name}" created!`);
}

// Delete entry
function deleteEntry(id) {
    if (confirm('Are you sure you want to delete this entry?')) {
        state.entries = state.entries.filter(entry => entry.id !== id);
        saveState();
        renderAll();
        showToast('Entry deleted successfully.', 'info');
    }
}

// Delete project (only if empty)
function deleteProject(id, name) {
    const count = state.entries.filter(e => e.projectId === id).length;
    if (count > 0) {
        showToast(`Cannot delete project "${name}". It has ${count} logs.`, 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to delete project "${name}"?`)) {
        state.projects = state.projects.filter(p => p.id !== id);
        saveState();
        renderAll();
        showToast(`Project "${name}" deleted.`, 'info');
    }
}

// Edit entry modal activation
function showEditModal(id) {
    const entry = state.entries.find(e => e.id === id);
    if (!entry) return;
    
    document.getElementById('edit-entry-id').value = entry.id;
    document.getElementById('edit-entry-project').value = entry.projectId;
    document.getElementById('edit-entry-category').value = entry.category;
    document.getElementById('edit-entry-date').value = entry.date;
    
    // Populate input field with user preferred H.MM format
    const hmmValue = decimalToHMM(entry.hours);
    document.getElementById('edit-entry-hours').value = hmmValue;
    
    // Set live preview on edit modal load
    const parsed = parseHoursInput(hmmValue);
    document.getElementById('edit-entry-hours-preview').textContent = `⏱️ interpreted: ${parsed.text} (${parsed.decimal.toFixed(2)} decimal hrs)`;
    
    document.getElementById('edit-entry-desc').value = entry.description;
    
    document.getElementById('edit-modal').classList.add('active');
}

function hideEditModal() {
    document.getElementById('edit-modal').classList.remove('active');
}

function handleEditTimeSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('edit-entry-id').value;
    const projectId = document.getElementById('edit-entry-project').value;
    const category = document.getElementById('edit-entry-category').value;
    const date = document.getElementById('edit-entry-date').value;
    const rawHours = document.getElementById('edit-entry-hours').value;
    const description = document.getElementById('edit-entry-desc').value.trim();
    
    const parsed = parseHoursInput(rawHours);
    const hours = parsed.decimal;
    
    const index = state.entries.findIndex(e => e.id === id);
    if (index === -1) {
        showToast('Entry not found.', 'error');
        return;
    }
    
    state.entries[index] = {
        id,
        projectId,
        category,
        date,
        hours,
        description
    };
    
    saveState();
    hideEditModal();
    renderAll();
    showToast('Entry updated successfully!');
}

// --- Calculate Date Boundaries ---
function getWeekRange() {
    const now = new Date();
    const day = now.getDay();
    // Adjust to Monday as start of week
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    
    return { start: monday, end: sunday };
}

// --- Render Operations ---

function renderAll() {
    populateProjectDropdowns();
    renderStats();
    renderChart();
    renderTimesheetTable();
    renderProjectsList();
}

function populateProjectDropdowns() {
    const logSelect = document.getElementById('entry-project');
    const editSelect = document.getElementById('edit-entry-project');
    const filterSelect = document.getElementById('filter-project');
    
    const savedLogValue = logSelect.value;
    const savedFilterValue = filterSelect.value;
    
    let logHTML = '<option value="" disabled selected>Select a project</option>';
    let filterHTML = '<option value="all">All Projects</option>';
    let editHTML = '';
    
    state.projects.forEach(p => {
        logHTML += `<option value="${p.id}">${escapeHTML(p.name)}</option>`;
        filterHTML += `<option value="${p.id}">${escapeHTML(p.name)}</option>`;
        editHTML += `<option value="${p.id}">${escapeHTML(p.name)}</option>`;
    });
    
    logSelect.innerHTML = logHTML;
    editSelect.innerHTML = editHTML;
    filterSelect.innerHTML = filterHTML;
    
    // Restore values if possible
    if (state.projects.some(p => p.id === savedLogValue)) {
        logSelect.value = savedLogValue;
    }
    if (savedFilterValue && (savedFilterValue === 'all' || state.projects.some(p => p.id === savedFilterValue))) {
        filterSelect.value = savedFilterValue;
    }
}

function renderStats() {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Today Hours
    const todayHours = state.entries
        .filter(e => e.date === todayStr)
        .reduce((sum, e) => sum + e.hours, 0);
    document.getElementById('stat-today-hours').textContent = formatDecimalHours(todayHours);
    
    // Active Projects Count
    document.getElementById('stat-active-projects').textContent = state.projects.length;
    
    // Weekly Work & Target
    const week = getWeekRange();
    const weeklyHours = state.entries
        .filter(e => {
            const entryDate = new Date(e.date);
            return entryDate >= week.start && entryDate <= week.end;
        })
        .reduce((sum, e) => sum + e.hours, 0);
    
    document.getElementById('stat-weekly-hours').textContent = formatDecimalHours(weeklyHours);
    
    // Target Calculations
    const target = 40.0;
    const progressPercent = Math.min((weeklyHours / target) * 100, 100);
    const progressFill = document.getElementById('weekly-progress-fill');
    progressFill.style.width = `${progressPercent}%`;
}

function renderChart() {
    const segmentsContainer = document.getElementById('donut-segments');
    const legendContainer = document.getElementById('chart-legend-container');
    const totalHoursElement = document.getElementById('chart-total-hours');
    
    segmentsContainer.innerHTML = '';
    legendContainer.innerHTML = '';
    
    if (state.entries.length === 0) {
        totalHoursElement.textContent = '0h';
        legendContainer.innerHTML = '<div style="font-size:0.85rem; color:var(--text-muted);">No logs recorded yet</div>';
        return;
    }
    
    // Group totals by project
    const projectHours = {};
    let grandTotal = 0;
    
    state.entries.forEach(e => {
        projectHours[e.projectId] = (projectHours[e.projectId] || 0) + e.hours;
        grandTotal += e.hours;
    });
    
    totalHoursElement.textContent = formatDecimalHours(grandTotal);
    
    let runningPercent = 0;
    
    // Loop through projects and render chart slice
    state.projects.forEach(p => {
        const hours = projectHours[p.id] || 0;
        if (hours === 0) return;
        
        const percent = (hours / grandTotal) * 100;
        
        // Render SVG circle slice
        const strokeDasharray = `${percent.toFixed(2)} ${(100 - percent).toFixed(2)}`;
        const strokeDashoffset = (100 - runningPercent).toFixed(2);
        
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('class', 'donut-segment');
        circle.setAttribute('cx', '21');
        circle.setAttribute('cy', '21');
        circle.setAttribute('r', '15.91549430918954');
        circle.setAttribute('fill', 'transparent');
        circle.setAttribute('stroke', p.color);
        circle.setAttribute('stroke-width', '4');
        circle.setAttribute('stroke-dasharray', strokeDasharray);
        circle.setAttribute('stroke-dashoffset', strokeDashoffset);
        
        segmentsContainer.appendChild(circle);
        
        // Render legend item
        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.innerHTML = `
            <span class="legend-dot" style="background-color: ${p.color};"></span>
            <span>${escapeHTML(p.name)} (${formatDecimalHours(hours)}, ${percent.toFixed(0)}%)</span>
        `;
        legendContainer.appendChild(legendItem);
        
        runningPercent += percent;
    });
}

function renderTimesheetTable() {
    const tbody = document.getElementById('entries-table-body');
    const filterProj = document.getElementById('filter-project').value;
    const filterCat = document.getElementById('filter-category').value;
    const searchVal = document.getElementById('filter-search').value.toLowerCase().trim();
    
    tbody.innerHTML = '';
    
    let filtered = state.entries.filter(e => {
        if (filterProj !== 'all' && e.projectId !== filterProj) return false;
        if (filterCat !== 'all' && e.category !== filterCat) return false;
        if (searchVal && !e.description.toLowerCase().includes(searchVal)) return false;
        return true;
    });
    
    filtered.sort((a, b) => {
        if (a.date !== b.date) {
            return b.date.localeCompare(a.date);
        }
        return b.id.localeCompare(a.id);
    });
    
    const totalFilteredHours = filtered.reduce((sum, e) => sum + e.hours, 0);
    document.getElementById('filtered-hours-sum').textContent = totalFilteredHours.toFixed(1);
    
    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 3rem 0; color: var(--text-secondary);">
                    <i data-lucide="search" style="margin: 0 auto 0.5rem auto; opacity: 0.5;"></i>
                    No entries found matching filters.
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }
    
    filtered.forEach(e => {
        const project = state.projects.find(p => p.id === e.projectId) || { name: 'Deleted Project', color: '#374151' };
        const dateObj = new Date(e.date);
        const formattedDate = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        
        const durationText = `${formatDecimalHours(e.hours)} <span style="font-size:0.75rem; color:var(--text-muted); font-weight:500;">(${e.hours.toFixed(2)}h)</span>`;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 500;">${formattedDate}</td>
            <td>
                <span class="tag tag-project" style="background-color: ${project.color};">
                    ${escapeHTML(project.name)}
                </span>
            </td>
            <td><span style="opacity: 0.85;">${escapeHTML(e.category)}</span></td>
            <td style="max-width: 320px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${escapeHTML(e.description)}">
                ${escapeHTML(e.description)}
            </td>
            <td style="font-weight: 700; color: var(--text-primary);">${durationText}</td>
            <td style="text-align: right;">
                <div class="action-btns" style="justify-content: flex-end;">
                    <button class="action-btn btn-edit" onclick="showEditModal('${e.id}')">
                        <i data-lucide="edit-3"></i>
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteEntry('${e.id}')">
                        <i data-lucide="trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    lucide.createIcons();
}

function renderProjectsList() {
    const listGrid = document.getElementById('projects-list-grid');
    listGrid.innerHTML = '';
    
    const projectHours = {};
    state.entries.forEach(e => {
        projectHours[e.projectId] = (projectHours[e.projectId] || 0) + e.hours;
    });
    
    state.projects.forEach(p => {
        const hours = projectHours[p.id] || 0;
        const entryCount = state.entries.filter(e => e.projectId === p.id).length;
        
        const card = document.createElement('div');
        card.className = 'glass-card project-card';
        card.style.setProperty('--project-color', p.color);
        card.style.padding = '1.25rem';
        card.style.marginBottom = '0.75rem';
        
        const deleteButton = entryCount === 0 
            ? `<button class="action-btn btn-delete" onclick="deleteProject('${p.id}', '${escapeHTML(p.name)}')"><i data-lucide="trash-2"></i></button>`
            : `<span style="font-size:0.75rem; color:var(--text-muted); font-weight:500;">Active (${entryCount} logs)</span>`;
            
        card.innerHTML = `
            <div class="project-header" style="margin-bottom: 0.5rem;">
                <span class="project-title" style="font-size: 1.05rem;">${escapeHTML(p.name)}</span>
                ${deleteButton}
            </div>
            <div class="project-stats">
                <span class="project-stat-label">Logged</span>
                <span class="project-stat-value" style="color: ${p.color}; font-size: 1.1rem;">${formatDecimalHours(hours)}</span>
            </div>
        `;
        listGrid.appendChild(card);
    });
    
    lucide.createIcons();
}

// --- CSV Export Function ---
function exportCSV() {
    if (state.entries.length === 0) {
        showToast('No entries to export.', 'error');
        return;
    }
    
    let csvContent = 'Date,Project,Category,Description,Hours,DurationText\n';
    const sorted = [...state.entries].sort((a, b) => a.date.localeCompare(b.date));
    
    sorted.forEach(e => {
        const project = state.projects.find(p => p.id === e.projectId) || { name: 'Unknown' };
        
        const escapedDesc = `"${e.description.replace(/"/g, '""')}"`;
        const escapedProj = `"${project.name.replace(/"/g, '""')}"`;
        const durationStr = `"${formatDecimalHours(e.hours)}"`;
        
        const row = [e.date, escapedProj, e.category, escapedDesc, e.hours.toFixed(2), durationStr];
        csvContent += row.join(',') + '\n';
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `chronos_timesheet_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('CSV export downloaded successfully!');
}

// --- Reset / Clear Data ---
function clearAllData() {
    if (confirm('WARNING: This will permanently delete all projects and logged hours. Are you sure you want to reset Chronos?')) {
        localStorage.clear();
        state.projects = [...DEFAULT_PROJECTS];
        state.entries = [];
        saveState();
        renderAll();
        showToast('App has been reset to defaults.', 'info');
    }
}

// --- Utility Helpers ---

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function hexToRgb(hex) {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '99, 102, 241';
}

// Bind showEditModal and delete functions to window so inline onclicks function correctly
window.showEditModal = showEditModal;
window.deleteEntry = deleteEntry;
window.deleteProject = deleteProject;

// --- Run App ---
document.addEventListener('DOMContentLoaded', init);
