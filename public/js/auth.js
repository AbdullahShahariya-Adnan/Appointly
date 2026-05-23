/**
 * auth.js — Appointly Authentication
 * Handles login and signup with full client-side validation.
 */

'use strict';

/* ════════════════════════════════════════════════════════════════════
   SHARED HELPERS
   ════════════════════════════════════════════════════════════════════ */

/** Show a server-side error banner */
const showServerError = (msg) => {
    const el  = document.getElementById('serverError');
    const txt = document.getElementById('serverErrorMsg');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.classList.remove('d-none');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

const hideServerError = () => {
    document.getElementById('serverError')?.classList.add('d-none');
};

/** Mark a field invalid with a message */
const setInvalid = (fieldId, message) => {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.classList.remove('is-valid');
    el.classList.add('is-invalid');
    el.setAttribute('aria-invalid', 'true');

    const fb = document.getElementById(fieldId + 'Feedback');
    if (fb) fb.textContent = message;
};

/** Mark a field valid */
const setValid = (fieldId) => {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.classList.remove('is-invalid');
    el.classList.add('is-valid');
    el.setAttribute('aria-invalid', 'false');
};

/** Clear validation state */
const clearField = (fieldId) => {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.classList.remove('is-valid', 'is-invalid');
    el.removeAttribute('aria-invalid');
};

/* ════════════════════════════════════════════════════════════════════
   TOGGLE PASSWORD VISIBILITY
   (works for both login and signup pages)
   ════════════════════════════════════════════════════════════════════ */
document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const input    = document.getElementById(targetId);
        const icon     = btn.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'bi bi-eye-slash';
            btn.setAttribute('aria-label', 'Hide password');
        } else {
            input.type = 'password';
            icon.className = 'bi bi-eye';
            btn.setAttribute('aria-label', 'Show password');
        }
    });
});

/* ════════════════════════════════════════════════════════════════════
   SET LOADING STATE on a form's submit button
   ════════════════════════════════════════════════════════════════════ */
const setLoading = (labelId, spinnerId, isLoading) => {
    const label   = document.getElementById(labelId);
    const spinner = document.getElementById(spinnerId);
    if (!label || !spinner) return;

    if (isLoading) {
        label.textContent = label.dataset.loadingText || 'Please wait…';
        spinner.classList.remove('d-none');
    } else {
        label.textContent = label.dataset.defaultText || label.textContent;
        spinner.classList.add('d-none');
    }
};

/* ════════════════════════════════════════════════════════════════════
   LOGIN PAGE
   ════════════════════════════════════════════════════════════════════ */
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    // Store default button text
    document.getElementById('loginLabel').dataset.defaultText  = 'Enter Dashboard';
    document.getElementById('loginLabel').dataset.loadingText  = 'Signing in…';

    /** Validate login form — returns true if valid */
    const validateLogin = () => {
        let ok = true;

        // Username
        const usernameVal = document.getElementById('user').value.trim();
        if (!usernameVal) {
            setInvalid('user', 'Username is required.');
            ok = false;
        } else {
            setValid('user');
        }

        // Password
        const passVal = document.getElementById('pass').value;
        if (!passVal) {
            setInvalid('pass', 'Password is required.');
            ok = false;
        } else {
            setValid('pass');
        }

        return ok;
    };

    // Real-time: clear errors as user types
    document.getElementById('user').addEventListener('input', () => { clearField('user'); hideServerError(); });
    document.getElementById('pass').addEventListener('input', () => { clearField('pass'); hideServerError(); });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideServerError();

        if (!validateLogin()) {
            document.querySelector('#loginForm .is-invalid')?.focus();
            return;
        }

        const username = document.getElementById('user').value.trim();
        const password = document.getElementById('pass').value;

        setLoading('loginLabel', 'loginSpinner', true);
        document.getElementById('loginBtn').disabled = true;

        try {
            const res  = await fetch('/api/login', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ username, password }),
            });
            const data = await res.json();

            if (!res.ok) {
                showServerError(data.error || 'Login failed. Please check your credentials.');
                setInvalid('pass', ''); // highlight password without message
                return;
            }

            // Redirect to dashboard
            window.location.replace('index.html');

        } catch {
            showServerError('Network error. Please check your connection.');
        } finally {
            setLoading('loginLabel', 'loginSpinner', false);
            document.getElementById('loginBtn').disabled = false;
        }
    });
}

/* ════════════════════════════════════════════════════════════════════
   SIGNUP PAGE
   ════════════════════════════════════════════════════════════════════ */
const signupForm = document.getElementById('signupForm');

