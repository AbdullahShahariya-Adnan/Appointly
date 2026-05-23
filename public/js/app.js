/**
 * app.js — Appointly Dashboard
 * Handles: CRUD, client-side validation, search/filter, stats.
 *
 * Session guarding and sidebar/topbar injection are handled entirely
 * by sidebar.js, which runs before this file. Do NOT duplicate the
 * /api/me check here — it causes a race condition that redirects
 * authenticated users back to login.html on every page load.
 */

'use strict';

const API = '/api/appointments';
let allAppointments = [];  // cache for client-side filtering
let editingId = null;      // null = create mode, number = edit mode

/* ════════════════════════════════════════════════════════════════════
   INIT — wait for the DOM (and sidebar.js injection) to be ready
   ════════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

    /* Set today as minimum date on the date picker */
    document.getElementById('date').min = new Date().toISOString().split('T')[0];

    /* ── Event listeners that need DOM elements ─────────────────────── */
    document.getElementById('appointmentForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('cancelEditBtn').addEventListener('click', resetForm);
    document.getElementById('searchInput').addEventListener('input', handleSearch);

    /* ── Load appointments on page ready ────────────────────────────── */
    loadAppointments();
});

/* ════════════════════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
   ════════════════════════════════════════════════════════════════════ */
const showToast = (message, type = 'success') => {
    const container = document.getElementById('toastContainer');

    const toastEl = document.createElement('div');
    toastEl.className = `toast appt-toast toast-${type} show align-items-center border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.setAttribute('aria-live', 'assertive');
    toastEl.setAttribute('aria-atomic', 'true');

    const icon      = type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-circle-fill';
    const iconColor = type === 'success' ? '#56d3a0' : '#f87171';

    toastEl.innerHTML = `
        <div class="toast-body d-flex align-items-center gap-2">
            <i class="bi ${icon}" style="color:${iconColor};font-size:15px" aria-hidden="true"></i>
            <span>${message}</span>
            <button type="button" class="btn-close btn-close-white ms-auto opacity-50"
                    aria-label="Close notification" style="font-size:10px"></button>
        </div>`;

    container.appendChild(toastEl);

    // Auto-dismiss after 3.5 s
    const timer = setTimeout(() => toastEl.remove(), 3500);
    toastEl.querySelector('.btn-close').addEventListener('click', () => {
        clearTimeout(timer);
        toastEl.remove();
    });

    // Screen reader announcement
    const liveRegion = document.getElementById('liveRegion');
    if (liveRegion) liveRegion.textContent = message;
};

/* ════════════════════════════════════════════════════════════════════
   CLIENT-SIDE VALIDATION
   ════════════════════════════════════════════════════════════════════ */

const setInvalid = (fieldId, message) => {
    const el = document.getElementById(fieldId);
    el.classList.remove('is-valid');
    el.classList.add('is-invalid');
    el.setAttribute('aria-invalid', 'true');
    const feedback = document.getElementById(fieldId + 'Feedback');
    if (feedback) feedback.textContent = message;
};

const setValid = (fieldId) => {
    const el = document.getElementById(fieldId);
    el.classList.remove('is-invalid');
    el.classList.add('is-valid');
    el.setAttribute('aria-invalid', 'false');
};

const clearValidation = (fieldId) => {
    const el = document.getElementById(fieldId);
    el.classList.remove('is-valid', 'is-invalid');
    el.removeAttribute('aria-invalid');
};

const validateAppointmentForm = () => {
    let valid = true;
    const today = new Date().toISOString().split('T')[0];

    // ── Name ──────────────────────────────────────────────────────────
    const nameVal = document.getElementById('name').value.trim();
    if (!nameVal) {
        setInvalid('name', 'Client name is required.');
        valid = false;
    } else if (nameVal.length < 2) {
        setInvalid('name', 'Name must be at least 2 characters.');
        valid = false;
    } else if (nameVal.length > 50) {
        setInvalid('name', 'Name must not exceed 50 characters.');
        valid = false;
    } else if (!/^[a-zA-Z\s'\-]+$/.test(nameVal)) {
        setInvalid('name', 'Name may only contain letters, spaces, hyphens, and apostrophes.');
        valid = false;
    } else {
        setValid('name');
    }

    // ── Service ───────────────────────────────────────────────────────
    const svcVal = document.getElementById('service').value;
    if (!svcVal) {
        setInvalid('service', 'Please select a service type.');
        valid = false;
    } else {
        setValid('service');
    }

    // ── Date ──────────────────────────────────────────────────────────
    const dateVal = document.getElementById('date').value;
    if (!dateVal) {
        setInvalid('date', 'Please choose a date.');
        valid = false;
    } else if (dateVal < today) {
        setInvalid('date', 'Date cannot be in the past.');
        valid = false;
    } else {
        setValid('date');
    }

    // ── Time ──────────────────────────────────────────────────────────
    const timeVal = document.getElementById('time').value;
    if (!timeVal) {
        setInvalid('time', 'Please choose a time.');
        valid = false;
    } else {
        const [h] = timeVal.split(':').map(Number);
        if (h < 8 || h >= 20) {
            setInvalid('time', 'Please choose a time between 08:00 and 20:00.');
            valid = false;
        } else {
            setValid('time');
        }
    }

    return valid;
};

/* Real-time validation feedback on blur / change */
document.addEventListener('DOMContentLoaded', () => {
    ['name', 'service', 'date', 'time'].forEach(id => {
        const el    = document.getElementById(id);
        const event = el.tagName === 'SELECT' ? 'change' : 'blur';
        el.addEventListener(event, validateAppointmentForm);
        el.addEventListener('input', () => clearValidation(id));
    });
});

/* ════════════════════════════════════════════════════════════════════
   FETCH & RENDER APPOINTMENTS
   ════════════════════════════════════════════════════════════════════ */
const loadAppointments = async () => {
    try {
        const res = await fetch(API);
        if (res.status === 401) { window.location.replace('login.html'); return; }
        if (!res.ok) throw new Error('Failed to load appointments.');

        allAppointments = await res.json();
        renderTable(allAppointments);
        updateStats(allAppointments);
    } catch (err) {
        showToast(err.message || 'Could not load appointments.', 'danger');
    }
};

/** Avatar background/text colour derived from client name */
const AVATAR_PALETTES = [
    ['rgba(124,106,247,.2)',  '#a89df9'],
    ['rgba(86,211,160,.15)',  '#56d3a0'],
    ['rgba(245,158,11,.15)',  '#fbbf24'],
    ['rgba(239,68,68,.12)',   '#f87171'],
    ['rgba(59,130,246,.15)',  '#60a5fa'],
];
const avatarStyle = (name) => AVATAR_PALETTES[(name.charCodeAt(0) || 0) % AVATAR_PALETTES.length];

const renderTable = (appointments) => {
    const tbody      = document.getElementById('appointmentTbody');
    const emptyState = document.getElementById('emptyState');
    const noResults  = document.getElementById('noResults');
    const countBadge = document.getElementById('countBadge');

    tbody.innerHTML = '';
    countBadge.textContent = `${appointments.length} Appt${appointments.length !== 1 ? 's' : ''}`;

    if (allAppointments.length === 0) {
        emptyState.hidden = false;
        noResults.classList.add('d-none');
        return;
    }
    emptyState.hidden = true;

    if (appointments.length === 0) {
        noResults.classList.remove('d-none');
        return;
    }
    noResults.classList.add('d-none');

    appointments.forEach((appt, idx) => {
        const initials  = appt.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
        const [bg, tx]  = avatarStyle(appt.name);
        const dateStr   = new Date(`${appt.date}T00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr   = appt.time.slice(0, 5);
        const svcClass  = appt.service.replace(/\s/g, '');

        const safeName    = appt.name.replace(/'/g, "\\'");
        const safeService = appt.service.replace(/'/g, "\\'");

        const tr = document.createElement('tr');
        tr.style.animationDelay = `${idx * 0.04}s`;
        tr.setAttribute('data-id', appt.id);
        tr.innerHTML = `
            <td class="px-4">
                <div class="client-cell">
                    <div class="client-avatar" style="background:${bg};color:${tx}" aria-hidden="true">${initials}</div>
                    <div>
                        <div class="client-name">${appt.name}</div>
                        <div class="client-id col-id">#${String(appt.id).padStart(4, '0')}</div>
                    </div>
                </div>
            </td>
            <td><span class="svc-badge svc-${svcClass}">${appt.service}</span></td>
            <td>
                <div class="dt-date">${dateStr}</div>
                <div class="dt-time">${timeStr}</div>
            </td>
            <td class="text-end px-4">
                <div class="d-flex justify-content-end gap-2">
                    <button class="icon-btn edit"
                            aria-label="Edit appointment for ${appt.name}"
                            onclick="startEdit(${appt.id},'${safeName}','${safeService}','${appt.date}','${appt.time}')">
                        <i class="bi bi-pencil" aria-hidden="true"></i>
                    </button>
                    <button class="icon-btn delete"
                            aria-label="Delete appointment for ${appt.name}"
                            onclick="deleteAppointment(${appt.id}, '${safeName}')">
                        <i class="bi bi-trash" aria-hidden="true"></i>
                    </button>
                </div>
            </td>`;
        tbody.appendChild(tr);
    });
};

