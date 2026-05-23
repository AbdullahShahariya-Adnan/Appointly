'use strict';

/**
 * sidebar.js
 * Injects the shared sidebar + topbar into every page.
 * Include this script BEFORE app-specific scripts.
 */

const SIDEBAR_LINKS = [
    { href: 'dashboard.html', icon: 'bi-calendar-event', label: 'Appointments', section: 'workspace' },
    { href: 'clients.html',   icon: 'bi-people',         label: 'Clients',      section: 'workspace' },
    { href: 'analytics.html', icon: 'bi-bar-chart',      label: 'Analytics',    section: 'workspace' },
    { href: 'settings.html',  icon: 'bi-gear',           label: 'Settings',     section: 'account'   },
    { href: 'help.html',      icon: 'bi-question-circle',label: 'Help',         section: 'account'   },
];

const buildSidebarLinks = (links) => {
    const workspace = links.filter(l => l.section === 'workspace');
    const account   = links.filter(l => l.section === 'account');
    const current   = window.location.pathname.split('/').pop() || 'dashboard.html';

    const renderLinks = (arr) => arr.map(l => `
        <li role="listitem">
            <a class="sidebar-link ${current === l.href ? 'active' : ''}"
               href="${l.href}"
               ${current === l.href ? 'aria-current="page"' : ''}>
                <i class="bi ${l.icon}" aria-hidden="true"></i> ${l.label}
            </a>
        </li>`).join('');

    return `
        <p class="nav-section-label px-2">Workspace</p>
        <ul class="nav flex-column" role="list">${renderLinks(workspace)}</ul>
        <p class="nav-section-label px-2 mt-3">Account</p>
        <ul class="nav flex-column" role="list">${renderLinks(account)}</ul>`;
};

const SIDEBAR_HTML = (navLinks) => `
<!-- Mobile offcanvas sidebar -->
<div class="offcanvas offcanvas-start appt-sidebar" tabindex="-1" id="mobileSidebar" aria-labelledby="mobileSidebarLabel">
    <div class="offcanvas-header border-bottom border-subtle">
        <div class="d-flex align-items-center gap-2">
            <div class="logo-mark" aria-hidden="true">📅</div>
            <span class="logo-text" id="mobileSidebarLabel">Appointly</span>
        </div>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close sidebar"></button>
    </div>
    <div class="offcanvas-body p-0">
        <nav class="px-2 pt-3" aria-label="Mobile navigation">
            ${navLinks}
        </nav>
        <div class="p-3 border-top border-subtle mt-3">
            <button class="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2 sidebar-logout">
                <i class="bi bi-box-arrow-left" aria-hidden="true"></i> Sign out
            </button>
        </div>
    </div>
</div>

<!-- Desktop sidebar -->
<aside class="appt-sidebar d-none d-lg-flex flex-column" aria-label="Main navigation">
    <div class="sidebar-logo d-flex align-items-center gap-2 px-4 py-4 border-bottom border-subtle">
        <div class="logo-mark" aria-hidden="true">📅</div>
        <span class="logo-text">Appointly</span>
    </div>
    <nav class="flex-grow-1 px-2 py-3" aria-label="Sidebar navigation">
        ${navLinks}
    </nav>
    <div class="p-3 border-top border-subtle">
        <div class="d-flex align-items-center gap-2 p-2 rounded-3 mb-2" style="background:var(--appt-surface2)">
            <div class="user-avatar" id="sidebarAvatar" aria-hidden="true">?</div>
            <div class="overflow-hidden">
                <div class="fw-semibold small text-truncate" id="sidebarUsername">Loading…</div>
                <div class="text-secondary" style="font-size:11px">Premium Plan</div>
            </div>
        </div>
        <button class="btn btn-outline-secondary w-100 btn-sm d-flex align-items-center justify-content-center gap-2 sidebar-logout" id="logoutBtn">
            <i class="bi bi-box-arrow-left" aria-hidden="true"></i> Sign out
        </button>
    </div>
</aside>`;

const TOPBAR_HTML = (pageTitle) => `
<header class="topbar d-flex align-items-center justify-content-between px-3 px-lg-4" role="banner">
    <div class="d-flex align-items-center gap-2">
        <button class="btn btn-link text-secondary d-lg-none p-1"
                data-bs-toggle="offcanvas" data-bs-target="#mobileSidebar"
                aria-controls="mobileSidebar" aria-label="Open navigation menu">
            <i class="bi bi-list fs-4" aria-hidden="true"></i>
        </button>
        <h1 class="topbar-title mb-0">${pageTitle}</h1>
    </div>
    <div class="d-flex align-items-center gap-2">
        <span class="date-chip d-none d-sm-inline" id="todayDate"></span>
        <div class="user-avatar d-lg-none" id="topbarAvatar" aria-hidden="true">?</div>
    </div>
</header>`;

/* ── Boot: inject sidebar + session guard ───────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
    // Session check
    try {
        const res  = await fetch('/api/me');
        const data = await res.json();
        if (!data.loggedIn) { window.location.replace('login.html'); return; }

        const name     = data.username || '?';
        const initials = name.slice(0, 2).toUpperCase();

        document.querySelectorAll('#sidebarUsername').forEach(el => el.textContent = name);
        document.querySelectorAll('#sidebarAvatar, #topbarAvatar').forEach(el => el.textContent = initials);
        document.querySelectorAll('#topbarUsername').forEach(el => el.textContent = name);
    } catch {
        window.location.replace('login.html');
        return;
    }

    // Date chip
    const dateEl = document.getElementById('todayDate');
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
    });

    // Logout buttons
    document.querySelectorAll('.sidebar-logout, #logoutBtn').forEach(btn => {
        btn.addEventListener('click', async () => {
            await fetch('/api/logout', { method: 'POST' });
            window.location.replace('login.html');
        });
    });
});

/* ── Inject ─────────────────────────────────────────────────────── */
const navLinks  = buildSidebarLinks(SIDEBAR_LINKS);
const sidebarEl = document.getElementById('sidebarMount');
if (sidebarEl) sidebarEl.innerHTML = SIDEBAR_HTML(navLinks);

const topbarEl  = document.getElementById('topbarMount');
if (topbarEl) {
    const title = topbarEl.dataset.title || 'Dashboard';
    topbarEl.innerHTML = TOPBAR_HTML(title);
}
