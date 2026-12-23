// Nayan web client: authentication, API hydration, role-aware controls, and persistent mutations.
(() => {
  const BHOPAL = { lat: 23.2599, lon: 77.4126 };
  const apiRoot = location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';
  let token = localStorage.getItem('nayan-token');
  let profile = null;
  let prior = null;
  let writes = Promise.resolve();
  let registering = false;
  let leafletMap = null;
  let routeLayer = null;
  let refreshSequence = 0;
  const $ = (id) => document.getElementById(id);
  const copy = (x) => JSON.parse(JSON.stringify(x));
  function mountAuthExperience() {
    const screen = $('authScreen'), card = screen?.querySelector('.auth-card'), form = $('authForm');
    if (!screen || !card || !form || $('loginRole')) return;
    screen.classList.add('auth-screen-modern');
    const shell = document.createElement('div'); shell.className = 'auth-shell';
    const story = document.createElement('section'); story.className = 'auth-story';
    story.innerHTML = '<div class="auth-story-kicker">NAYAN · RESPONSE INTELLIGENCE</div><h2>Turn incident reports into a coordinated response.</h2><p>Local machine-learning support helps teams review incoming reports, spot nearby similarities, and consider available response units.</p><div class="auth-ai-list"><article><span>01</span><div><b>Incident text model</b><small>Suggests a category from the report description.</small></div></article><article><span>02</span><div><b>Nearby report matching</b><small>Highlights similar open reports close to the incident.</small></div></article><article><span>03</span><div><b>Dispatch support</b><small>Ranks available units by capability and distance.</small></div></article></div><div class="auth-story-foot"><b>People stay in control</b><small>Suggestions need staff review. The prototype does not dispatch teams automatically.</small></div>';
    screen.append(shell); shell.append(story, card); card.classList.add('auth-card-modern');
    const roleField = document.createElement('div'); roleField.className = 'auth-role-field';
    const roleLabel = document.createElement('label'); roleLabel.htmlFor = 'loginRole'; roleLabel.textContent = 'Sign in as';
    const roleSelect = document.createElement('select'); roleSelect.id = 'loginRole'; roleSelect.autocomplete = 'off';
    [['CITIZEN', 'Citizen'], ['RESPONDER', 'Responder'], ['ADMIN', 'Administrator']].forEach(([value, label]) => {
      const option = document.createElement('option'); option.value = value; option.textContent = label; roleSelect.append(option);
    });
    roleField.append(roleLabel, roleSelect);
    form.insertBefore(roleField, $('authEmail'));
    const style = document.createElement('style');
    style.textContent = `
      .auth-screen-modern{background:radial-gradient(ellipse at 17% 16%,#1d514c 0,transparent 38%),linear-gradient(135deg,#0c1725,#14263a);padding:28px}
      .auth-shell{width:min(1080px,100%);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(360px,440px);border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 30px 90px #0005}
      .auth-story{padding:52px 48px;color:#eef6f6;background:linear-gradient(150deg,#122334,#113d3c);display:flex;flex-direction:column;justify-content:center;min-height:570px}
      .auth-story-kicker{color:#83d5c9;font-size:10px;font-weight:800;letter-spacing:1.8px}
      .auth-story h2{max-width:470px;margin:17px 0 12px;font:800 clamp(27px,3.6vw,40px)/1.12 Manrope;letter-spacing:-1.2px}
      .auth-story>p{max-width:440px;margin:0;color:#b9c9d1;font-size:13px;line-height:1.7}
      .auth-ai-list{display:grid;gap:13px;margin:30px 0 25px}
      .auth-ai-list article{display:flex;gap:13px;align-items:flex-start;padding:13px;border:1px solid #ffffff18;border-radius:11px;background:#ffffff08}
      .auth-ai-list article>span{color:#81d7ca;font:700 11px Manrope;padding-top:2px}
      .auth-ai-list b,.auth-ai-list small,.auth-story-foot b,.auth-story-foot small{display:block}
      .auth-ai-list b{font-size:12px}.auth-ai-list small{margin-top:4px;color:#aebfc8;font-size:11px;line-height:1.45}
      .auth-story-foot{border-top:1px solid #ffffff20;padding-top:17px}.auth-story-foot b{font-size:11px;color:#dff5ef}.auth-story-foot small{margin-top:5px;color:#9fb2bd;font-size:10px;line-height:1.5}
      .auth-card-modern{width:auto;border-radius:0;box-shadow:none;padding:40px 36px;display:flex;flex-direction:column;justify-content:center}
      .auth-card-modern h1{font-size:25px}.auth-card-modern .auth-form{gap:11px}
      .auth-role-field label{display:block;margin-bottom:6px;color:#596675;font-size:11px;font-weight:600}
      .auth-role-field select{width:100%;background:#fff;color:#243140}
      .auth-card-modern .auth-form input,.auth-card-modern .auth-form select{min-height:45px}
      .auth-card-modern .auth-form input:focus,.auth-card-modern .auth-form select:focus{outline:3px solid #0e948822;border-color:#0e9488}
      @media(max-width:760px){.auth-screen-modern{padding:16px}.auth-shell{width:min(470px,100%);grid-template-columns:1fr}.auth-story{min-height:0;padding:25px 25px 19px}.auth-story h2{font-size:25px;margin:11px 0 7px}.auth-story>p{font-size:11px}.auth-ai-list{grid-template-columns:1fr 1fr;gap:7px;margin:15px 0}.auth-ai-list article{padding:9px;gap:8px}.auth-ai-list article:last-child{display:none}.auth-ai-list small{font-size:10px}.auth-story-foot{padding-top:10px}.auth-card-modern{padding:25px}}
      .intelligence-panel{margin:16px 0}.intelligence-title{display:flex;align-items:center;gap:9px}.intelligence-badge{background:#e7f6f3;color:#08786f;border-radius:20px;padding:5px 8px;font-size:9px;font-weight:800;letter-spacing:.7px}.intelligence-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:13px}.intelligence-stat{padding:12px 14px;background:#f6f8fa;border:1px solid #edf0f2;border-radius:9px}.intelligence-stat b{display:block;font:800 19px Manrope}.intelligence-stat span{font-size:10px;color:#71808d}.intelligence-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.intelligence-item{border:1px solid #e8edf0;border-radius:10px;padding:13px}.intelligence-item-head{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:9px}.intelligence-item-head b{font-size:12px}.intelligence-row{font-size:10px;color:#5f6c79;line-height:1.5;margin-top:6px}.intelligence-row strong{color:#344353}.intelligence-method{color:#87929d;font-size:9px;margin-top:9px}.intelligence-empty{padding:16px;color:#7b8794;font-size:11px}.intelligence-footer{padding:12px 18px;border-top:1px solid #edf0f2;color:#7b8794;font-size:10px;line-height:1.5}
      .dispatch-backdrop{position:fixed;inset:0;z-index:60;background:#13203388;display:none;align-items:center;justify-content:center;padding:20px}.dispatch-backdrop.show{display:flex}.dispatch-card{width:min(560px,100%);max-height:min(90vh,760px);overflow:auto;background:#fff;border-radius:15px;box-shadow:0 20px 80px #14243766}.dispatch-head{padding:18px 21px;border-bottom:1px solid #e8ecf1;display:flex;justify-content:space-between;align-items:center}.dispatch-head h2{margin:0;font:800 17px Manrope;color:#182230}.dispatch-head button{border:0;background:transparent;font-size:22px;color:#768390}.dispatch-form{padding:19px 21px;display:grid;gap:14px}.dispatch-form label{font-size:11px;color:#4d5b68;font-weight:700}.dispatch-form select{margin-top:6px;width:100%;padding:11px;border:1px solid #e1e7eb;border-radius:8px;background:#fff;color:#243343}.dispatch-hint{padding:11px;background:#f4f8f8;border:1px solid #e7efee;border-radius:8px;color:#677680;font-size:11px;line-height:1.5}.dispatch-suggestion{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #e6ecef}.dispatch-suggestion small{display:block;color:#7c8893;font-size:10px;margin-top:3px}.dispatch-error{min-height:15px;color:#c84c44;font-size:11px}.dispatch-actions{display:flex;justify-content:flex-end;gap:8px;padding:0 21px 20px}
      @media(max-width:850px){.intelligence-list{grid-template-columns:1fr}.intelligence-summary{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media(max-width:520px){.intelligence-summary{grid-template-columns:1fr 1fr}.intelligence-summary .intelligence-stat:last-child{display:none}}
    `;
    document.head.append(style);
    const context = document.createElement('div'); context.className = 'auth-story-kicker'; context.textContent = 'SECURE WORKSPACE SIGN-IN';
    card.insertBefore(context, $('authTitle'));
  }
  function mountIntelligencePanel() {
    const metrics = $('metrics');
    if (!metrics || $('intelligencePanel')) return;
    const panel = document.createElement('section'); panel.id = 'intelligencePanel'; panel.className = 'panel intelligence-panel hidden';
    panel.innerHTML = '<div class="panel-title"><div><div class="intelligence-title"><h2>Incident intelligence</h2><span class="intelligence-badge">ML ASSISTED</span></div><small>Highest-severity open reports · text classification, nearby match detection, and response-unit ranking.</small></div></div><div class="panel-body" id="intelligenceBody"><div class="intelligence-empty">Loading review suggestions…</div></div><div class="intelligence-footer">Review suggestions are based on the eight highest-severity open reports. Prototype decision support only: model confidence is not calibrated, severity is rule-based, and unit ranking uses capability and straight-line distance. Staff make the final decisions.</div>';
    metrics.after(panel);
  }
  mountAuthExperience();
  mountIntelligencePanel();
  function renderIntelligence(data) {
    const body = $('intelligenceBody');
    if (!body) return;
    if (!data) { body.innerHTML = '<div class="intelligence-empty">Incident intelligence is available to responders and administrators.</div>'; return; }
    if (data.unavailable) { body.innerHTML = '<div class="intelligence-empty">Could not load review suggestions. Refresh the page or try again shortly.</div>'; return; }
    const summary = `<div class="intelligence-summary"><div class="intelligence-stat"><b>${Number(data.active_reports) || 0}</b><span>Active reports</span></div><div class="intelligence-stat"><b>${Number(data.category_reviews) || 0}</b><span>Category suggestions to review</span></div><div class="intelligence-stat"><b>${Number(data.duplicate_flags) || 0}</b><span>Reports with nearby matches</span></div></div>`;
    const items = (data.items || []).map((item) => {
      const severityValue = String(item.severity || '').toLowerCase();
      const severityClass = ['critical', 'high', 'medium', 'low'].includes(severityValue) ? severityValue : '';
      const matchText = item.possible_duplicates?.length
        ? item.possible_duplicates.map((candidate) => `${esc(candidate.incident_id)} (${esc(candidate.distance_km)} km)`).join(' · ')
        : 'No similar open report found within 1 km';
      const recommendation = item.recommended_units?.[0];
      const dispatchText = recommendation
        ? `${esc(recommendation.name)} · ${esc(recommendation.distance_km)} km · ${esc(recommendation.reason)}`
        : item.status === 'Reported' ? 'No available unit to rank' : 'Unit ranking shown for unassigned reports';
      const reviewLabel = item.category_review ? 'Review suggestion' : 'Matches reported type';
      return `<article class="intelligence-item"><div class="intelligence-item-head"><b>${esc(item.incident_id)} · ${esc(item.reported_type)}</b><span class="severity ${severityClass}">${esc(item.severity)}</span></div><div class="intelligence-row"><strong>Text model suggests:</strong> ${esc(item.suggested_type)} · ${Math.round((Number(item.model_confidence) || 0) * 100)}% prototype confidence · ${reviewLabel}</div><div class="intelligence-row"><strong>Nearby text matches:</strong> ${matchText}</div><div class="intelligence-row"><strong>Unit ranking:</strong> ${dispatchText}</div><div class="intelligence-method">Reported at ${esc(item.place)} · current status: ${esc(item.status)}</div></article>`;
    }).join('');
    body.innerHTML = summary + (items ? `<div class="intelligence-list">${items}</div>` : '<div class="intelligence-empty">No active reports need review.</div>');
  }
  function updateAnalyticsView() {
    const data = db._analytics || {}, total = data.total ?? db.incidents.length, active = data.active ?? db.incidents.filter((i) => !['Resolved', 'Cancelled'].includes(i.status)).length;
    const resolved = data.resolved ?? db.incidents.filter((i) => i.status === 'Resolved').length;
    const deployed = db.resources.filter((r) => r.status !== 'Available').length;
    $('analyticsMetrics').innerHTML = metric('Reports this period', total, 'tracked incident reports', '⌖') + metric('Average severity', data.average_severity ?? 0, 'weighted incident score', '◉') + metric('Resolution rate', `${Math.round(resolved / (total || 1) * 100)}%`, 'reports currently resolved', '✓') + metric('Units deployed', deployed, 'assigned or en route', '◷');
    $('donutTotal').textContent = total;
    const categories = Object.entries(data.by_type || {}).sort((a, b) => b[1] - a[1]).slice(0, 4), colors = ['#d84e4c', '#e5a142', '#5698b2', '#49a080'];
    let cursor = 0; const stops = categories.map(([, count], index) => { const start = cursor; cursor += total ? count / total * 100 : 0; return `${colors[index]} ${start}% ${cursor}%`; });
    if (stops.length) document.querySelector('.donut').style.background = `conic-gradient(${stops.join(',')})`;
    $('donutLegend').innerHTML = categories.map(([name, count], index) => `<div class="dlegend"><i style="background:${colors[index]}"></i>${esc(name)} <b style="color:#364451;margin-left:4px">${count}</b></div>`).join('');
    const daily = data.daily || [], max = Math.max(1, ...daily.map((point) => point.count));
    $('volumeChart').innerHTML = daily.map((point, index) => `<div class="bar-col"><span class="bar-val">${point.count}</span><div class="bar ${index === daily.length - 1 ? 'darkbar' : ''}" style="height:${Math.max(3, point.count / max * 90)}%"></div><span class="bar-label">${new Date(`${point.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span></div>`).join('');
    const critical = db.incidents.filter((i) => i.severity === 'Critical'), criticalAssigned = critical.filter((i) => i.unit && i.unit !== 'Unassigned').length;
    const capacity = db.shelters.reduce((sum, shelter) => sum + Number(shelter.capacity || 0), 0), occupied = db.shelters.reduce((sum, shelter) => sum + Number(shelter.occupied || 0), 0);
    const metrics = [['Critical incidents assigned', critical.length ? Math.round(criticalAssigned / critical.length * 100) : 0], ['Reports resolved', Math.round(resolved / (total || 1) * 100)], ['Shelter capacity in use', capacity ? Math.round(occupied / capacity * 100) : 0]];
    $('performance').innerHTML = metrics.map(([label, value]) => `<div style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:7px"><span>${esc(label)}</span><b>${value}%</b></div><div class="progress"><i style="width:${value}%"></i></div></div>`).join('');
    $('readiness').innerHTML = db.resources.map((r) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eff2f4;font-size:11px"><span>${esc(r.type)}</span><span style="color:${r.status === 'Available' ? '#318b66' : '#88939f'}">${esc(r.name)} · ${esc(r.status)}</span></div>`).join('');
  }
  window.renderAnalytics = updateAnalyticsView;
  const api = async (path, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(`${apiRoot}${path}`, { ...options, headers });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const error = new Error(body.detail || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return response.status === 204 ? null : response.json();
  };
  const mapIncident = (i) => ({
    id: i.id, type: i.type, place: i.place, desc: i.description,
    people: i.people_affected, medical: i.medical_required, score: i.severity_score,
    severity: i.severity_level, status: i.status, unit: i.unit,
    time: new Date(i.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    x: 25 + ((Number(i.longitude) * 1000) % 55), y: 24 + ((Number(i.latitude) * 1000) % 51),
    latitude: i.latitude, longitude: i.longitude, desc: i.description
  });
  async function hydrate() {
    const sequence = ++refreshSequence;
    const [incidents, resources, shelters, alerts, missions, analytics] = await Promise.all([
      api('/api/incidents'), api('/api/resources'), api('/api/shelters'), api('/api/alerts'),
      api('/api/missions'), profile.role === 'CITIZEN' ? null : api('/api/analytics')
    ]);
    if (sequence !== refreshSequence) return;
    db._analytics = analytics;
    db.incidents = incidents.map(mapIncident);
    db.resources = resources.map((r) => ({ ...r, skill: r.skills, icon: r.type === 'Ambulance' ? '✚' : r.type === 'Fire team' ? '♨' : '⚑' }));
    db.shelters = shelters;
    db.alerts = alerts.map((a) => ({ title: `${a.title}${a.area && a.area !== 'District-wide' ? ` · ${a.area}` : ''}`, text: a.message, level: a.severity, time: new Date(a.created_at).toLocaleString() }));
    db.missions = missions;
    // Keep the staff roster and mission participants out of the shared browser cache.
    delete db._intelligence;
    saveDashboardState();
    prior = copy(db);
    render();
    if (leafletMap) drawMarkers();
    if (profile.role !== 'CITIZEN') {
      const intelligence = await api('/api/intelligence/overview').catch(() => ({ unavailable: true }));
      if (sequence === refreshSequence) renderIntelligence(intelligence);
    }
  }
  function profileBadge(user) {
    if (user.role === 'ADMIN') return 'AD';
    if (user.role === 'RESPONDER') return 'RS';
    const names = user.name.trim().split(/\s+/);
    const first = Array.from(names[0]);
    const second = names.length > 1 ? Array.from(names.at(-1))[0] : first[1];
    return [first[0], second].join('').toUpperCase() || 'C';
  }
  function setupResponders() {
    const form = $('responderForm'), list = $('responderList'), message = $('responderMessage');
    const submit = $('createResponder'), refresh = $('refreshResponders');
    if (form.onsubmit) return;
    let requestId = 0;
    async function refreshRoster() {
      const current = ++requestId;
      refresh.disabled = true;
      $('rosterCount').textContent = 'Loading accounts…';
      try {
        const accounts = await api('/api/admin/users?role=RESPONDER', { cache: 'no-store' });
        if (current !== requestId) return;
        const responders = accounts.filter((row) => row.role === 'RESPONDER');
        $('rosterCount').textContent = `${responders.length} registered`;
        list.innerHTML = responders.map((row) =>
          `<li><div class="avatar" aria-hidden="true">RS</div><div><b>${esc(row.name)}</b>
            <span class="responder-email">${esc(row.email)}</span></div></li>`
        ).join('') || '<li>No responders yet. Add the first account using the form.</li>';
      } catch {
        if (current === requestId) $('rosterCount').textContent = 'Could not load accounts. Select Refresh to retry.';
      } finally {
        if (current === requestId) refresh.disabled = false;
      }
    }
    refresh.onclick = refreshRoster;
    document.querySelector('[data-view="responders"]').addEventListener('click', refreshRoster);
    document.querySelectorAll('.nav-item:not([data-view="responders"]), #notificationBtn').forEach((item) => {
      item.addEventListener('click', () => {
        form.reset();
        message.textContent = '';
      });
    });
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (profile?.role !== 'ADMIN' || submit.disabled) return;
      const name = $('responderName').value.trim(), email = $('responderEmail').value.trim();
      message.classList.add('error');
      if (name.length < 2) {
        message.textContent = 'Enter a name with at least two characters.';
        $('responderName').focus();
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        message.textContent = 'Enter a valid email address.';
        $('responderEmail').focus();
        return;
      }
      message.textContent = '';
      submit.disabled = true;
      submit.textContent = 'Adding responder…';
      try {
        const account = await api('/api/admin/users?role=RESPONDER', {
          method: 'POST', body: JSON.stringify({ name, email, password: $('responderPassword').value })
        });
        form.reset();
        message.classList.remove('error');
        message.textContent = `${account.name} can now sign in as a Responder with ${account.email}.`;
        await refreshRoster();
      } catch (error) {
        message.textContent = error.status === 422
          ? 'Check the name, email and password length (10 to 128 characters).'
          : error.status === 409 ? 'This email is already registered. Use a different email address.'
          : error.status === 401 ? 'Your session expired. Sign in again.'
          : 'Could not add the responder. Please try again.';
      } finally {
        submit.disabled = false;
        submit.textContent = 'Add responder';
      }
    };
  }
  function configureRole() {
    document.body.classList.toggle('citizen-mode', profile.role === 'CITIZEN');
    $('intelligencePanel')?.classList.toggle('hidden', profile.role === 'CITIZEN');
    if (!document.getElementById('roleViewStyles')) {
      const style = document.createElement('style');
      style.id = 'roleViewStyles';
      style.textContent = '.citizen-mode #incidentsTable .table-action{display:none!important}';
      document.head.append(style);
    }
    document.querySelector('.profile b').textContent = profile.name;
    document.querySelector('.profile span').textContent = profile.role[0] + profile.role.slice(1).toLowerCase();
    const badge = profileBadge(profile);
    document.querySelectorAll('.profile .avatar, .top-right .avatar').forEach((el) => { el.textContent = badge; });
    document.querySelectorAll('.nav-item').forEach((item) => {
      const v = item.dataset.view;
      const adminOnly = ['resources', 'responders'].includes(v);
      item.classList.toggle('hidden', (adminOnly && profile.role !== 'ADMIN') || (v === 'analytics' && profile.role === 'CITIZEN'));
    });
    $('view-responders').classList.toggle('hidden', profile.role !== 'ADMIN');
    if (profile.role === 'ADMIN') setupResponders();
    if (profile.role !== 'ADMIN') {
      document.querySelectorAll('[data-modal="resource"],[data-modal="shelter"],[data-modal="alert"],#exportBtn').forEach((el) => el.classList.add('hidden'));
    }
    if (profile.role === 'CITIZEN') {
      $('assignBtn')?.classList.add('hidden');
      document.querySelectorAll('#incidentsTable .table-action').forEach((el) => el.classList.add('hidden'));
      document.querySelectorAll('[data-view="alerts"],[data-view="shelters"]').forEach((el) => el.classList.remove('hidden'));
    }
    if (!window.nayanCitizenActionGuard) {
      const originalCycleIncident = window.cycleIncident;
      window.cycleIncident = (id) => {
        if (profile?.role === 'CITIZEN') return toast('Citizens can report incidents and track response status.');
        if (db.missions.some((mission) => mission.incident_id === id)) return toast('This incident status follows mission progress in Mission Control.');
        return originalCycleIncident?.(id);
      };
      window.nayanCitizenActionGuard = true;
    }
    if (!document.getElementById('logoutBtn')) {
      const b = document.createElement('button'); b.id = 'logoutBtn'; b.className = 'iconbtn'; b.textContent = 'Sign out';
      b.onclick = () => {
        for (const key of ['nayan-token', 'nayan-user', 'nayan-state']) localStorage.removeItem(key);
        location.reload();
      };
      document.querySelector('.top-right').prepend(b);
    }
  }
  function showAuthError(message) { $('authError').textContent = message; }
  $('authSwitch').onclick = () => {
    registering = !registering;
    $('authName').classList.toggle('hidden', !registering);
    $('authName').required = registering;
    $('loginRole').closest('.auth-role-field').classList.toggle('hidden', registering);
    $('loginRole').disabled = registering;
    $('authTitle').textContent = registering ? 'Create your account' : 'Welcome back';
    $('authSubtitle').textContent = registering ? 'Citizen accounts can submit and track emergency reports.' : 'Choose your account type, then sign in to your Nayan workspace.';
    $('authSubmit').textContent = registering ? 'Create citizen account' : 'Sign in';
    $('authSwitchLabel').textContent = registering ? 'Already registered?' : 'New to Nayan?';
    $('authSwitch').textContent = registering ? 'Sign in' : 'Create citizen account';
    $('authPassword').autocomplete = registering ? 'new-password' : 'current-password';
    showAuthError('');
  };
  $('authForm').onsubmit = async (event) => {
    event.preventDefault(); showAuthError(''); $('authSubmit').disabled = true;
    try {
      const result = await api(registering ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST', body: JSON.stringify(registering
          ? { name: $('authName').value, email: $('authEmail').value, password: $('authPassword').value }
          : { email: $('authEmail').value, password: $('authPassword').value, role: $('loginRole').value })
      });
      token = result.access_token; profile = result.user;
      localStorage.setItem('nayan-token', token); localStorage.setItem('nayan-user', JSON.stringify(profile));
      await enterApp();
    } catch (error) { showAuthError(error.message); }
    finally { $('authSubmit').disabled = false; }
  };
  async function enterApp() {
    window.nayanRemote = { persist, renderMissions, role: profile.role };
    configureRole(); setupMissionAssignment();
    await hydrate(); $('authScreen').classList.add('hidden');
    installMap(); addPhotoControl();
    startSocket();
  }
  async function persistChanges() {
    if (!profile || !prior) return;
    const before = prior;
    // Persist additions and status transitions through role-checked API routes.
    for (const i of db.incidents) {
      const old = before.incidents.find((x) => x.id === i.id);
      if (!old) {
        const duplicates = await api('/api/incidents/check-duplicates', { method: 'POST', body: JSON.stringify({ type: i.type, description: i.desc, place: i.place, latitude: i.latitude || BHOPAL.lat, longitude: i.longitude || BHOPAL.lon, people_affected: Number(i.people) || 0, medical_required: !!i.medical }) }).catch(() => ({ possible_duplicates: [] }));
        if (duplicates.possible_duplicates?.length) toast(`Possible duplicate nearby: ${duplicates.possible_duplicates[0].incident_id} · review recommended`);
        await api('/api/incidents', { method: 'POST', body: JSON.stringify({ type: i.type, description: i.desc, place: i.place, latitude: i.latitude || BHOPAL.lat, longitude: i.longitude || BHOPAL.lon, people_affected: Number(i.people) || 0, medical_required: !!i.medical }) });
      } else if (old.status !== i.status && profile.role !== 'CITIZEN') {
        await api(`/api/incidents/${encodeURIComponent(i.id)}/status`, { method: 'PATCH', body: JSON.stringify({ status: i.status, note: 'Status updated from command interface' }) });
      }
    }
    if (profile.role === 'ADMIN') {
      for (const r of db.resources) {
        const old = before.resources.find((x) => x.name === r.name);
        if (!old) await api('/api/resources', { method: 'POST', body: JSON.stringify({ name: r.name, type: r.type, base: r.base, capacity: r.capacity, skills: r.skill || r.skills || '', status: r.status }) });
        else if (old.status !== r.status && r.id && !db.missions.some((m) => !before.missions.some((x) => x.id === m.id) && m.unit === r.name)) await api(`/api/resources/${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: r.status }) });
      }
      for (const s of db.shelters) if (!before.shelters.some((x) => x.name === s.name)) await api('/api/shelters', { method: 'POST', body: JSON.stringify({ name: s.name, place: s.place, capacity: Number(s.capacity), occupied: Number(s.occupied) || 0 }) });
      for (const a of db.alerts) if (!before.alerts.some((x) => x.title === a.title)) await api('/api/alerts', { method: 'POST', body: JSON.stringify({ title: a.title, message: a.text, severity: a.level, area: a.title.split(' · ').slice(1).join(' · ') || 'District-wide' }) });
    }
    await hydrate();
  }
  function persist() {
    writes = writes.then(persistChanges).catch((error) => { console.error('Nayan sync failed:', error); toast(`Could not sync changes: ${error.message}`); });
    return writes;
  }
  function startSocket() {
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    const address = location.protocol === 'file:' ? 'ws://127.0.0.1:8000/api/ws' : `${scheme}://${location.host}/api/ws`;
    const socket = new WebSocket(address);
    socket.onopen = () => socket.send(`Bearer ${token}`);
    socket.onmessage = () => hydrate().catch(console.error);
    socket.onclose = () => { if (token) setTimeout(startSocket, 3500); };
  }
  function installMap() {
    if (document.querySelector('script[data-leaflet]')) return;
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.append(css);
    const script = document.createElement('script'); script.dataset.leaflet = 'true'; script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => {
      const wrap = document.querySelector('.map-wrap');
      const target = document.createElement('div'); target.id = 'liveMap'; target.style.cssText = 'position:absolute;inset:0;z-index:2'; wrap.append(target);
      leafletMap = L.map(target, { scrollWheelZoom: false }).setView([BHOPAL.lat, BHOPAL.lon], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(leafletMap);
      leafletMap.on('click', (event) => {
        const form = $('dynamicForm');
        if (form?.querySelector('[name="latitude"]')) {
          setIncidentCoordinates(form, event.latlng.lat, event.latlng.lng, 'Map location selected');
          toast('Incident coordinates selected from the map');
        }
      });
      document.querySelectorAll('.map-bg,.river,.road,.district,#markers,.map-caption').forEach((el) => el.classList.add('hidden'));
      drawMarkers(); setTimeout(() => leafletMap.invalidateSize(), 100);
    };
    document.head.append(script);
  }
  function setIncidentCoordinates(form, latitude, longitude, message) {
    const latField = form.querySelector('[name="latitude"]');
    const lonField = form.querySelector('[name="longitude"]');
    if (!latField || !lonField) return;
    latField.value = Number(latitude).toFixed(6);
    lonField.value = Number(longitude).toFixed(6);
    const status = form.querySelector('[data-location-status]');
    if (status) status.textContent = message;
  }
  function locateIncident(form, button) {
    const status = form.querySelector('[data-location-status]');
    if (!navigator.geolocation) {
      if (status) status.textContent = 'Location is unavailable in this browser. Enter coordinates manually.';
      return;
    }
    button.disabled = true;
    button.textContent = 'Getting location…';
    if (status) status.textContent = 'Waiting for device location permission…';
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude, accuracy } = position.coords;
      setIncidentCoordinates(form, latitude, longitude, `Device location captured · approximately ${Math.round(accuracy)} m accuracy. Check that the pin matches the incident.`);
      button.disabled = false;
      button.textContent = 'Use my current location';
    }, (error) => {
      const messages = {
        1: 'Location permission was denied. Allow location in your browser settings, or enter coordinates manually.',
        2: 'Your device could not determine a location. Try again outdoors or enter coordinates manually.',
        3: 'Location request timed out. Try again or enter coordinates manually.'
      };
      if (status) status.textContent = messages[error.code] || 'Could not get your location. Enter coordinates manually.';
      button.disabled = false;
      button.textContent = 'Try location again';
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  }
  function drawMarkers() {
    if (!leafletMap) return;
    if (window.nayanMarkerLayer) window.nayanMarkerLayer.remove();
    window.nayanMarkerLayer = L.layerGroup().addTo(leafletMap);
    db.incidents.forEach((incident) => {
      const lat = Number(incident.latitude) || BHOPAL.lat, lon = Number(incident.longitude) || BHOPAL.lon;
      const color = incident.severity === 'Critical' ? '#d94d4d' : incident.severity === 'High' ? '#d8912e' : '#318b66';
      const marker = L.circleMarker([lat, lon], { radius: incident.severity === 'Critical' ? 9 : 7, color: '#fff', weight: 2, fillColor: color, fillOpacity: .95 }).addTo(window.nayanMarkerLayer);
      const popup = document.createElement('div'), title = document.createElement('b');
      title.textContent = incident.type; popup.append(title, document.createElement('br'), document.createTextNode(incident.place), document.createElement('br'), document.createTextNode(`${incident.severity} · ${incident.score}/100`), document.createElement('br'), document.createTextNode(incident.status));
      marker.bindPopup(popup);
    });
  }
  async function drawRoute(incidentId, resourceId) {
    try {
      const route = await api(`/api/routes/${encodeURIComponent(incidentId)}?resource_id=${resourceId}`);
      if (!leafletMap) { showView('overview'); toast(`${route.distance_km} km · ${route.duration_minutes} min · ${route.provider}`); return; }
      showView('overview');
      const coords = route.coordinates.map(([lon, lat]) => [lat, lon]);
      if (routeLayer) routeLayer.remove();
      routeLayer = L.polyline(coords, { color: '#137f79', weight: 5, opacity: .88 }).addTo(leafletMap);
      leafletMap.fitBounds(routeLayer.getBounds(), { padding: [25, 25] });
      toast(`${route.distance_km} km · ${route.duration_minutes} min · ${route.provider}`);
    } catch (error) { toast(error.message); }
  }
  const missionSteps = {
    Assigned: { label: 'Dispatch', next: 'En route' },
    'En route': { label: 'Mark arrived', next: 'Arrived' },
    Arrived: { label: 'Complete', next: 'Completed' }
  };
  function incidentRows() {
    // The API returns the newest mission first. Keep one row per incident.
    const byIncident = new Map();
    for (const mission of db.missions) {
      if (!byIncident.has(mission.incident_id)) byIncident.set(mission.incident_id, mission);
    }
    return db.incidents.map((incident) => {
      const mission = byIncident.get(incident.id);
      const closed = ['Resolved', 'Cancelled'].includes(incident.status) || mission?.status === 'Completed';
      const unassigned = !mission && !closed && incident.unit === 'Unassigned';
      const joined = mission?.responders?.some((person) => person.id === profile.id);
      return { incident, mission, closed, unassigned, joined };
    }).sort((a, b) => Number(a.closed) - Number(b.closed) || b.incident.score - a.incident.score);
  }
  function missionActions({mission, closed, unassigned, joined}) {
    const responder = profile.role === 'RESPONDER';
    if (closed) return '<span class="sub-cell">Closed</span>';
    if (unassigned) {
      return `<button class="btn primary" data-action="assign">${responder ? 'Respond' : 'Assign unit'}</button>`;
    }
    if (!mission) return '<span class="sub-cell">No linked mission</span>';
    const step = missionSteps[mission.status];
    const actions = [];
    if (responder && !joined) actions.push('<button class="btn primary" data-action="join">Join mission</button>');
    if (responder && joined) actions.push('<span class="joined">Joined</span>');
    if (step) actions.push(`<button class="btn" data-action="advance" data-next="${step.next}">${step.label}</button>`);
    actions.push('<button class="btn" data-action="route">Route</button>');
    return actions.join('');
  }
  function renderMissions() {
    const staff = ['ADMIN', 'RESPONDER'].includes(profile.role);
    const allRows = incidentRows();
    const active = allRows.filter((row) => row.mission && !row.closed);
    const rows = staff ? allRows : active;
    const available = db.resources.filter((r) => r.status === 'Available').length;
    $('missionMetrics').innerHTML =
      (staff ? metric('Unassigned', rows.filter((r) => r.unassigned).length, 'reports waiting for a unit', '⌖')
             : metric('Awaiting dispatch', active.filter((r) => r.mission.status === 'Assigned').length, 'teams preparing to leave', '◷')) +
      metric('Active missions', active.length, 'teams assigned or on scene', '➤') +
      metric('En route', active.filter((r) => r.mission.status === 'En route').length, 'teams travelling to incidents', '⌖') +
      metric('Available units', available, 'ready for assignment', '♧');
    const filter = staff ? $('missionFilter').value : 'active';
    const query = staff ? $('missionSearch').value.trim().toLowerCase() : '';
    const visible = rows.filter(({ incident, mission, closed, unassigned, joined }) => {
      if (filter === 'unassigned' && !unassigned) return false;
      if (filter === 'active' && (closed || !mission)) return false;
      if (filter === 'closed' && !closed) return false;
      if (filter === 'mine' && (!joined || closed)) return false;
      return !query || [incident.id, incident.type, incident.place, mission?.id, mission?.unit, incident.unit]
        .some((part) => part?.toLowerCase().includes(query));
    });
    $('missionCount').textContent = `${visible.length} of ${rows.length} ${staff ? 'incidents' : 'active missions'}`;
    $('missionsTable').innerHTML = visible.map((row) => {
      const { incident: i, mission: m, closed } = row;
      const time = m && new Date(m.assigned_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const names = staff ? m?.responders?.map((person) => esc(person.name)).join(', ') : '';
      const status = closed ? (i.status === 'Cancelled' ? 'Cancelled' : 'Resolved') : (m?.status || i.status);
      return `<tr data-incident-id="${esc(i.id)}" data-mission-id="${esc(m?.id || '')}" class="${closed ? 'mission-closed' : ''}">
        <td><div class="type-cell">${esc(i.type)}</div><div>${esc(i.place)}</div>
          <div class="sub-cell">${esc(i.id)} · ${esc(i.people)} affected${i.medical ? ' · Medical' : ''}</div></td>
        <td><span class="severity ${esc(sevClass(i.severity))}">${esc(i.severity)} · ${esc(i.score)}</span></td>
        <td><b>${esc(m?.unit || i.unit || 'Unassigned')}</b>
          ${m ? `<div class="sub-cell">${esc(m.id)} · ${esc(time)}</div>` : ''}
          ${names ? `<div class="sub-cell">Responders · ${names}</div>` : ''}</td>
        <td><span class="status ${closed ? 'resolved' : m ? 'assigned' : ''}">${esc(status)}</span></td>
        ${staff ? `<td class="mission-controls"><div class="mission-actions">${missionActions(row)}</div></td>` : ''}
      </tr>`;
    }).join('') || `<tr><td colspan="${staff ? 5 : 4}" class="empty-row">${!staff ? 'No active missions.' : rows.length ? 'No incidents match these filters.' : 'No incidents reported yet.'}</td></tr>`;
  }
  function addPhotoControl() {
    document.addEventListener('click', (event) => {
      if (event.target.closest('[data-modal="incident"]')) setTimeout(() => {
        const form = $('dynamicForm');
        if (form && !form.querySelector('[name="image"]')) {
          const field = document.createElement('div'); field.className = 'field full';
          field.innerHTML = '<label>Attach photo (JPEG, PNG or WebP · max 5 MB)</label><input name="image" type="file" accept="image/jpeg,image/png,image/webp">'; form.append(field);
        }
        if (form && !form.querySelector('[name="latitude"]')) {
          const field = document.createElement('div'); field.className = 'field full';
          field.innerHTML = '<label>Exact incident coordinates (required)</label><div style="display:flex;gap:8px"><input name="latitude" type="number" step="any" min="-90" max="90" required placeholder="Latitude"><input name="longitude" type="number" step="any" min="-180" max="180" required placeholder="Longitude"></div><small data-location-status role="status" aria-live="polite" style="display:block;color:#71808d;margin-top:6px">Use your device location or enter the incident coordinates manually.</small>';
          const locationButton = document.createElement('button');
          locationButton.type = 'button';
          locationButton.className = 'btn';
          locationButton.style.marginTop = '8px';
          locationButton.textContent = 'Use my current location';
          locationButton.addEventListener('click', () => locateIncident(form, locationButton));
          field.append(locationButton);
          form.append(field);
        }
        const description = form?.querySelector('[name="desc"]'), kind = form?.querySelector('[name="type"]');
        if (description && !description.dataset.classifierReady) {
          const note = document.createElement('div'); note.className = 'field full'; note.style.cssText = 'font-size:11px;color:#71808d';
          description.closest('.field').after(note); let timer;
          description.addEventListener('input', () => {
            clearTimeout(timer);
            if (description.value.trim().length < 5) { note.textContent = ''; return; }
            timer = setTimeout(async () => {
              try {
                const suggestion = await api('/api/intelligence/classify', { method: 'POST', body: JSON.stringify({ text: description.value }) });
                note.replaceChildren();
                if (suggestion.matched_signals) {
                  note.append(document.createTextNode(`AI suggested category: ${suggestion.suggested_type} (${Math.round(suggestion.confidence * 100)}% model confidence). `));
                  const choose = document.createElement('button'); choose.type = 'button'; choose.className = 'btn'; choose.textContent = 'Use suggestion';
                  choose.onclick = () => { if ([...kind.options].some((option) => option.text === suggestion.suggested_type)) kind.value = suggestion.suggested_type; };
                  note.append(choose);
                }
              } catch { note.textContent = ''; }
            }, 650);
          });
          description.dataset.classifierReady = 'true';
        }
        const saveButton = $('saveModal');
        if (saveButton && !saveButton.dataset.coordinateHook) {
          const original = saveButton.onclick;
          saveButton.onclick = (submitEvent) => {
            const previousFirstIncidentId = db.incidents[0]?.id;
            const latitude = Number.parseFloat(form.querySelector('[name="latitude"]')?.value);
            const longitude = Number.parseFloat(form.querySelector('[name="longitude"]')?.value);
            original?.call(saveButton, submitEvent);
            const submittedIncident = db.incidents[0]?.id !== previousFirstIncidentId ? db.incidents[0] : null;
            if (submittedIncident && Number.isFinite(latitude) && Number.isFinite(longitude)) {
              submittedIncident.latitude = latitude; submittedIncident.longitude = longitude;
              saveDashboardState();
              if (leafletMap) { drawMarkers(); leafletMap.panTo([latitude, longitude]); }
            }
          };
          saveButton.dataset.coordinateHook = 'true';
        }
      }, 0);
      if (event.target.id === 'saveModal' && $('modalTitle')?.textContent?.includes('incident')) {
        const photo = $('dynamicForm')?.querySelector('[name="image"]')?.files?.[0];
        if (!photo) return;
        if (photo.size > 5_000_000) { event.preventDefault(); event.stopImmediatePropagation(); toast('Image must be 5 MB or smaller'); return; }
        setTimeout(async () => {
          try {
            await writes;
            const description = $('dynamicForm')?.querySelector('[name="desc"]')?.value;
            const incident = db.incidents.find((i) => i.desc === description);
            if (!incident) return;
            const body = new FormData(); body.append('image', photo);
            await api(`/api/incidents/${encodeURIComponent(incident.id)}/image`, { method: 'POST', body });
            toast('Incident photo uploaded');
          } catch (error) { toast(`Image upload failed: ${error.message}`); }
        }, 10);
      }
    });
  }
  function setupMissionAssignment() {
    const button = $('assignBtn');
    if (!button || button.dataset.manualAssignmentReady || !['ADMIN', 'RESPONDER'].includes(profile?.role)) return;
    const responder = profile.role === 'RESPONDER';
    $('missionHeading').textContent = 'Incident response';
    $('missionIntro').textContent = responder
      ? 'Choose a report to respond to, or join a team already on a mission.'
      : 'Assign a unit to a new report or follow an existing mission.';
    $('missionFilters').classList.remove('hidden');
    $('missionActionHeading').classList.remove('hidden');
    button.classList.remove('hidden');
    if (responder) $('missionFilter').add(new Option('My active missions', 'mine'));
    $('missionSearch').oninput = renderMissions;
    $('missionFilter').onchange = renderMissions;
    const backdrop = document.createElement('div'); backdrop.id = 'dispatchDialog'; backdrop.className = 'dispatch-backdrop';
    backdrop.innerHTML = '<section class="dispatch-card" role="dialog" aria-modal="true" aria-labelledby="dispatchTitle"><div class="dispatch-head"><div><h2 id="dispatchTitle">Assign a response unit</h2><small style="display:block;margin-top:4px;color:#768390;font-size:11px">Choose the incident and available unit. Suggestions never assign automatically.</small></div><button type="button" data-close-dispatch aria-label="Close">×</button></div><form class="dispatch-form" id="dispatchForm"><div><label for="dispatchIncident">Incident</label><select id="dispatchIncident" required><option value="">Choose an unassigned incident</option></select></div><div class="dispatch-hint" id="dispatchSuggestions">Choose an incident to see optional ranked unit suggestions.</div><div><label for="dispatchResource">Response unit</label><select id="dispatchResource" required><option value="">Choose a response unit</option></select></div><div class="dispatch-error" id="dispatchError" role="status" aria-live="polite"></div></form><div class="dispatch-actions"><button type="button" class="btn" data-close-dispatch>Cancel</button><button type="submit" form="dispatchForm" class="btn primary" id="confirmDispatch">Assign selected unit</button></div></section>';
    document.body.append(backdrop);
    const form = $('dispatchForm'), incidentSelect = $('dispatchIncident'), resourceSelect = $('dispatchResource');
    const confirmLabel = responder ? 'Assign unit and join' : 'Assign selected unit';
    $('confirmDispatch').textContent = confirmLabel;
    if (responder) {
      backdrop.querySelector('.dispatch-head small').textContent =
        'Choose a unit to join this response. For a report that already has a unit, use Join mission in the incident list.';
    }
    const close = () => backdrop.classList.remove('show');
    const setOptions = (select, placeholder, rows, labelFor) => {
      select.replaceChildren(new Option(placeholder, ''));
      rows.forEach((row) => select.add(new Option(labelFor(row), String(row.id))));
    };
    const open = (incidentId) => {
      const rows = incidentRows();
      const resources = db.resources.filter((item) => item.status === 'Available');
      incidentSelect.replaceChildren(new Option('Choose an unassigned incident', ''));
      for (const {incident, mission, unassigned, closed} of rows) {
        const label = closed ? 'Closed' : unassigned ? 'Unassigned' : (mission?.unit || incident.status);
        const option = new Option(`${incident.id} · ${incident.type} · ${incident.place} · ${label}`, incident.id);
        option.disabled = !unassigned;
        incidentSelect.add(option);
      }
      setOptions(resourceSelect, 'Choose a response unit', resources, (item) => `${item.name} · ${item.type} · ${item.base}`);
      $('dispatchError').textContent = '';
      const canAssign = rows.some((row) => row.unassigned);
      $('dispatchSuggestions').textContent = canAssign ? 'Select an unassigned incident to see unit suggestions.' : 'All reports are already assigned or closed.';
      $('confirmDispatch').disabled = !canAssign || !resources.length;
      if (!resources.length) $('dispatchError').textContent = 'There are no available response units right now.';
      backdrop.classList.add('show');
      if (incidentId) {
        incidentSelect.value = incidentId;
        incidentSelect.dispatchEvent(new Event('change'));
      }
      (incidentId ? resourceSelect : incidentSelect).focus();
    };
    button.onclick = () => open();
    button.dataset.manualAssignmentReady = 'true';
    $('missionsTable').onclick = async (event) => {
      const actionButton = event.target.closest('button[data-action]');
      if (!actionButton || actionButton.disabled) return;
      const {incidentId, missionId} = actionButton.closest('tr').dataset;
      const {action, next} = actionButton.dataset;
      if (action === 'assign') return open(incidentId);
      const mission = db.missions.find((m) => m.id === missionId && m.incident_id === incidentId);
      if (!mission) return;
      if (action === 'route') return drawRoute(incidentId, mission.resource_id);
      actionButton.disabled = true;
      const path = `/api/missions/${encodeURIComponent(missionId)}`;
      try {
        if (action === 'join' && responder) {
          await api(`${path}/join`, { method: 'POST' });
          toast(`You joined ${mission.unit} on ${incidentId}.`);
        } else if (action === 'advance' && next) {
          await api(`${path}/status`, { method: 'PATCH', body: JSON.stringify({status: next}) });
          toast(`${incidentId} · ${next === 'Completed' ? 'Resolved' : next}`);
        }
      } catch (error) {
        toast(`Could not update mission. ${error.message}`);
      } finally {
        await hydrate().catch(() => toast('Could not refresh missions. Reload to see the latest status.'));
        actionButton.disabled = false;
      }
    };
    backdrop.querySelectorAll('[data-close-dispatch]').forEach((el) => el.addEventListener('click', close));
    backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && backdrop.classList.contains('show')) close(); });
    incidentSelect.addEventListener('change', async () => {
      const incidentId = incidentSelect.value, container = $('dispatchSuggestions');
      resourceSelect.value = '';
      $('dispatchError').textContent = resourceSelect.options.length > 1 ? '' : 'There are no available response units right now.';
      if (!incidentId) { container.textContent = 'Choose an incident to see optional ranked unit suggestions. You must select and confirm a unit.'; return; }
      container.textContent = 'Calculating optional capability and distance rankings…';
      try {
        const result = await api(`/api/incidents/${encodeURIComponent(incidentId)}/recommendations`);
        if (incidentSelect.value !== incidentId) return;
        if (!result.recommendations.length) { container.textContent = 'No available unit can be recommended. You may still choose any available unit from the list.'; return; }
        container.innerHTML = '<strong>Optional unit suggestions · you make the assignment</strong>' + result.recommendations.map((item) => `<div class="dispatch-suggestion"><span><b>${esc(item.name)}</b><small>${esc(item.distance_km)} km · ${esc(item.reason)}</small></span><button type="button" class="btn" data-select-resource="${Number(item.resource_id)}">Choose</button></div>`).join('');
        container.querySelectorAll('[data-select-resource]').forEach((choose) => choose.addEventListener('click', () => {
          resourceSelect.value = choose.dataset.selectResource;
          $('dispatchError').textContent = `Suggestion selected. Press “${confirmLabel}” to confirm.`;
        }));
      } catch (error) {
        if (incidentSelect.value === incidentId) container.textContent = 'Suggestions unavailable. You can still choose any available unit.';
      }
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if ($('confirmDispatch').disabled || !form.reportValidity()) return;
      const incidentId = incidentSelect.value, resourceId = Number(resourceSelect.value);
      const resource = db.resources.find((item) => Number(item.id) === resourceId);
      const submit = $('confirmDispatch'); submit.disabled = true; submit.textContent = 'Assigning…'; $('dispatchError').textContent = '';
      try {
        const result = await api('/api/missions', { method: 'POST', body: JSON.stringify({ incident_id: incidentId, resource_id: resourceId }) });
        close();
        if ($('missionFilter').value === 'unassigned') $('missionFilter').value = responder ? 'mine' : 'active';
        toast(`${result.id} created · ${resource?.name || 'Response unit'} assigned${responder ? ' · You joined' : ''}`);
        await hydrate().catch(() => toast('Unit assigned. Reload to see the latest status.'));
      } catch (error) {
        if (error.status === 409) {
          close();
          toast('The incident or unit is no longer available. Choose again.');
          await hydrate().catch(() => toast('Reload to see the latest assignments.'));
        } else {
          $('dispatchError').textContent = `Could not assign this unit: ${error.message}`;
        }
      }
      finally { submit.disabled = false; submit.textContent = confirmLabel; }
    });
  }
  async function boot() {
    try {
      await api('/api/health');
      const config = await api('/api/config');
      if (!config.demo_mode) document.querySelector('.demo-accounts')?.classList.add('hidden');
      const clock = $('clock');
      if (clock) clock.innerHTML = '● &nbsp;BHOPAL, MP';
      const overviewEyebrow = document.querySelector('#view-overview .eyebrow');
      if (overviewEyebrow) overviewEyebrow.textContent = `${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Bhopal district`;
      const mapSubheading = document.querySelector('#view-overview .panel-title small');
      if (mapSubheading) mapSubheading.textContent = 'Live operational picture · Bhopal, Madhya Pradesh';
      if (token) {
        profile = await api('/api/auth/me');
        await enterApp();
      }
    } catch (error) {
      if (error.status === 401 && token) {
        token = null;
        profile = null;
        localStorage.removeItem('nayan-token');
        localStorage.removeItem('nayan-user');
        showAuthError('Your session expired. Please sign in again.');
      } else {
        showAuthError(`API unavailable. Start Nayan using the instructions in README.md. (${error.message})`);
      }
    }
  }
  boot();
})();
