/* ==========================================================================
   CrisisOps – Application Controller, Leaflet Maps, 3D Motion & UML Gallery
   ========================================================================== */

(function () {
  'use strict';

  // ==================== GLOBAL STATE ====================
  let state = CrisisStore.load();
  let currentUser = null;
  let currentView = 'home';
  let motionEnabled = localStorage.getItem(CrisisStore.MOTION_KEY) !== 'off';
  let currentLang = localStorage.getItem(CrisisStore.LANG_KEY) || 'en';
  let unseenOomCount = 0;

  // Leaflet map instances
  const maps = {
    public: null,
    citizenSos: null,
    citizenFacilities: null,
    admin: null,
    rescue: null
  };
  let publicLayers = { incidents: null, hospitals: null, shelters: null };
  let citizenSosPinMarker = null;
  let rescueMarkersMap = {};

  // Lightbox state
  const diagramSources = {}; // id -> dataUrl or file path
  let lightboxIndex = 0;
  let lightboxZoom = 1;

  // ==================== UTILITIES ====================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  }

  // Haversine distance in km (for ~5 km duplicate report detection)
  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getPriorityPillClass(priority) {
    if (priority === 'Critical') return 'pill-coral';
    if (priority === 'High') return 'pill-amber';
    if (priority === 'Medium') return 'pill-cobalt';
    return 'pill-emerald';
  }

  function getStatePillClass(status) {
    if (status === 'Submitted') return 'pill-coral';
    if (status === 'Under Review') return 'pill-amber';
    if (status === 'Assigned') return 'pill-cobalt';
    if (status === 'In Progress') return 'pill-teal';
    return 'pill-emerald';
  }

  function createColoredIcon(hexColor, emoji) {
    return L.divIcon({
      className: 'custom-crisis-marker',
      html: `<div style="
        width:32px;height:32px;border-radius:50%;
        background:${hexColor};color:#FFFFFF;
        border:2.5px solid #FFFFFF;
        box-shadow:0 4px 10px rgba(11,59,73,0.35);
        display:flex;align-items:center;justify-content:center;
        font-size:15px;">${emoji}</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16]
    });
  }

  function addNotification(userId, message, type = 'info') {
    const notif = new Notification({
      id: 'not-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      userId,
      message,
      type,
      read: false
    });
    state.notifications.unshift(notif);
    CrisisStore.save(state);
    renderNotifications();
  }

  // ==================== LIVE TOAST ALERTS ====================
  function showToast(message, variant = 'cobalt') {
    const container = $('#toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" class="toast-close" aria-label="Dismiss">&times;</button>
    `;
    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 3500);
  }

  // ==================== LIVE OOM OBJECT INSPECTOR ====================
  function logOOMEvent({ requestId = '—', prevState = '—', newState = '—', actorRole = 'System', methodName = 'action()' }) {
    if (!Array.isArray(state.oomLog)) state.oomLog = [];
    state.oomLog.unshift({
      id: 'oom-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      timestamp: new Date().toISOString(),
      requestId,
      prevState,
      newState,
      actorRole,
      methodName
    });
    CrisisStore.save(state);

    const drawer = $('#oom-inspector-drawer');
    if (drawer && drawer.classList.contains('hidden')) {
      unseenOomCount += 1;
      const badge = $('#oom-inspector-badge');
      if (badge) {
        badge.textContent = unseenOomCount;
        badge.classList.remove('hidden');
      }
    }
    renderOOMInspector();
  }

  function renderOOMInspector() {
    const logEl = $('#oom-panel-log');
    const objEl = $('#oom-panel-objects');
    const hierEl = $('#oom-panel-hierarchy');
    if (!logEl || !objEl || !hierEl) return;

    const logs = state.oomLog || [];
    logEl.innerHTML = logs.length === 0
      ? '<div class="muted-text">No OOP state transitions logged yet.</div>'
      : `<table class="data-table">
          <thead><tr><th>Time</th><th>Request / Target</th><th>Transition</th><th>Actor</th><th>Class.Method()</th></tr></thead>
          <tbody>
            ${logs.slice(0, 25).map((e) => `
              <tr>
                <td class="muted-text">${formatDate(e.timestamp)}</td>
                <td><strong>${escapeHtml(e.requestId)}</strong></td>
                <td><code>${escapeHtml(e.prevState)} → ${escapeHtml(e.newState)}</code></td>
                <td><span class="pill pill-teal">${escapeHtml(e.actorRole)}</span></td>
                <td><code>${escapeHtml(e.methodName)}</code></td>
              </tr>`).join('')}
          </tbody>
        </table>`;

    const citizens = state.users.filter((u) => u instanceof Citizen);
    const admins = state.users.filter((u) => u instanceof Admin);
    const teams = state.users.filter((u) => u instanceof RescueTeam);
    const groups = [
      { label: 'Citizen extends User', items: citizens },
      { label: 'Admin extends User', items: admins },
      { label: 'RescueTeam extends User', items: teams },
      { label: 'EmergencyRequest', items: state.requests },
      { label: 'Incident', items: state.incidents },
      { label: 'Assignment', items: state.assignments },
      { label: 'Notification', items: state.notifications },
      { label: 'EmergencyFacility', items: state.facilities }
    ];

    objEl.innerHTML = groups.map((g) => `
      <details class="oom-obj-details">
        <summary>${escapeHtml(g.label)} <span class="pill pill-cobalt" style="margin-left:0.4rem;">${g.items.length} instances</span></summary>
        <pre class="oom-json-pre">${escapeHtml(JSON.stringify(g.items.map((obj) => ({ __class__: obj.constructor.name, ...obj })), null, 2))}</pre>
      </details>`).join('');

    hierEl.innerHTML = `
      <div class="oom-hierarchy-grid">
        <div class="oom-class-box">
          <strong>User (Base Class)</strong>
          <ul><li>id, name, email, phone, role</li><li>+ authenticate(password)</li></ul>
        </div>
        <div class="oom-class-box">
          <strong>Citizen extends User</strong>
          <ul><li>address</li><li>+ register(), sendSOS(), reportIncident()</li></ul>
        </div>
        <div class="oom-class-box">
          <strong>Admin extends User</strong>
          <ul><li>department</li><li>+ reviewRequest(), assignPriority(), assignTeam(), closeInvalid()</li></ul>
        </div>
        <div class="oom-class-box">
          <strong>RescueTeam extends User</strong>
          <ul><li>unitName, specialty, status</li><li>+ acceptAssignment(), updateProgress()</li></ul>
        </div>
        <div class="oom-class-box">
          <strong>EmergencyRequest & Assignment</strong>
          <ul><li>States: Submitted → Under Review → Assigned → In Progress → Resolved</li><li>+ transitionTo(), completeAssignment()</li></ul>
        </div>
      </div>`;
  }

  // ==================== MULTILINGUAL CONTROLLER ====================
  function applyLanguage(lang) {
    const dict = I18N_DICT[lang] || I18N_DICT.en;
    currentLang = lang;
    localStorage.setItem(CrisisStore.LANG_KEY, lang);
    $$('.lang-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.lang === lang));
    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
  }

  // ==================== TEAM & SIH MODAL ====================
  function openAboutModal() {
    const body = $('#about-modal-body');
    if (!body) return;
    body.innerHTML = `
      <div style="border-bottom:2px solid #0B3B49;padding-bottom:0.75rem;margin-bottom:1rem;">
        <span class="pill pill-teal">${escapeHtml(TEAM_CONFIG.sihId)} • ${escapeHtml(TEAM_CONFIG.sihTheme)}</span>
        <h2 id="about-modal-title" style="margin-top:0.4rem;">${escapeHtml(TEAM_CONFIG.projectTitle)}</h2>
        <p class="muted-text" style="margin:0.25rem 0 0;">${escapeHtml(TEAM_CONFIG.college)} • ${escapeHtml(TEAM_CONFIG.department)} • ${escapeHtml(TEAM_CONFIG.batch)}</p>
      </div>

      <div class="resilience-strip">
        <div class="resilience-step"><strong>1. SENSE</strong><span>SOS & Incident Geo-Capture</span></div>
        <div class="resilience-step"><strong>2. UNDERSTAND</strong><span>Triage, Priority & Duplicate Check</span></div>
        <div class="resilience-step"><strong>3. ACT</strong><span>NDRF/SDRF Dispatch & Tracking</span></div>
        <div class="resilience-step"><strong>4. LEARN</strong><span>Resolution Logs & Reports</span></div>
      </div>

      <h3 style="margin-bottom:0.65rem;">Project Team</h3>
      <div class="team-grid-modal">
        ${TEAM_CONFIG.members.map((m) => `
          <div class="team-member-card">
            <span class="pill pill-amber">${escapeHtml(m.role)}</span>
            <h4 style="margin:0.4rem 0 0.2rem;">${escapeHtml(m.name)}</h4>
            <div class="muted-text" style="font-size:0.8rem;">ID: ${escapeHtml(m.usn)}</div>
            <div style="font-size:0.82rem;margin-top:0.3rem;">${escapeHtml(m.focus)}</div>
          </div>`).join('')}
      </div>

      <h3 style="margin-bottom:0.55rem;">SRS Functional Requirements Matrix (FR01–FR15)</h3>
      <div class="table-responsive" style="max-height:240px;overflow-y:auto;">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Requirement</th><th>Actor</th><th>Implemented In</th><th>Status</th></tr></thead>
          <tbody>
            ${FR_MATRIX.map((fr) => `
              <tr>
                <td><strong>${escapeHtml(fr.id)}</strong></td>
                <td>${escapeHtml(fr.name)}</td>
                <td><span class="pill pill-cobalt">${escapeHtml(fr.actor)}</span></td>
                <td class="muted-text">${escapeHtml(fr.where)}</td>
                <td><span class="pill pill-emerald">Implemented</span></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
    $('#about-modal').classList.remove('hidden');
  }

  // ==================== 3D MOTION & PARALLAX ====================
  function applyMotionPreference() {
    document.body.classList.toggle('motion-off', !motionEnabled);
    const btn = $('#motion-toggle-btn');
    const lbl = $('#motion-label');
    if (btn && lbl) {
      btn.setAttribute('aria-pressed', String(motionEnabled));
      lbl.textContent = motionEnabled ? '3D Motion: ON' : '3D Motion: OFF';
    }
  }

  function init3DParallaxAndTilt() {
    const heroWrap = $('#hero-diorama-wrap');
    const heroStage = $('#hero-radar-stage');
    if (heroWrap && heroStage) {
      heroWrap.addEventListener('mousemove', (e) => {
        if (!motionEnabled) return;
        const rect = heroWrap.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        heroStage.style.transform = `rotateY(${(x * 18).toFixed(2)}deg) rotateX(${(-y * 18).toFixed(2)}deg)`;
      });
      heroWrap.addEventListener('mouseleave', () => {
        heroStage.style.transform = 'rotateY(0deg) rotateX(0deg)';
      });
    }

    document.addEventListener('mousemove', (e) => {
      if (!motionEnabled) return;
      const card = e.target.closest('.tilt-3d');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg) translateY(-3px)`;
    });

    document.addEventListener('mouseout', (e) => {
      const card = e.target.closest('.tilt-3d');
      if (card && !card.contains(e.relatedTarget)) {
        card.style.transform = '';
      }
    });
  }

  // ==================== NAVIGATION & VIEW ROUTER ====================
  function switchView(target) {
    if (target === 'live-map') {
      switchView('home');
      setTimeout(() => {
        $('#section-live-map')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (target === 'emergency-info') {
      switchView('home');
      setTimeout(() => {
        $('#section-emergency-info')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }

    let resolvedView = target;
    if (target === 'dashboard') {
      if (!currentUser) {
        openAuthModal('login');
        return;
      }
      resolvedView = currentUser.role;
    }

    currentView = resolvedView;
    $$('.view-section').forEach((sec) => sec.classList.remove('active'));
    $(`#view-${resolvedView}`)?.classList.add('active');

    $$('.nav-link').forEach((btn) => {
      const navTarget = btn.getAttribute('data-nav');
      const isActive =
        navTarget === resolvedView ||
        (navTarget === 'dashboard' && ['citizen', 'admin', 'rescue'].includes(resolvedView));
      btn.classList.toggle('active', isActive);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (resolvedView === 'home') {
      renderPublicHome();
      setTimeout(() => maps.public?.invalidateSize(), 120);
    } else if (resolvedView === 'uml') {
      renderUMLGallery();
    } else if (resolvedView === 'citizen') {
      renderCitizenDashboard();
    } else if (resolvedView === 'admin') {
      renderAdminDashboard();
    } else if (resolvedView === 'rescue') {
      renderRescueDashboard();
    }
  }

  // ==================== AUTHENTICATION ====================
  function restoreSession() {
    const savedId = localStorage.getItem(CrisisStore.SESSION_KEY);
    if (savedId) {
      currentUser = state.users.find((u) => u.id === savedId) || null;
    }
    updateAuthNavbar();
  }

  function updateAuthNavbar() {
    const loginBtn = $('#nav-login-btn');
    const userGroup = $('#user-pill-group');
    const rolePill = $('#user-role-pill');
    const dashBtn = $('#nav-dashboard-btn');
    const notifWrap = $('#notif-wrapper');

    if (currentUser) {
      loginBtn.classList.add('hidden');
      userGroup.classList.remove('hidden');
      dashBtn.classList.remove('hidden');
      notifWrap.classList.remove('hidden');

      const roleLabel =
        currentUser.role === 'citizen'
          ? `👤 ${currentUser.name}`
          : currentUser.role === 'admin'
            ? `🛡️ Admin: ${currentUser.name}`
            : `🚑 ${currentUser.unitName}`;
      rolePill.textContent = roleLabel;
      renderNotifications();
    } else {
      loginBtn.classList.remove('hidden');
      userGroup.classList.add('hidden');
      dashBtn.classList.add('hidden');
      notifWrap.classList.add('hidden');
    }
  }

  function openAuthModal(tab = 'login') {
    $('#auth-modal').classList.remove('hidden');
    $('#login-error-box').classList.add('hidden');
    $('#register-error-box').classList.add('hidden');
    $('#register-success-box').classList.add('hidden');
    switchAuthTab(tab);
  }

  function closeAuthModal() {
    $('#auth-modal').classList.add('hidden');
  }

  function switchAuthTab(tab) {
    $$('.modal-tab').forEach((t) => t.classList.toggle('active', t.dataset.authTab === tab));
    $('#auth-panel-login').classList.toggle('hidden', tab !== 'login');
    $('#auth-panel-register').classList.toggle('hidden', tab !== 'register');
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const email = $('#login-email').value.trim().toLowerCase();
    const password = $('#login-password').value;
    const errBox = $('#login-error-box');

    const user = state.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.authenticate(password)) {
      errBox.textContent = 'Invalid email or password. Please verify your credentials or use a Quick Fill Demo button.';
      errBox.classList.remove('hidden');
      showToast('Invalid login credentials. Please check email/password.', 'coral');
      return;
    }

    errBox.classList.add('hidden');
    currentUser = user;
    localStorage.setItem(CrisisStore.SESSION_KEY, user.id);
    logOOMEvent({
      requestId: user.id,
      prevState: 'Guest',
      newState: `Authenticated (${user.role})`,
      actorRole: user.constructor.name,
      methodName: 'User.authenticate()'
    });
    showToast(`Signed in as ${user.name} (${user.role}).`, 'emerald');
    updateAuthNavbar();
    closeAuthModal();
    switchView(user.role);
  }

  function handleRegisterSubmit(e) {
    e.preventDefault();
    const name = $('#reg-name').value.trim();
    const email = $('#reg-email').value.trim().toLowerCase();
    const phone = $('#reg-phone').value.trim();
    const address = $('#reg-address').value.trim();
    const password = $('#reg-password').value;
    const errBox = $('#register-error-box');
    const okBox = $('#register-success-box');

    errBox.classList.add('hidden');
    okBox.classList.add('hidden');

    if (!name || !email || !phone || !address || password.length < 6) {
      errBox.textContent = 'Please complete all fields (password must be at least 6 characters).';
      errBox.classList.remove('hidden');
      return;
    }
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      errBox.textContent = 'An account with this email already exists.';
      errBox.classList.remove('hidden');
      return;
    }

    const newCitizen = new Citizen({
      id: 'u-cit-' + Date.now(),
      name,
      email,
      phone,
      address,
      password
    });
    state.users.push(newCitizen);
    CrisisStore.save(state);
    logOOMEvent({
      requestId: newCitizen.id,
      prevState: 'Unregistered',
      newState: 'Registered Citizen',
      actorRole: 'Citizen',
      methodName: 'Citizen.register()'
    });
    showToast(`Citizen account created for ${newCitizen.name}!`, 'emerald');

    okBox.textContent = 'Citizen account created! Signing you in...';
    okBox.classList.remove('hidden');
    setTimeout(() => {
      currentUser = newCitizen;
      localStorage.setItem(CrisisStore.SESSION_KEY, newCitizen.id);
      updateAuthNavbar();
      closeAuthModal();
      switchView('citizen');
    }, 650);
  }

  function logout() {
    currentUser = null;
    localStorage.removeItem(CrisisStore.SESSION_KEY);
    $('#notif-dropdown').classList.add('hidden');
    updateAuthNavbar();
    switchView('home');
  }

  // ==================== NOTIFICATIONS ====================
  function renderNotifications() {
    if (!currentUser) return;
    const mine = state.notifications.filter((n) => n.userId === currentUser.id);
    const unreadCount = mine.filter((n) => !n.read).length;
    const badge = $('#notif-badge');
    badge.textContent = unreadCount;
    badge.classList.toggle('hidden', unreadCount === 0);

    const list = $('#notif-list');
    if (mine.length === 0) {
      list.innerHTML = '<div class="notif-item muted-text">No notifications yet.</div>';
      return;
    }
    list.innerHTML = mine
      .slice(0, 12)
      .map(
        (n) => `
      <div class="notif-item ${n.read ? '' : 'unread'}">
        <div>${escapeHtml(n.message)}</div>
        <span class="notif-time">${formatDate(n.createdAt)}</span>
      </div>`
      )
      .join('');
  }

  // ==================== PUBLIC HOME VIEW ====================
  function renderPublicHome() {
    $('#hero-stat-teams').textContent = state.users.filter((u) => u.role === 'rescue').length;
    $('#hero-stat-incidents').textContent = state.incidents.length;
    $('#hero-stat-facilities').textContent = state.facilities.length;

    // Live Alerts Strip
    const alertsEl = $('#live-alerts-strip');
    alertsEl.innerHTML = state.incidents
      .slice(0, 4)
      .map((inc) => {
        const accent =
          inc.severity === 'Critical' ? 'coral' : inc.severity === 'High' ? 'amber' : 'cobalt';
        return `
        <div class="card tilt-3d">
          <div class="card-header-compact">
            <span class="pill pill-${accent}">${escapeHtml(inc.severity)} • ${escapeHtml(inc.type)}</span>
            <small class="muted-text">${formatDate(inc.createdAt)}</small>
          </div>
          <h4>${escapeHtml(inc.title)}</h4>
          <p class="muted-text" style="margin-top:0.35rem;">${escapeHtml(inc.locationName)}</p>
          <p style="font-size:0.86rem;">${escapeHtml(inc.description)}</p>
          <div class="accent-bar-bottom accent-${accent}"></div>
        </div>`;
      })
      .join('');

    // Emergency Helplines
    $('#helpline-grid').innerHTML = EMERGENCY_CONTACTS.map(
      (c) => `
      <div class="card tilt-3d">
        <div class="tilt-icon-3d pill-${c.accent}">${c.icon}</div>
        <div class="muted-text" style="font-weight:700;">${escapeHtml(c.label)}</div>
        <div class="helpline-number">${escapeHtml(c.number)}</div>
        <div class="muted-text" style="font-size:0.82rem;">${escapeHtml(c.desc)}</div>
        <div class="accent-bar-bottom accent-${c.accent}"></div>
      </div>`
    ).join('');

    // 3D Flip Safety Guidelines
    $('#safety-grid').innerHTML = SAFETY_GUIDELINES.map(
      (g) => `
      <div class="flip-card" tabindex="0" title="Hover or click to view steps">
        <div class="flip-inner">
          <div class="flip-front">
            <div class="tilt-icon-3d pill-${g.accent}" style="font-size:1.9rem;width:62px;height:62px;">${g.icon}</div>
            <h4>${escapeHtml(g.type)} Safety</h4>
            <p class="muted-text" style="margin-top:0.4rem;">${escapeHtml(g.summary)}</p>
            <span class="pill pill-${g.accent}" style="margin-top:0.5rem;">Flip for Steps ↻</span>
          </div>
          <div class="flip-back">
            <h4>${g.icon} ${escapeHtml(g.type)} Protocol</h4>
            <ul>${g.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>`
    ).join('');

    $$('.flip-card').forEach((card) => {
      card.addEventListener('click', () => card.classList.toggle('flipped'));
    });

    initOrRefreshPublicMap();
  }

  function initOrRefreshPublicMap() {
    if (!maps.public) {
      maps.public = L.map('public-map').setView([18.5, 79.5], 5);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(maps.public);
      publicLayers.incidents = L.layerGroup().addTo(maps.public);
      publicLayers.hospitals = L.layerGroup().addTo(maps.public);
      publicLayers.shelters = L.layerGroup().addTo(maps.public);
    }

    publicLayers.incidents.clearLayers();
    publicLayers.hospitals.clearLayers();
    publicLayers.shelters.clearLayers();

    state.incidents.forEach((inc) => {
      const color = inc.severity === 'Critical' ? '#E63946' : inc.severity === 'High' ? '#E98A15' : '#1D70B8';
      L.marker([inc.lat, inc.lng], { icon: createColoredIcon(color, '⚠️') })
        .bindPopup(`<strong>${escapeHtml(inc.title)}</strong><br/>Type: ${escapeHtml(inc.type)} (${escapeHtml(inc.severity)})<br/>${escapeHtml(inc.locationName)}`)
        .addTo(publicLayers.incidents);
    });

    state.facilities.forEach((fac) => {
      if (fac.category === 'Hospital') {
        L.marker([fac.lat, fac.lng], { icon: createColoredIcon('#1D70B8', '🏥') })
          .bindPopup(`<strong>${escapeHtml(fac.name)}</strong><br/>Hospital • ${escapeHtml(fac.phone)}<br/>${escapeHtml(fac.address)}`)
          .addTo(publicLayers.hospitals);
      } else {
        L.marker([fac.lat, fac.lng], { icon: createColoredIcon('#16A34A', '⛺') })
          .bindPopup(`<strong>${escapeHtml(fac.name)}</strong><br/>Relief Shelter • ${escapeHtml(fac.phone)}<br/>${escapeHtml(fac.address)}`)
          .addTo(publicLayers.shelters);
      }
    });

    syncPublicMapFilters();
  }

  function syncPublicMapFilters() {
    if (!maps.public) return;
    $$('#public-map-filters input[type="checkbox"]').forEach((cb) => {
      const layer = publicLayers[cb.value];
      if (!layer) return;
      if (cb.checked) {
        if (!maps.public.hasLayer(layer)) maps.public.addLayer(layer);
      } else {
        if (maps.public.hasLayer(layer)) maps.public.removeLayer(layer);
      }
    });
  }

  // ==================== UML DIAGRAMS GALLERY & LIGHTBOX ====================
  async function renderUMLGallery() {
    const grid = $('#uml-grid');
    grid.innerHTML = UML_DIAGRAMS_META.map(
      (meta, idx) => `
      <div class="card tilt-3d uml-card" data-uml-id="${meta.id}">
        <div class="card-header-compact" style="margin-bottom:0.2rem;">
          <h3>${escapeHtml(meta.title)}</h3>
          <span class="pill pill-${meta.accent}">${escapeHtml(meta.pill)}</span>
        </div>
        <p class="muted-text" style="font-size:0.86rem;margin-bottom:0.35rem;">${escapeHtml(meta.summary)}</p>
        <div class="uml-preview-box" id="uml-box-${meta.id}" data-uml-id="${meta.id}">
          <img id="uml-img-${meta.id}" class="hidden" alt="${escapeHtml(meta.title)}" />
          <div id="uml-placeholder-${meta.id}" class="uml-placeholder">
            <div style="font-size:1.8rem;margin-bottom:0.35rem;">📐</div>
            <strong>Drop PNG / JPG / SVG here</strong>
            <span class="muted-text" style="font-size:0.8rem;display:block;">or place <code>${escapeHtml(meta.file)}</code> in folder</span>
          </div>
        </div>
        <div class="uml-card-actions">
          <label class="btn btn-sm btn-outline-teal" style="cursor:pointer;">
            📤 Upload / Replace Image
            <input type="file" accept="image/png,image/jpeg,image/svg+xml" class="hidden uml-file-input" data-uml-id="${meta.id}" />
          </label>
          <button type="button" class="btn btn-sm btn-teal uml-zoom-btn" data-uml-idx="${idx}" disabled>
            🔍 Full-Screen Zoom
          </button>
        </div>
        <div class="accent-bar-bottom accent-${meta.accent}"></div>
      </div>`
    ).join('');

    for (let i = 0; i < UML_DIAGRAMS_META.length; i++) {
      const meta = UML_DIAGRAMS_META[i];
      bindUMLCardImage(meta, meta.file, i);

      // Check IndexedDB asynchronously afterwards; silently ignore if blocked on file://
      (async () => {
        try {
          const stored = await DiagramStore.getDiagram(meta.id);
          if (stored && typeof stored === 'string' && stored.trim().length > 0) {
            bindUMLCardImage(meta, stored, i);
          }
        } catch {
          // Silently ignore IndexedDB errors on file:// so folder PNG remains visible
        }
      })();
    }

    // Bind file inputs & drag-drop
    $$('.uml-file-input').forEach((input) => {
      input.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) handleUMLFileUpload(input.dataset.umlId, file);
      });
    });

    $$('.uml-preview-box').forEach((box) => {
      box.addEventListener('dragover', (e) => {
        e.preventDefault();
        box.classList.add('drag-over');
      });
      box.addEventListener('dragleave', () => box.classList.remove('drag-over'));
      box.addEventListener('drop', (e) => {
        e.preventDefault();
        box.classList.remove('drag-over');
        const file = e.dataTransfer.files?.[0];
        if (file) handleUMLFileUpload(box.dataset.umlId, file);
      });
    });

    $$('.uml-zoom-btn').forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(Number(btn.dataset.umlIdx)));
    });
  }

  function bindUMLCardImage(meta, src, idx) {
    const imgEl = $(`#uml-img-${meta.id}`);
    const placeholderEl = $(`#uml-placeholder-${meta.id}`);
    const zoomBtn = document.querySelector(`.uml-zoom-btn[data-uml-idx="${idx}"]`);
    if (!imgEl || !placeholderEl) return;

    function showImage(loadedSrc) {
      diagramSources[meta.id] = loadedSrc;
      imgEl.removeAttribute('hidden');
      imgEl.classList.remove('hidden');
      imgEl.style.display = 'block';
      placeholderEl.classList.add('hidden');
      if (zoomBtn) zoomBtn.disabled = false;
    }

    imgEl.onload = () => {
      showImage(src);
    };

    imgEl.onerror = () => {
      diagramSources[meta.id] = null;
      imgEl.classList.add('hidden');
      imgEl.style.display = 'none';
      placeholderEl.classList.remove('hidden');
      if (zoomBtn) zoomBtn.disabled = true;
    };

    imgEl.src = src;
    if (imgEl.complete && imgEl.naturalWidth > 0) {
      showImage(src);
    }
  }

  function handleUMLFileUpload(id, file) {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target.result;
      await DiagramStore.saveDiagram(id, dataUrl);
      const idx = UML_DIAGRAMS_META.findIndex((m) => m.id === id);
      if (idx >= 0) bindUMLCardImage(UML_DIAGRAMS_META[idx], dataUrl, idx);
    };
    reader.readAsDataURL(file);
  }

  function openLightbox(idx) {
    lightboxIndex = idx;
    lightboxZoom = 1;
    renderLightbox();
    $('#uml-lightbox').classList.remove('hidden');
  }

  function renderLightbox() {
    const meta = UML_DIAGRAMS_META[lightboxIndex];
    const src = diagramSources[meta.id];
    $('#lightbox-title').textContent = meta.title;
    $('#lightbox-subtitle').textContent = `(${lightboxIndex + 1} of ${UML_DIAGRAMS_META.length})`;
    const img = $('#lightbox-img');
    img.src = src || '';
    img.style.transform = `scale(${lightboxZoom})`;
    $('#lb-zoom-pct').textContent = `${Math.round(lightboxZoom * 100)}%`;
  }

  // ==================== CITIZEN DASHBOARD ====================
  function renderCitizenDashboard() {
    if (!currentUser || currentUser.role !== 'citizen') return;
    $('#citizen-welcome-title').textContent = `Welcome, ${currentUser.name}`;
    renderCitizenRequests();
    renderCitizenFacilities();
    setTimeout(() => {
      initCitizenSosMap();
      initCitizenFacilitiesMap();
    }, 100);
  }

  function switchCitizenTab(tabName) {
    $$('#citizen-tabs .tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.citizenTab === tabName));
    $$('#view-citizen .tab-panel').forEach((p) => p.classList.remove('active'));
    $(`#citizen-tab-${tabName}`)?.classList.add('active');

    if (tabName === 'sos') setTimeout(() => maps.citizenSos?.invalidateSize(), 100);
    if (tabName === 'facilities') setTimeout(() => maps.citizenFacilities?.invalidateSize(), 100);
  }

  function initCitizenSosMap() {
    if (!maps.citizenSos) {
      maps.citizenSos = L.map('citizen-sos-map').setView([12.9716, 77.5946], 11);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(maps.citizenSos);

      maps.citizenSos.on('click', (e) => {
        const { lat, lng } = e.latlng;
        $('#sos-lat').value = lat.toFixed(5);
        $('#sos-lng').value = lng.toFixed(5);
        if (citizenSosPinMarker) citizenSosPinMarker.setLatLng([lat, lng]);
        else citizenSosPinMarker = L.marker([lat, lng], { icon: createColoredIcon('#E63946', '🚨') }).addTo(maps.citizenSos);
      });
    }
    maps.citizenSos.invalidateSize();
  }

  function handleCitizenSosSubmit(e) {
    e.preventDefault();
    const type = $('#sos-type').value;
    const priority = $('#sos-severity').value;
    const description = $('#sos-desc').value.trim();
    const lat = parseFloat($('#sos-lat').value);
    const lng = parseFloat($('#sos-lng').value);
    const errBox = $('#sos-error-box');
    const okBox = $('#sos-success-box');

    errBox.classList.add('hidden');
    okBox.classList.add('hidden');

    if (!type || !priority || !description || Number.isNaN(lat) || Number.isNaN(lng)) {
      errBox.textContent = 'Please fill Disaster Type, Severity, Description, and valid Latitude/Longitude coordinates.';
      errBox.classList.remove('hidden');
      showToast('SOS validation error: please fill all required fields.', 'coral');
      return;
    }

    const reqId = 'REQ-' + Math.floor(300 + Math.random() * 699);
    const incId = 'inc-' + Date.now();
    const newInc = new Incident({
      id: incId,
      title: `${type} SOS Alert`,
      type,
      severity: priority,
      lat,
      lng,
      locationName: `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
      description,
      reportedBy: currentUser.id
    });
    const newReq = new EmergencyRequest({
      id: reqId,
      citizenId: currentUser.id,
      incidentId: incId,
      type,
      priority,
      status: 'Submitted',
      description,
      lat,
      lng,
      locationName: `${lat.toFixed(3)}, ${lng.toFixed(3)}`
    });

    state.incidents.unshift(newInc);
    state.requests.unshift(newReq);
    CrisisStore.save(state);
    logOOMEvent({
      requestId: reqId,
      prevState: 'None',
      newState: 'Submitted',
      actorRole: 'Citizen',
      methodName: 'Citizen.sendSOS()'
    });
    showToast(`SOS ${reqId} dispatched! (${type} • ${priority})`, 'coral');

    state.users
      .filter((u) => u.role === 'admin')
      .forEach((adm) => addNotification(adm.id, `New ${priority} SOS (${reqId}) submitted by ${currentUser.name}.`, 'alert'));

    okBox.textContent = `SOS ${reqId} dispatched! Status: Submitted. Track progress in "Track My Requests".`;
    okBox.classList.remove('hidden');
    e.target.reset();
    renderCitizenRequests();
  }

  function checkReportDuplicate() {
    const type = $('#rep-type').value;
    const lat = parseFloat($('#rep-lat').value);
    const lng = parseFloat($('#rep-lng').value);
    const warnBox = $('#report-dup-warning');
    if (!type || Number.isNaN(lat) || Number.isNaN(lng)) {
      warnBox.classList.add('hidden');
      return;
    }
    const nearby = state.incidents.find(
      (inc) => inc.type === type && haversineKm(lat, lng, inc.lat, inc.lng) <= 5
    );
    if (nearby) {
      warnBox.textContent = `⚠️ Possible Duplicate: A "${type}" incident ("${nearby.title}") was already reported within ~5 km. You may still submit if this is a distinct situation.`;
      warnBox.classList.remove('hidden');
      showToast(`Duplicate warning: "${nearby.title}" already reported within ~5 km.`, 'amber');
    } else {
      warnBox.classList.add('hidden');
    }
  }

  let reportImageData = '';
  function handleCitizenReportSubmit(e) {
    e.preventDefault();
    const type = $('#rep-type').value;
    const severity = $('#rep-severity').value;
    const locationName = $('#rep-location').value.trim();
    const lat = parseFloat($('#rep-lat').value);
    const lng = parseFloat($('#rep-lng').value);
    const description = $('#rep-desc').value.trim();
    const errBox = $('#report-error-box');
    const okBox = $('#report-success-box');

    errBox.classList.add('hidden');
    okBox.classList.add('hidden');

    if (!type || !severity || !locationName || !description || Number.isNaN(lat) || Number.isNaN(lng)) {
      errBox.textContent = 'Please complete all required disaster report fields.';
      errBox.classList.remove('hidden');
      return;
    }

    const incId = 'inc-' + Date.now();
    const reqId = 'REQ-' + Math.floor(300 + Math.random() * 699);

    state.incidents.unshift(
      new Incident({
        id: incId,
        title: `${type} — ${locationName}`,
        type,
        severity,
        lat,
        lng,
        locationName,
        description,
        imageData: reportImageData,
        reportedBy: currentUser.id
      })
    );
    state.requests.unshift(
      new EmergencyRequest({
        id: reqId,
        citizenId: currentUser.id,
        incidentId: incId,
        type,
        priority: severity,
        status: 'Submitted',
        description,
        lat,
        lng,
        locationName
      })
    );
    CrisisStore.save(state);
    logOOMEvent({
      requestId: reqId,
      prevState: 'None',
      newState: 'Submitted',
      actorRole: 'Citizen',
      methodName: 'Citizen.reportIncident()'
    });
    showToast(`Disaster report ${reqId} submitted for ${locationName}.`, 'emerald');

    state.users
      .filter((u) => u.role === 'admin')
      .forEach((adm) => addNotification(adm.id, `New Disaster Report (${reqId}) at ${locationName}.`, 'info'));

    okBox.textContent = `Disaster report submitted as ${reqId}. Thank you for alerting CrisisOps.`;
    okBox.classList.remove('hidden');
    reportImageData = '';
    $('#rep-image-preview-wrap').classList.add('hidden');
    e.target.reset();
    renderCitizenRequests();
  }

  function renderCitizenRequests() {
    const list = $('#citizen-requests-list');
    const mine = state.requests.filter((r) => r.citizenId === currentUser.id);
    if (mine.length === 0) {
      list.innerHTML = '<div class="card muted-text">You have not submitted any SOS or disaster reports yet.</div>';
      return;
    }

    const states = EmergencyRequest.STATES;
    list.innerHTML = mine
      .map((req) => {
        const currentIdx = states.indexOf(req.status);
        const team = state.users.find((u) => u.id === req.assignedTeamId);
        return `
        <div class="card">
          <div class="card-header-compact">
            <div>
              <strong>${escapeHtml(req.id)} • ${escapeHtml(req.type)}</strong>
              <span class="pill ${getPriorityPillClass(req.priority)}" style="margin-left:0.4rem;">${escapeHtml(req.priority)}</span>
            </div>
            <span class="pill ${getStatePillClass(req.status)}">${escapeHtml(req.status)}</span>
          </div>
          <p>${escapeHtml(req.description)}</p>
          <div class="muted-text" style="font-size:0.84rem;">
            Coordinates: ${req.lat.toFixed(4)}, ${req.lng.toFixed(4)}
            ${team ? ` • Assigned Unit: <strong>${escapeHtml(team.unitName)}</strong>` : ''}
            ${req.completionDate ? ` • Resolved: ${formatDate(req.completionDate)}` : ''}
          </div>
          <div class="tracker-5step">
            ${states
            .map((st, idx) => {
              const cls = idx < currentIdx ? 'done' : idx === currentIdx ? (req.status === 'Resolved' ? 'done' : 'current') : '';
              return `
                <div class="step-node ${cls}">
                  <div class="step-circle">${idx < currentIdx || (idx === currentIdx && req.status === 'Resolved') ? '✓' : idx + 1}</div>
                  <div class="step-label">${escapeHtml(st)}</div>
                </div>`;
            })
            .join('')}
          </div>
        </div>`;
      })
      .join('');
  }

  function initCitizenFacilitiesMap() {
    if (!maps.citizenFacilities) {
      maps.citizenFacilities = L.map('citizen-facilities-map').setView([13.0, 78.0], 5);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(maps.citizenFacilities);
    }
    state.facilities.forEach((fac) => {
      const color = fac.category === 'Hospital' ? '#1D70B8' : '#16A34A';
      const emoji = fac.category === 'Hospital' ? '🏥' : '⛺';
      L.marker([fac.lat, fac.lng], { icon: createColoredIcon(color, emoji) })
        .bindPopup(`<strong>${escapeHtml(fac.name)}</strong><br/>${escapeHtml(fac.category)} • ${escapeHtml(fac.phone)}`)
        .addTo(maps.citizenFacilities);
    });
    maps.citizenFacilities.invalidateSize();
  }

  function renderCitizenFacilities() {
    $('#citizen-facilities-list').innerHTML = state.facilities
      .map(
        (fac) => `
      <div class="card tilt-3d" style="padding:1rem;">
        <div class="card-header-compact" style="margin-bottom:0.35rem;">
          <strong>${escapeHtml(fac.name)}</strong>
          <span class="pill ${fac.category === 'Hospital' ? 'pill-cobalt' : 'pill-emerald'}">${escapeHtml(fac.category)}</span>
        </div>
        <div class="muted-text" style="font-size:0.86rem;">${escapeHtml(fac.address)}</div>
        <div style="margin-top:0.45rem;display:flex;justify-content:space-between;align-items:center;">
          <strong>📞 ${escapeHtml(fac.phone)}</strong>
          <button type="button" class="btn btn-sm btn-outline-teal focus-fac-btn" data-lat="${fac.lat}" data-lng="${fac.lng}">View on Map</button>
        </div>
      </div>`
      )
      .join('');

    $$('.focus-fac-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        maps.citizenFacilities?.setView([Number(btn.dataset.lat), Number(btn.dataset.lng)], 13, { animate: true });
      });
    });
  }

  // ==================== ADMINISTRATOR DASHBOARD ====================
  function renderAdminDashboard() {
    if (!currentUser || currentUser.role !== 'admin') return;

    const totalIncidents = state.incidents.length;
    const pendingReqs = state.requests.filter((r) => ['Submitted', 'Under Review'].includes(r.status)).length;
    const activeOps = state.requests.filter((r) => ['Assigned', 'In Progress'].includes(r.status)).length;
    const resolvedCases = state.requests.filter((r) => r.status === 'Resolved').length;

    $('#admin-kpi-grid').innerHTML = `
      <div class="card tilt-3d">
        <div class="tilt-icon-3d pill-cobalt">📍</div>
        <div class="kpi-value">${totalIncidents}</div>
        <div class="muted-text">Total Incidents</div>
        <div class="accent-bar-bottom accent-cobalt"></div>
      </div>
      <div class="card tilt-3d">
        <div class="tilt-icon-3d pill-amber">⏳</div>
        <div class="kpi-value">${pendingReqs}</div>
        <div class="muted-text">Pending Requests</div>
        <div class="accent-bar-bottom accent-amber"></div>
      </div>
      <div class="card tilt-3d">
        <div class="tilt-icon-3d pill-coral">🚑</div>
        <div class="kpi-value">${activeOps}</div>
        <div class="muted-text">Active Rescue Ops</div>
        <div class="accent-bar-bottom accent-coral"></div>
      </div>
      <div class="card tilt-3d">
        <div class="tilt-icon-3d pill-emerald">✅</div>
        <div class="kpi-value">${resolvedCases}</div>
        <div class="muted-text">Resolved Cases</div>
        <div class="accent-bar-bottom accent-emerald"></div>
      </div>`;

    // Rescue Teams panel
    const teams = state.users.filter((u) => u.role === 'rescue');
    $('#admin-teams-grid').innerHTML = teams
      .map(
        (t) => `
      <div class="team-row-card">
        <div>
          <strong>${escapeHtml(t.unitName)}</strong>
          <div class="muted-text" style="font-size:0.82rem;">${escapeHtml(t.specialty)} • ${escapeHtml(t.name)}</div>
        </div>
        <span class="pill ${t.status === 'Available' ? 'pill-emerald' : 'pill-coral'}">${escapeHtml(t.status)}</span>
      </div>`
      )
      .join('');

    // Requests Table
    const availableTeams = teams.filter((t) => t.status === 'Available');
    $('#admin-requests-tbody').innerHTML = state.requests
      .map((req) => {
        const citizen = state.users.find((u) => u.id === req.citizenId);
        const assignedTeam = state.users.find((u) => u.id === req.assignedTeamId);

        let actionHtml = '<span class="muted-text">No actions pending</span>';
        if (req.status === 'Submitted') {
          actionHtml = `<button type="button" class="btn btn-sm btn-amber-3d adm-open-review" data-req-id="${req.id}">Open Review</button>`;
        } else if (req.status === 'Under Review') {
          const optionsHtml = availableTeams
            .map((t) => `<option value="${t.id}">${escapeHtml(t.unitName)}</option>`)
            .join('');
          actionHtml = `
            <div style="display:flex;flex-direction:column;gap:0.4rem;">
              <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                <select class="adm-team-select" data-req-id="${req.id}" style="padding:0.3rem;border-radius:6px;">
                  <option value="">Select Available Team...</option>
                  ${optionsHtml}
                </select>
                <button type="button" class="btn btn-sm btn-cobalt adm-assign-btn" data-req-id="${req.id}">Assign</button>
              </div>
              <button type="button" class="btn btn-sm btn-ghost-dark adm-close-invalid" data-req-id="${req.id}">Close as Invalid</button>
            </div>`;
        } else if (req.status === 'Assigned' || req.status === 'In Progress') {
          actionHtml = `<span class="pill pill-cobalt">Awaiting Field Team</span>`;
        } else if (req.status === 'Resolved') {
          actionHtml = `<span class="pill pill-emerald">Completed</span>`;
        }

        const priorityControl =
          req.status === 'Submitted' || req.status === 'Under Review'
            ? `<select class="adm-priority-select" data-req-id="${req.id}" style="padding:0.3rem;border-radius:6px;">
                ${['Critical', 'High', 'Medium', 'Low']
              .map((p) => `<option value="${p}" ${req.priority === p ? 'selected' : ''}>${p}</option>`)
              .join('')}
              </select>`
            : `<span class="pill ${getPriorityPillClass(req.priority)}">${escapeHtml(req.priority)}</span>`;

        return `
        <tr>
          <td><strong>${escapeHtml(req.id)}</strong><br/><span class="muted-text">${escapeHtml(req.type)}</span></td>
          <td>
            <strong>${escapeHtml(citizen ? citizen.name : 'Citizen')}</strong><br/>
            <span class="muted-text">${escapeHtml(req.description)}</span>
          </td>
          <td>${priorityControl}</td>
          <td><span class="pill ${getStatePillClass(req.status)}">${escapeHtml(req.status)}</span></td>
          <td>${assignedTeam ? escapeHtml(assignedTeam.unitName) : '<span class="muted-text">Unassigned</span>'}</td>
          <td>${actionHtml}</td>
        </tr>`;
      })
      .join('');

    // Users Directory
    $('#admin-users-tbody').innerHTML = state.users
      .map(
        (u) => `
      <tr>
        <td><strong>${escapeHtml(u.name)}</strong></td>
        <td><span class="pill pill-teal">${escapeHtml(u.role.toUpperCase())}</span></td>
        <td>${escapeHtml(u.email)}</td>
        <td>${escapeHtml(u.phone)}</td>
        <td class="muted-text">${escapeHtml(u.unitName || u.address || u.department || '—')}</td>
      </tr>`
      )
      .join('');

    bindAdminTableActions();
    setTimeout(() => initOrRefreshAdminMap(), 100);
  }

  function bindAdminTableActions() {
    $$('.adm-priority-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const req = state.requests.find((r) => r.id === sel.dataset.reqId);
        if (req) {
          const prevP = req.priority;
          req.priority = sel.value;
          CrisisStore.save(state);
          logOOMEvent({
            requestId: req.id,
            prevState: `Priority:${prevP}`,
            newState: `Priority:${req.priority}`,
            actorRole: 'Admin',
            methodName: 'Admin.assignPriority()'
          });
          showToast(`${req.id} priority updated to ${req.priority}.`, 'amber');
        }
      });
    });

    $$('.adm-open-review').forEach((btn) => {
      btn.addEventListener('click', () => {
        const req = state.requests.find((r) => r.id === btn.dataset.reqId);
        if (req && req.canTransitionTo('Under Review')) {
          const prev = req.status;
          req.transitionTo('Under Review');
          CrisisStore.save(state);
          logOOMEvent({
            requestId: req.id,
            prevState: prev,
            newState: req.status,
            actorRole: 'Admin',
            methodName: 'Admin.reviewRequest()'
          });
          showToast(`${req.id} moved to Under Review.`, 'cobalt');
          addNotification(req.citizenId, `Your request ${req.id} is now Under Review by Command Center.`, 'info');
          renderAdminDashboard();
        }
      });
    });

    $$('.adm-assign-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reqId = btn.dataset.reqId;
        const select = document.querySelector(`.adm-team-select[data-req-id="${reqId}"]`);
        const teamId = select?.value;
        if (!teamId) {
          showToast('Please select an Available Rescue Team first.', 'amber');
          return;
        }
        const req = state.requests.find((r) => r.id === reqId);
        const team = state.users.find((u) => u.id === teamId);
        if (!req || !team || !req.canTransitionTo('Assigned')) return;

        const prev = req.status;
        req.transitionTo('Assigned');
        req.assignedTeamId = team.id;
        team.status = 'Busy';

        state.assignments.unshift(
          new Assignment({
            id: 'ASG-' + Date.now(),
            requestId: req.id,
            teamId: team.id,
            assignedBy: currentUser.id,
            status: 'Active'
          })
        );
        CrisisStore.save(state);
        logOOMEvent({
          requestId: req.id,
          prevState: prev,
          newState: req.status,
          actorRole: 'Admin',
          methodName: 'Admin.assignTeam()'
        });
        showToast(`${req.id} assigned to ${team.unitName}.`, 'cobalt');

        addNotification(team.id, `New Rescue Assignment: ${req.id} (${req.type}) — Priority: ${req.priority}.`, 'alert');
        addNotification(req.citizenId, `${team.unitName} has been assigned to your request ${req.id}.`, 'info');
        renderAdminDashboard();
      });
    });

    $$('.adm-close-invalid').forEach((btn) => {
      btn.addEventListener('click', () => {
        const req = state.requests.find((r) => r.id === btn.dataset.reqId);
        if (req && req.canTransitionTo('Resolved')) {
          const prev = req.status;
          req.transitionTo('Resolved');
          CrisisStore.save(state);
          logOOMEvent({
            requestId: req.id,
            prevState: prev,
            newState: req.status,
            actorRole: 'Admin',
            methodName: 'Admin.closeInvalid()'
          });
          showToast(`${req.id} closed as invalid/duplicate.`, 'amber');
          addNotification(req.citizenId, `Request ${req.id} was closed as invalid/duplicate during review.`, 'info');
          renderAdminDashboard();
        }
      });
    });
  }

  let adminLayerGroup = null;
  function initOrRefreshAdminMap() {
    if (!maps.admin) {
      maps.admin = L.map('admin-map').setView([18.5, 79.5], 5);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(maps.admin);
      adminLayerGroup = L.layerGroup().addTo(maps.admin);
    }
    adminLayerGroup.clearLayers();
    state.requests.forEach((req) => {
      const color = req.priority === 'Critical' ? '#E63946' : req.priority === 'High' ? '#E98A15' : '#1D70B8';
      L.marker([req.lat, req.lng], { icon: createColoredIcon(color, '📍') })
        .bindPopup(`<strong>${escapeHtml(req.id)} (${escapeHtml(req.type)})</strong><br/>Priority: ${escapeHtml(req.priority)}<br/>State: ${escapeHtml(req.status)}`)
        .addTo(adminLayerGroup);
    });
    maps.admin.invalidateSize();
  }

  function openAdminReportModal() {
    const body = $('#report-printable-body');
    const resolved = state.requests.filter((r) => r.status === 'Resolved').length;
    const active = state.requests.filter((r) => ['Assigned', 'In Progress'].includes(r.status)).length;
    const pending = state.requests.filter((r) => ['Submitted', 'Under Review'].includes(r.status)).length;

    body.innerHTML = `
      <div style="border-bottom:2px solid #0B3B49;padding-bottom:0.75rem;margin-bottom:1rem;">
        <h2>CrisisOps — Operations Summary Report</h2>
        <p class="muted-text">Generated on ${new Date().toLocaleString('en-IN')} • SIH26206 Command Center</p>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.75rem;margin-bottom:1.25rem;">
        <div class="card" style="padding:0.75rem;text-align:center;"><strong>${state.incidents.length}</strong><div class="muted-text">Incidents</div></div>
        <div class="card" style="padding:0.75rem;text-align:center;"><strong>${pending}</strong><div class="muted-text">Pending</div></div>
        <div class="card" style="padding:0.75rem;text-align:center;"><strong>${active}</strong><div class="muted-text">Active Ops</div></div>
        <div class="card" style="padding:0.75rem;text-align:center;"><strong>${resolved}</strong><div class="muted-text">Resolved</div></div>
      </div>
      <table class="data-table">
        <thead><tr><th>ID</th><th>Type</th><th>Priority</th><th>Status</th><th>Location</th></tr></thead>
        <tbody>
          ${state.requests
        .map(
          (r) => `<tr>
              <td>${escapeHtml(r.id)}</td>
              <td>${escapeHtml(r.type)}</td>
              <td>${escapeHtml(r.priority)}</td>
              <td>${escapeHtml(r.status)}</td>
              <td>${escapeHtml(r.locationName || `${r.lat}, ${r.lng}`)}</td>
            </tr>`
        )
        .join('')}
        </tbody>
      </table>`;
    $('#report-modal').classList.remove('hidden');
  }

  // ==================== RESCUE TEAM DASHBOARD ====================
  function renderRescueDashboard() {
    if (!currentUser || currentUser.role !== 'rescue') return;

    const statusPill = $('#rescue-unit-status-pill');
    statusPill.textContent = `Status: ${currentUser.status}`;
    statusPill.className = `pill ${currentUser.status === 'Available' ? 'pill-emerald' : 'pill-coral'}`;
    $('#rescue-welcome-title').textContent = `${currentUser.unitName} Operations`;
    $('#rescue-unit-subtitle').textContent = `${currentUser.specialty} • Commander: ${currentUser.name}`;

    const myRequests = state.requests.filter((r) => r.assignedTeamId === currentUser.id);
    const activeReqs = myRequests.filter((r) => ['Assigned', 'In Progress'].includes(r.status));
    const completedReqs = myRequests.filter((r) => r.status === 'Resolved');

    const grid = $('#rescue-assigned-grid');
    if (activeReqs.length === 0) {
      grid.innerHTML = '<div class="card muted-text">No active rescue assignments right now. Your unit is standing by.</div>';
    } else {
      grid.innerHTML = activeReqs
        .map((req) => {
          const citizen = state.users.find((u) => u.id === req.citizenId);
          const actionBtn =
            req.status === 'Assigned'
              ? `<button type="button" class="btn btn-sm btn-teal rescue-accept-btn" data-req-id="${req.id}">✓ Accept Assignment</button>`
              : `<button type="button" class="btn btn-sm btn-emerald rescue-resolve-btn" data-req-id="${req.id}">🏁 Mark Resolved</button>`;

          return `
          <div class="card tilt-3d">
            <div class="card-header-compact">
              <div>
                <strong>${escapeHtml(req.id)} • ${escapeHtml(req.type)}</strong>
                <span class="pill ${getPriorityPillClass(req.priority)}" style="margin-left:0.4rem;">${escapeHtml(req.priority)}</span>
              </div>
              <span class="pill ${getStatePillClass(req.status)}">${escapeHtml(req.status)}</span>
            </div>
            <p>${escapeHtml(req.description)}</p>
            <div class="muted-text" style="font-size:0.85rem;margin-bottom:0.85rem;">
              Citizen: <strong>${escapeHtml(citizen ? citizen.name : 'Citizen')}</strong> • 📞 ${escapeHtml(citizen ? citizen.phone : 'N/A')}
            </div>
            <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
              ${actionBtn}
              <button type="button" class="btn btn-sm btn-outline-teal rescue-focus-map-btn" data-req-id="${req.id}">🎯 Focus on Map</button>
            </div>
            <div class="accent-bar-bottom accent-cobalt"></div>
          </div>`;
        })
        .join('');
    }

    const compEl = $('#rescue-completed-list');
    if (completedReqs.length === 0) {
      compEl.innerHTML = '<div class="muted-text">No completed operations recorded yet for this unit.</div>';
    } else {
      compEl.innerHTML = completedReqs
        .map(
          (r) => `
        <div class="team-row-card">
          <div>
            <strong>${escapeHtml(r.id)} • ${escapeHtml(r.type)}</strong>
            <div class="muted-text" style="font-size:0.84rem;">${escapeHtml(r.description)}</div>
          </div>
          <span class="pill pill-emerald">Resolved • ${formatDate(r.completionDate)}</span>
        </div>`
        )
        .join('');
    }

    bindRescueActions();
    setTimeout(() => initOrRefreshRescueMap(activeReqs), 100);
  }

  let rescueLayerGroup = null;
  function initOrRefreshRescueMap(activeReqs) {
    if (!maps.rescue) {
      maps.rescue = L.map('rescue-map').setView([18.5, 79.5], 5);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(maps.rescue);
      rescueLayerGroup = L.layerGroup().addTo(maps.rescue);
    }
    rescueLayerGroup.clearLayers();
    rescueMarkersMap = {};

    activeReqs.forEach((req) => {
      const marker = L.marker([req.lat, req.lng], { icon: createColoredIcon('#E63946', '🚑') })
        .bindPopup(`<strong>${escapeHtml(req.id)} • ${escapeHtml(req.type)}</strong><br/>${escapeHtml(req.description)}`)
        .addTo(rescueLayerGroup);
      rescueMarkersMap[req.id] = marker;
    });

    if (activeReqs.length > 0) {
      maps.rescue.setView([activeReqs[0].lat, activeReqs[0].lng], 11);
    }
    maps.rescue.invalidateSize();
  }

  function bindRescueActions() {
    $$('.rescue-accept-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const req = state.requests.find((r) => r.id === btn.dataset.reqId);
        if (req && req.canTransitionTo('In Progress')) {
          const prev = req.status;
          req.transitionTo('In Progress');
          const asg = state.assignments.find((a) => a.requestId === req.id && a.teamId === currentUser.id);
          if (asg) asg.status = 'In Progress';
          CrisisStore.save(state);
          logOOMEvent({
            requestId: req.id,
            prevState: prev,
            newState: req.status,
            actorRole: 'RescueTeam',
            methodName: 'RescueTeam.acceptAssignment()'
          });
          showToast(`${currentUser.unitName} accepted ${req.id} (In Progress).`, 'cobalt');
          addNotification(req.citizenId, `${currentUser.unitName} has accepted and is en route for ${req.id}.`, 'info');
          renderRescueDashboard();
        }
      });
    });

    $$('.rescue-resolve-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const req = state.requests.find((r) => r.id === btn.dataset.reqId);
        if (req && req.canTransitionTo('Resolved')) {
          const prev = req.status;
          req.transitionTo('Resolved');
          currentUser.status = 'Available';
          const asg = state.assignments.find((a) => a.requestId === req.id && a.teamId === currentUser.id);
          if (asg) asg.status = 'Completed';
          CrisisStore.save(state);
          logOOMEvent({
            requestId: req.id,
            prevState: prev,
            newState: req.status,
            actorRole: 'RescueTeam',
            methodName: 'RescueTeam.updateProgress() / Assignment.completeAssignment()'
          });
          showToast(`${req.id} marked Resolved! ${currentUser.unitName} is Available.`, 'emerald');
          addNotification(req.citizenId, `Your request ${req.id} has been marked Resolved by ${currentUser.unitName}.`, 'info');
          renderRescueDashboard();
        }
      });
    });

    $$('.rescue-focus-map-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const req = state.requests.find((r) => r.id === btn.dataset.reqId);
        if (req && maps.rescue) {
          maps.rescue.setView([req.lat, req.lng], 14, { animate: true });
          rescueMarkersMap[req.id]?.openPopup();
        }
      });
    });
  }

  // ==================== INITIALIZATION & EVENT WIRING ====================
  function bindEvents() {
    // Navbar & view links
    $$('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchView(el.dataset.nav);
      });
    });

    // Motion toggle
    $('#motion-toggle-btn').addEventListener('click', () => {
      motionEnabled = !motionEnabled;
      localStorage.setItem(CrisisStore.MOTION_KEY, motionEnabled ? 'on' : 'off');
      applyMotionPreference();
    });

    // Notification dropdown
    $('#notif-bell-btn').addEventListener('click', () => {
      $('#notif-dropdown').classList.toggle('hidden');
    });
    $('#mark-all-read-btn').addEventListener('click', () => {
      if (!currentUser) return;
      state.notifications.forEach((n) => {
        if (n.userId === currentUser.id) n.read = true;
      });
      CrisisStore.save(state);
      renderNotifications();
    });

    // Auth modal & buttons
    $('#nav-login-btn').addEventListener('click', () => openAuthModal('login'));
    $('#auth-modal-close').addEventListener('click', closeAuthModal);
    $('#nav-logout-btn').addEventListener('click', logout);
    $$('.modal-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchAuthTab(tab.dataset.authTab));
    });
    $$('.btn-demo').forEach((btn) => {
      btn.addEventListener('click', () => {
        const role = btn.dataset.demoRole;
        if (role === 'citizen') {
          $('#login-email').value = 'ananya@crisisops.in';
          $('#login-password').value = 'citizen123';
        } else if (role === 'admin') {
          $('#login-email').value = 'admin@crisisops.in';
          $('#login-password').value = 'admin123';
        } else if (role === 'rescue') {
          $('#login-email').value = 'team.alpha@crisisops.in';
          $('#login-password').value = 'rescue123';
        }
      });
    });
    $('#login-form').addEventListener('submit', handleLoginSubmit);
    $('#register-form').addEventListener('submit', handleRegisterSubmit);

    // Hero & SOS shortcuts
    const goSOS = () => {
      if (currentUser && currentUser.role === 'citizen') {
        switchView('citizen');
        switchCitizenTab('sos');
      } else if (currentUser) {
        switchView(currentUser.role);
      } else {
        openAuthModal('login');
      }
    };
    $('#nav-sos-btn').addEventListener('click', goSOS);
    $('#hero-sos-btn').addEventListener('click', goSOS);
    $('#hero-report-btn').addEventListener('click', () => {
      if (currentUser && currentUser.role === 'citizen') {
        switchView('citizen');
        switchCitizenTab('report');
      } else {
        openAuthModal('login');
      }
    });
    $('#hero-uml-btn').addEventListener('click', () => switchView('uml'));

    // Public map filters
    $$('#public-map-filters input').forEach((cb) => {
      cb.addEventListener('change', syncPublicMapFilters);
    });

    // Citizen dashboard events
    $$('[data-citizen-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchCitizenTab(btn.dataset.citizenTab));
    });
    $('#sos-autopick-btn').addEventListener('click', () => {
      const lat = 12.9716;
      const lng = 77.5946;
      $('#sos-lat').value = lat;
      $('#sos-lng').value = lng;
      if (maps.citizenSos) {
        maps.citizenSos.setView([lat, lng], 13);
        if (citizenSosPinMarker) citizenSosPinMarker.setLatLng([lat, lng]);
        else citizenSosPinMarker = L.marker([lat, lng], { icon: createColoredIcon('#E63946', '🚨') }).addTo(maps.citizenSos);
      }
    });
    $('#citizen-sos-form').addEventListener('submit', handleCitizenSosSubmit);
    $('#citizen-report-form').addEventListener('submit', handleCitizenReportSubmit);
    ['#rep-type', '#rep-lat', '#rep-lng'].forEach((sel) => {
      $(sel).addEventListener('change', checkReportDuplicate);
    });
    $('#rep-image').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        reportImageData = ev.target.result;
        $('#rep-image-preview').src = reportImageData;
        $('#rep-image-preview-wrap').classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    });
    $('#rep-clear-img').addEventListener('click', () => {
      reportImageData = '';
      $('#rep-image').value = '';
      $('#rep-image-preview-wrap').classList.add('hidden');
    });

    // Admin report modal
    $('#admin-generate-report-btn').addEventListener('click', openAdminReportModal);
    $('#report-modal-close').addEventListener('click', () => $('#report-modal').classList.add('hidden'));
    $('#report-close-btn').addEventListener('click', () => $('#report-modal').classList.add('hidden'));
    $('#report-print-btn').addEventListener('click', () => window.print());

    // UML Lightbox controls
    $('#lb-close-btn').addEventListener('click', () => $('#uml-lightbox').classList.add('hidden'));
    $('#lb-zoom-in').addEventListener('click', () => {
      lightboxZoom = Math.min(3, +(lightboxZoom + 0.25).toFixed(2));
      renderLightbox();
    });
    $('#lb-zoom-out').addEventListener('click', () => {
      lightboxZoom = Math.max(0.5, +(lightboxZoom - 0.25).toFixed(2));
      renderLightbox();
    });
    $('#lb-zoom-reset').addEventListener('click', () => {
      lightboxZoom = 1;
      renderLightbox();
    });
    $('#lb-prev-btn').addEventListener('click', () => {
      for (let step = 1; step <= UML_DIAGRAMS_META.length; step++) {
        const candidate = (lightboxIndex - step + UML_DIAGRAMS_META.length) % UML_DIAGRAMS_META.length;
        if (diagramSources[UML_DIAGRAMS_META[candidate].id]) {
          lightboxIndex = candidate;
          lightboxZoom = 1;
          renderLightbox();
          break;
        }
      }
    });
    $('#lb-next-btn').addEventListener('click', () => {
      for (let step = 1; step <= UML_DIAGRAMS_META.length; step++) {
        const candidate = (lightboxIndex + step) % UML_DIAGRAMS_META.length;
        if (diagramSources[UML_DIAGRAMS_META[candidate].id]) {
          lightboxIndex = candidate;
          lightboxZoom = 1;
          renderLightbox();
          break;
        }
      }
    });

    // Multilingual switcher
    $$('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
    });

    // Team & SIH modal
    $('#nav-about-btn')?.addEventListener('click', openAboutModal);
    $('#footer-about-btn')?.addEventListener('click', openAboutModal);
    $('#about-modal-close')?.addEventListener('click', () => $('#about-modal').classList.add('hidden'));

    // OOM Object Inspector drawer
    $('#oom-inspector-toggle')?.addEventListener('click', () => {
      const drawer = $('#oom-inspector-drawer');
      const isHidden = drawer.classList.toggle('hidden');
      $('#oom-inspector-toggle').setAttribute('aria-expanded', String(!isHidden));
      if (!isHidden) {
        unseenOomCount = 0;
        $('#oom-inspector-badge')?.classList.add('hidden');
        renderOOMInspector();
      }
    });
    $('#oom-drawer-close')?.addEventListener('click', () => {
      $('#oom-inspector-drawer').classList.add('hidden');
      $('#oom-inspector-toggle').setAttribute('aria-expanded', 'false');
    });
    $$('.oom-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        $$('.oom-tab').forEach((t) => t.classList.toggle('active', t === tab));
        $$('.oom-panel').forEach((p) => p.classList.remove('active'));
        $(`#oom-panel-${tab.dataset.oomTab}`)?.classList.add('active');
      });
    });

    // Reset Demo Data (preserves uploaded UML diagrams in IndexedDB)
    $('#btn-reset-demo').addEventListener('click', () => {
      state = CrisisStore.resetDemoData();
      if (currentUser) {
        currentUser = state.users.find((u) => u.email === currentUser.email) || null;
        if (!currentUser) localStorage.removeItem(CrisisStore.SESSION_KEY);
      }
      updateAuthNavbar();
      renderOOMInspector();
      showToast('Demo data restored cleanly (UML diagrams preserved).', 'emerald');
      switchView(currentUser ? currentUser.role : 'home');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyMotionPreference();
    applyLanguage(currentLang);
    init3DParallaxAndTilt();
    bindEvents();
    restoreSession();
    renderOOMInspector();
    renderPublicHome();
  });
})();