const updateStats = (data) => {
    const today   = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().split('T')[0];

    document.getElementById('statTotal').textContent = data.length;
    document.getElementById('statToday').textContent = data.filter(a => a.date === today).length;
    document.getElementById('statWeek').textContent  = data.filter(a => a.date >= weekAgo).length;
};

/* ════════════════════════════════════════════════════════════════════
   FORM SUBMIT — Create or Update
   ════════════════════════════════════════════════════════════════════ */
const handleFormSubmit = async (e) => {
    e.preventDefault();

    if (!validateAppointmentForm()) {
        const firstInvalid = document.querySelector('#appointmentForm .is-invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
    }

    const payload = {
        name:    document.getElementById('name').value.trim(),
        service: document.getElementById('service').value,
        date:    document.getElementById('date').value,
        time:    document.getElementById('time').value,
    };

    const url    = editingId !== null ? `${API}/${editingId}` : API;
    const method = editingId !== null ? 'PUT' : 'POST';

    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;

    try {
        const res  = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok) {
            showToast(data.message || 'Something went wrong.', 'danger');
            return;
        }

        showToast(editingId !== null ? 'Appointment updated successfully.' : 'Appointment booked!', 'success');
        resetForm();
        await loadAppointments();

    } catch {
        showToast('Network error. Please try again.', 'danger');
    } finally {
        submitBtn.disabled = false;
    }
};

