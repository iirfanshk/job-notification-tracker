/**
 * KodNest Premium Build System
 * Core Application Shell Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    console.log('KodNest Premium Build System Initialized');

    // --- State & Configuration ---
    const config = {
        projectName: "Project 1: Job Tracker",
        totalSteps: 4,
        currentStep: 1,
        status: "In Progress" // "Not Started", "In Progress", "Shipped"
    };

    // --- UI Elements ---
    const appView = document.getElementById('app-view');
    const primaryWorkspace = document.getElementById('primary-workspace');
    const secondaryPanel = document.getElementById('secondary-panel');
    const pageTitle = document.getElementById('page-title');
    const pageSubtext = document.getElementById('page-subtext');

    // --- Core Functions ---

    /**
     * Updates the global layout shell (Top Bar & Footer Status)
     */
    function updateShell() {
        const projectTitleEl = document.querySelector('.project-id');
        const progressEl = document.querySelector('.progress-indicator');
        const statusEl = document.querySelector('.status-badge');

        if (projectTitleEl) projectTitleEl.innerText = config.projectName;
        if (progressEl) progressEl.innerText = `Step ${config.currentStep} / ${config.totalSteps}`;

        if (statusEl) {
            statusEl.innerText = config.status;
            statusEl.className = `status-badge ${config.status.toLowerCase().replace(' ', '-')}`;
        }
    }

    /**
     * Simple Router / Navigation Logic
     * Since this is a design system foundation, we focus on layout states.
     */
    function renderPageContent(title, subtext, primaryHtml, secondaryHtml) {
        if (pageTitle) pageTitle.innerText = title;
        if (pageSubtext) pageSubtext.innerText = subtext;
        if (primaryWorkspace) primaryWorkspace.innerHTML = primaryHtml;
        if (secondaryPanel) secondaryPanel.innerHTML = secondaryHtml;
    }

    /**
     * Initialize the system with a "Landing" state
     */
    function init() {
        updateShell();

        // Setup button listeners for the design system foundation
        const copyBtn = document.querySelector('.panel-actions .btn-secondary:nth-child(1)');
        if (copyBtn) {
            copyBtn.onclick = () => {
                const code = document.querySelector('.secondary-panel code');
                if (code) {
                    navigator.clipboard.writeText(code.innerText);
                    alert('Prompt copied to clipboard');
                }
            };
        }

        const buildBtn = document.querySelector('.panel-actions .btn-primary');
        if (buildBtn) buildBtn.onclick = () => alert('Requesting Build in Lovable...');

        // This is a placeholder for actual feature-specific rendering
        // In this phase, we just ensure the layout is functional.
        console.log('System layout ready for components.');
    }

    // --- Global Helpers ---
    window.setSystemState = (key, val) => {
        config[key] = val;
        updateShell();
    };

    window.toggleChecklistItem = (item) => {
        console.log(`Proof Checklist: ${item} toggled.`);
        // Logic for handling persistency or gated shipping can be added here
    };

    // Run Initialization
    init();
});