if (signupForm) {
    document.getElementById('signupLabel').dataset.defaultText = 'Create Account';
    document.getElementById('signupLabel').dataset.loadingText = 'Creating account…';

    /* ── Password strength meter ─────────────────────────────────── */
    const updateStrength = (value) => {
        const bar     = document.getElementById('strengthBar');
        const label   = document.getElementById('strengthLabel');

        if (!value) {
            bar.style.width = '0%';
            bar.style.backgroundColor = 'transparent';
            label.textContent = '';
            bar.setAttribute('aria-valuenow', 0);
            return;
        }

        let score = 0;
        if (value.length >= 8)           score++;
        if (value.length >= 12)          score++;
        if (/[A-Z]/.test(value))         score++;
        if (/[0-9]/.test(value))         score++;
        if (/[^a-zA-Z0-9]/.test(value)) score++;

        const levels = [
            { pct: '20%', color: '#ef4444', text: 'Very weak' },
            { pct: '40%', color: '#f97316', text: 'Weak' },
            { pct: '60%', color: '#eab308', text: 'Fair' },
            { pct: '80%', color: '#22c55e', text: 'Strong' },
            { pct: '100%', color: '#56d3a0', text: 'Very strong' },
        ];

        const lvl = levels[Math.min(score, 4)];
        bar.style.width           = lvl.pct;
        bar.style.backgroundColor = lvl.color;
        bar.setAttribute('aria-valuenow', Math.round(parseInt(lvl.pct)));
        label.textContent = lvl.text;
        label.style.color = lvl.color;
    };

    document.getElementById('pass').addEventListener('input', (e) => {
        updateStrength(e.target.value);
        clearField('pass');
        hideServerError();
        // Re-validate confirm if it already has content
        if (document.getElementById('confirmPass').value) {
            validateConfirm();
        }
    });

    const validateConfirm = () => {
        const pass    = document.getElementById('pass').value;
        const confirm = document.getElementById('confirmPass').value;
        if (confirm && pass !== confirm) {
            setInvalid('confirmPass', 'Passwords do not match.');
            return false;
        } else if (confirm) {
            setValid('confirmPass');
        }
        return true;
    };

    document.getElementById('confirmPass').addEventListener('input', () => {
        clearField('confirmPass');
        validateConfirm();
    });
    document.getElementById('user').addEventListener('input',  () => { clearField('user');  hideServerError(); });
    document.getElementById('termsCheck').addEventListener('change', () => clearField('termsCheck'));

    /** Full signup validation */
    const validateSignup = () => {
        let ok = true;

        // Username
        const usernameVal = document.getElementById('user').value.trim();
        if (!usernameVal) {
            setInvalid('user', 'Username is required.');
            ok = false;
        } else if (usernameVal.length < 3) {
            setInvalid('user', 'Username must be at least 3 characters.');
            ok = false;
        } else if (usernameVal.length > 20) {
            setInvalid('user', 'Username cannot exceed 20 characters.');
            ok = false;
        } else if (!/^[a-zA-Z0-9_]+$/.test(usernameVal)) {
            setInvalid('user', 'Only letters, numbers, and underscores are allowed.');
            ok = false;
        } else {
            setValid('user');
        }

        // Password
        const passVal = document.getElementById('pass').value;
        if (!passVal) {
            setInvalid('pass', 'Password is required.');
            ok = false;
        } else if (passVal.length < 6) {
            setInvalid('pass', 'Password must be at least 6 characters.');
            ok = false;
        } else {
            setValid('pass');
        }

        // Confirm password
        const confirmVal = document.getElementById('confirmPass').value;
        if (!confirmVal) {
            setInvalid('confirmPass', 'Please confirm your password.');
            ok = false;
        } else if (passVal !== confirmVal) {
            setInvalid('confirmPass', 'Passwords do not match.');
            ok = false;
        } else {
            setValid('confirmPass');
        }

        // Terms checkbox
        const terms = document.getElementById('termsCheck');
        if (!terms.checked) {
            terms.classList.add('is-invalid');
            ok = false;
        } else {
            terms.classList.remove('is-invalid');
            terms.classList.add('is-valid');
        }

        return ok;
    };

    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideServerError();

        if (!validateSignup()) {
            document.querySelector('#signupForm .is-invalid')?.focus();
            return;
        }

        const username = document.getElementById('user').value.trim();
        const password = document.getElementById('pass').value;

        setLoading('signupLabel', 'signupSpinner', true);
        document.getElementById('signupBtn').disabled = true;

        try {
            const res  = await fetch('/api/signup', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ username, password }),
            });
            const data = await res.json();

            if (!res.ok) {
                showServerError(data.error || 'Sign-up failed. Please try again.');
                return;
            }

            // Redirect to login with success message
            window.location.replace('login.html?registered=1');

        } catch {
            showServerError('Network error. Please check your connection.');
        } finally {
            setLoading('signupLabel', 'signupSpinner', false);
            document.getElementById('signupBtn').disabled = false;
        }
    });
}

/* ════════════════════════════════════════════════════════════════════
   LOGIN PAGE — show success message after registration
   ════════════════════════════════════════════════════════════════════ */
if (loginForm && new URLSearchParams(window.location.search).get('registered') === '1') {
    const banner = document.createElement('div');
    banner.className = 'alert alert-success d-flex align-items-center gap-2 mb-3';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `<i class="bi bi-check-circle-fill" aria-hidden="true"></i>
                        Account created! You can now sign in.`;
    loginForm.before(banner);
}