/* ════════════════════════════════════════════════════════════════════
   EDIT — pre-fill form
   ════════════════════════════════════════════════════════════════════ */
window.startEdit = (id, name, service, date, time) => {
    editingId = id;

    document.getElementById('name').value    = name;
    document.getElementById('service').value = service;
    document.getElementById('date').value    = date;
    document.getElementById('time').value    = time;

    ['name', 'service', 'date', 'time'].forEach(clearValidation);

    document.getElementById('editBanner').classList.remove('d-none');
    document.getElementById('editIdLabel').textContent         = `#${String(id).padStart(4, '0')}`;
    document.getElementById('formSubheading').textContent      = 'Update the fields below';
    document.getElementById('submitLabel').textContent         = 'Update Appointment';
    document.getElementById('submitBtn').classList.add('btn-warning-mode');
    document.getElementById('cancelEditBtn').classList.remove('d-none');
    document.getElementById('cancelEditBtn').classList.add('d-flex');

    document.getElementById('appointmentForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/* ════════════════════════════════════════════════════════════════════
   CANCEL EDIT / RESET FORM
   ════════════════════════════════════════════════════════════════════ */
const resetForm = () => {
    editingId = null;
    document.getElementById('appointmentForm').reset();
    ['name', 'service', 'date', 'time'].forEach(clearValidation);

    document.getElementById('editBanner').classList.add('d-none');
    document.getElementById('formSubheading').textContent = 'Fill in all fields below';
    document.getElementById('submitLabel').textContent    = 'Book Appointment';
    document.getElementById('submitBtn').classList.remove('btn-warning-mode');
    document.getElementById('cancelEditBtn').classList.add('d-none');
    document.getElementById('cancelEditBtn').classList.remove('d-flex');
};

/* ════════════════════════════════════════════════════════════════════
   DELETE
   ════════════════════════════════════════════════════════════════════ */
window.deleteAppointment = async (id, name) => {
    if (!confirm(`Delete the appointment for "${name}"? This cannot be undone.`)) return;

    try {
        const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
        if (!res.ok) {
            const data = await res.json();
            showToast(data.message || 'Could not delete.', 'danger');
            return;
        }
        showToast('Appointment deleted.', 'success');
        if (editingId === id) resetForm();
        await loadAppointments();
    } catch {
        showToast('Network error. Please try again.', 'danger');
    }
};

/* ════════════════════════════════════════════════════════════════════
   SEARCH / FILTER
   ════════════════════════════════════════════════════════════════════ */
const handleSearch = (e) => {
    const q = e.target.value.trim().toLowerCase();

    if (!q) {
        renderTable(allAppointments);
        updateStats(allAppointments);
        return;
    }

    const filtered = allAppointments.filter(a =>
        a.name.toLowerCase().includes(q)    ||
        a.service.toLowerCase().includes(q) ||
        a.date.includes(q)
    );

    renderTable(filtered);
};
