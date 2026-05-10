/* ============================================================
   Campus Lost & Found — Global JS Utilities
   js/app.js
   ============================================================ */

// ── API Helper ───────────────────────────────────────────────
const API = {
  async get(url) {
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  async post(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  async postForm(url, formData) {
    const res = await fetch(url, { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  async patch(url, body) {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },
  async delete(url) {
    const res = await fetch(url, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
};

// ── Toast Notifications ──────────────────────────────────────
const Toast = {
  container: null,
  init() {
    if (this.container) return;
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  },
  show(message, type = 'default', duration = 3500) {
    this.init();
    const icons = { success: '✓', error: '✕', default: '●' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || icons.default}</span><span>${message}</span>`;
    this.container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'fadeIn 0.3s reverse forwards';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },
  success(msg) { this.show(msg, 'success'); },
  error(msg)   { this.show(msg, 'error'); }
};

// ── Auth ─────────────────────────────────────────────────────
const Auth = {
  _user: null,
  async me() {
    if (this._user) return this._user;
    try {
      this._user = await API.get('/api/auth/me');
      return this._user;
    } catch {
      return null;
    }
  },
  async requireAuth() {
    const user = await this.me();
    if (!user) { window.location.href = '/login.html'; return null; }
    return user;
  },
  async logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login.html';
  }
};

// ── Navbar ───────────────────────────────────────────────────
const Navbar = {
  async init(activePage) {
    const user = await Auth.me();

    const nav = document.getElementById('navbar');
    if (!nav) return;

    // Sticky shadow on scroll
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });

    // Highlight active link
    nav.querySelectorAll('.nav-item[data-page]').forEach(el => {
      if (el.dataset.page === activePage) el.classList.add('active');
    });

    // User display
    const userEl = nav.querySelector('#nav-user');
    if (userEl && user) userEl.textContent = user.full_name.split(' ')[0];

    // Logout
    const logoutBtn = nav.querySelector('#nav-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', () => Auth.logout());
  }
};

// ── Helpers ──────────────────────────────────────────────────
const Helpers = {
  formatDate(d) {
    return new Date(d).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
  },
  formatDateShort(d) {
    return new Date(d).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short'
    });
  },
  initials(name) {
    return name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
  },
  truncate(str, n = 100) {
    return str.length > n ? str.substring(0, n) + '…' : str;
  },
  escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  },
  debounce(fn, delay = 300) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }
};

// Category emoji map
const CAT_ICONS = {
  'Wallet / Purse':        '👛',
  'ID Card':               '🪪',
  'Gadget / Electronics':  '📱',
  'Stationery':            '✏️',
  'Bag / Backpack':        '🎒',
  'Keys':                  '🔑',
  'Money':                 '💵',
  'Watch':                 '⌚',
  'Clothing':              '👕',
  'Other':                 '📦'
};

// ── Button Loading State ─────────────────────────────────────
function btnLoading(btn, loading, label) {
  if (loading) {
    btn._label = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> ${label || 'Loading…'}`;
  } else {
    btn.disabled = false;
    btn.innerHTML = btn._label || label;
  }
}

// ── Image Upload Preview ─────────────────────────────────────
function initImageUpload(zoneId, inputId, previewId) {
  const zone    = document.getElementById(zoneId);
  const input   = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  if (!zone || !input) return;

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('dragover');
    if (e.dataTransfer.files[0]) { input.files = e.dataTransfer.files; handlePreview(); }
  });
  input.addEventListener('change', handlePreview);

  function handlePreview() {
    const file = input.files[0];
    if (!file || !preview) return;
    const reader = new FileReader();
    reader.onload = e => {
      preview.src = e.target.result;
      preview.style.display = 'block';
      zone.querySelector('.upload-icon').textContent = '✅';
      zone.querySelector('p').textContent = file.name;
    };
    reader.readAsDataURL(file);
  }
}

// ── Load categories into a <select> ─────────────────────────
async function loadCategories(selectId) {
  try {
    const cats = await API.get('/api/items/categories');
    const sel  = document.getElementById(selectId);
    if (!sel) return cats;
    cats.forEach(c => {
      const o = document.createElement('option');
      o.value = c.category_id;
      o.textContent = `${CAT_ICONS[c.name] || '📦'} ${c.name}`;
      sel.appendChild(o);
    });
    return cats;
  } catch { return []; }
}