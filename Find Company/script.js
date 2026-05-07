const PALETTE=['#1a73e8','#ea4335','#fbbc04','#34a853','#ff6d00','#46bdc6','#9c27b0','#00796b'];
const SBADGE={Applied:'b-blue',Interview:'b-green',Offered:'b-yellow',Rejected:'b-red',Hired:'b-green'};
function clr(s){let h=0;for(let c of s)h=(h*31+c.charCodeAt(0))>>>0;return PALETTE[h%PALETTE.length]}
function ini(n){return n.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
function daysAgo(d){return Math.max(0,Math.floor((Date.now()-new Date(d))/86400000))}
function today(){return new Date().toISOString().split('T')[0]}

// ─── SweetAlert2 helper — always renders above our overlays ──────────────────
function swal(opts) {
  return Swal.fire({ confirmButtonColor: '#1a73e8', ...opts });
}

let cPage=1,aPage=1,tPage=1,lPage=1;const PER=9;
let cIndustry='',cCity='',cCity_area='',aStatus='',gSearch='',techCategory='';
let cView='list';

const SUPABASE_URL = "https://wqghxxfbijoevbqszdtj.supabase.co";
const SUPABASE_KEY = "sb_publishable_3bvNevL9bK4k3lEVBzXSDA_Ak4_T7TY";

const supabaseClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ─── Session guard — redirect to login if not authenticated ──────────────────
let currentUser = null;

async function initAuth() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) { window.location.href = 'login.html'; return; }
  currentUser = session.user;

  // Show initials in avatar
  const email = currentUser.email || '';
  const initials = email.slice(0, 2).toUpperCase();
  const avatar = document.getElementById('userAvatar');
  if (avatar) avatar.textContent = initials;

  loadData();
}

let companies = [];
let apps = [];
let techs = [];
let locations = [];  // Gujarat cities

// ─── Data loading ────────────────────────────────────────────────────────────
// loadData() is ONLY called once on startup.
// After that, all saves/deletes update local arrays directly (optimistic update)
// and re-render immediately — no extra round-trip to Supabase.

async function loadData() {
  const [{ data: companyData, error: companyError },
         { data: appData,     error: appError     },
         { data: techData,    error: techError    },
         { data: locData,     error: locError     }] =
    await Promise.all([
      supabaseClient.from('companies').select('*'),
      supabaseClient.from('applications').select('*'),
      supabaseClient.from('technologies').select('*'),
      supabaseClient.from('locations').select('*').order('city')
    ]);

  if (companyError) console.error(companyError); else companies = companyData || [];
  if (appError)     console.error(appError);     else apps      = appData     || [];
  if (techError)    console.error(techError);    else techs     = techData    || [];
  if (locError)     console.error(locError);     else locations = locData     || [];

  populateIndustryFilter();
  populateCityFilter();
  fillCityOpts('');  renderCompanies();
  renderApps();
  renderTechs();
  renderLocations();
  renderDash();
}

// ─── Save / delete ────────────────────────────────────────────────────────────

async function saveCompany() {
  const name     = document.getElementById('c-name').value.trim();
  const industry = document.getElementById('c-ind').value;
  const city     = document.getElementById('c-loc-city').value;
  const area     = document.getElementById('c-loc-area').value;
  const location = area ? `${area}, ${city}` : city;
  const website  = document.getElementById('c-web').value.trim();

  // ── Required field validation ──────────────────────────────────────────────
  if (!name || !industry || !city || !website) {
    const missing = [];
    if (!name)    missing.push('Company name');
    if (!industry) missing.push('Technology');
    if (!city)    missing.push('City');
    if (!website) missing.push('Website');
    swal({ icon: 'warning', title: 'Required fields missing', html: `Please fill in: <b>${missing.join(', ')}</b>` });
    return;
  }

  const eid = document.getElementById('ec-id').value;

  // ── Duplicate name check (skip when editing the same record) ──────────────
  const duplicate = companies.find(c =>
    c.name.trim().toLowerCase() === name.toLowerCase() && c.id !== eid
  );
  if (duplicate) {
    swal({ icon: 'info', title: 'Already saved', text: `"${name}" is already in your companies list.` });
    return;
  }

  const hrs = [...document.querySelectorAll('#hr-fields .hr-block')]
    .map(b => ({
      name:  b.querySelector('.h-n').value.trim(),
      email: b.querySelector('.h-e').value.trim(),
      phone: b.querySelector('.h-p').value.trim(),
      role:  b.querySelector('.h-r').value.trim()
    })).filter(h => h.name);

  const obj = {
    id:         eid || Date.now().toString(),
    created_at: today(),
    name,
    industry,
    location,
    website,
    notes: document.getElementById('c-notes').value,
    hrs
  };

  // Optimistic local update — UI responds instantly
  if (eid) {
    const idx = companies.findIndex(c => c.id === eid);
    if (idx !== -1) companies[idx] = obj;
  } else {
    companies.push(obj);
  }

  closeDlg('dlg-company');
  renderCompanies();
  renderDash();

  // Persist to Supabase in background
  const { error } = await supabaseClient.from('companies').upsert(obj);
  if (error) {
    console.error(error);
    swal({ icon: 'error', title: 'Save failed', text: 'Error saving company — please refresh.' });
  }
}

async function saveApp() {
  const cid = document.getElementById('a-company').value;
  const pos = document.getElementById('a-pos').value.trim();
  if (!cid || !pos) {
    swal({ icon: 'warning', title: 'Required fields missing', html: `Please fill in: <b>${!cid ? 'Company' : ''}${!cid && !pos ? ', ' : ''}${!pos ? 'Position' : ''}</b>` });
    return;
  }

  const eid = document.getElementById('ea-id').value;

  const obj = {
    id:         eid || Date.now().toString(),
    created_at: today(),
    cid,
    pos,
    date:   document.getElementById('a-date').value,
    status: document.getElementById('a-status').value,
    hr:     document.getElementById('a-hr').value,
    url:    document.getElementById('a-url').value,
    notes:  document.getElementById('a-notes').value
  };

  // Optimistic local update
  if (eid) {
    const idx = apps.findIndex(a => a.id === eid);
    if (idx !== -1) apps[idx] = obj;
  } else {
    apps.push(obj);
  }

  closeDlg('dlg-app');
  renderApps();
  renderDash();

  // Persist in background
  const { error } = await supabaseClient.from('applications').upsert(obj);
  if (error) {
    console.error(error);
    swal({ icon: 'error', title: 'Save failed', text: 'Error saving application — please refresh.' });
  }
}

async function delCompany(id) {
  if (!confirm('Delete company and applications?')) return;

  // Optimistic local update
  companies = companies.filter(c => c.id !== id);
  apps      = apps.filter(a => a.cid !== id);
  renderCompanies();
  renderApps();
  renderDash();

  // Persist in background
  await supabaseClient.from('applications').delete().eq('cid', id);
  await supabaseClient.from('companies').delete().eq('id', id);
}

async function saveTech() {
  const name     = document.getElementById('t-name').value.trim();
  const category = document.getElementById('t-cat').value;

  // ── Required field validation ──────────────────────────────────────────────
  if (!name || !category) {
    const missing = [];
    if (!name)     missing.push('Technology name');
    if (!category) missing.push('Category');
    swal({ icon: 'warning', title: 'Required fields missing', html: `Please fill in: <b>${missing.join(', ')}</b>` });
    return;
  }

  const eid = document.getElementById('et-id').value;

  // ── Duplicate name check (skip when editing the same record) ──────────────
  const duplicate = techs.find(t =>
    t.name.trim().toLowerCase() === name.toLowerCase() && t.id !== eid
  );
  if (duplicate) {
    swal({ icon: 'info', title: 'Already exists', text: `"${name}" is already in your technologies list.` });
    return;
  }

  const obj = {
    id:         eid || Date.now().toString(),
    created_at: today(),
    name,
    category,
    proficiency: document.getElementById('t-prof').value,
    years:       parseInt(document.getElementById('t-years').value) || 0,
    notes:       document.getElementById('t-notes').value
  };

  if (eid) {
    const idx = techs.findIndex(t => t.id === eid);
    if (idx !== -1) techs[idx] = obj;
  } else {
    techs.push(obj);
  }

  closeDlg('dlg-tech');
  renderTechs();
  populateIndustryFilter();

  const { error } = await supabaseClient.from('technologies').upsert(obj);
  if (error) {
    console.error(error);
    swal({ icon: 'error', title: 'Save failed', text: 'Error saving technology — please refresh.' });
  }
}

async function delTech(id) {
  if (!confirm('Delete this technology?')) return;
  techs = techs.filter(t => t.id !== id);
  renderTechs();
  populateIndustryFilter();
  await supabaseClient.from('technologies').delete().eq('id', id);
}

function editTech(id) {
  const t = techs.find(x => x.id === id); if (!t) return;
  document.getElementById('et-id').value = id;
  document.getElementById('dlg-t-title').textContent = 'Edit technology';
  document.getElementById('t-name').value = t.name;
  document.getElementById('t-cat').value = t.category || 'Language';
  document.getElementById('t-prof').value = t.proficiency || 'Beginner';
  document.getElementById('t-years').value = t.years || 0;
  document.getElementById('t-notes').value = t.notes || '';
  document.getElementById('dlg-tech').classList.add('open');
}


async function delApp(id) {
  if (!confirm('Delete application?')) return;

  // Optimistic local update
  apps = apps.filter(a => a.id !== id);
  renderApps();
  renderDash();

  await supabaseClient.from('applications').delete().eq('id', id);
}

async function doStatus() {
  const id = document.getElementById('us-id').value;
  const newStatus = document.getElementById('us-status').value;
  const n = document.getElementById('us-note').value;

  const a = apps.find(x => x.id === id);
  if (!a) return;

  a.status = newStatus;
  if (n) a.notes = (a.notes ? a.notes + '\n' : '') + n;

  closeDlg('dlg-status');
  renderApps();
  renderDash();

  // Persist in background
  const { error } = await supabaseClient
    .from('applications')
    .update({ status: newStatus, notes: a.notes })
    .eq('id', id);
  if (error) console.error(error);
}

// ─── Navigation ───────────────────────────────────────────────────────────────

function goPage(p) {
  ['companies', 'applications', 'technologies', 'locations', 'dashboard'].forEach(x => {
    document.getElementById('pg-' + x).classList.toggle('active', x === p);
    document.getElementById('nav-' + x).classList.toggle('active', x === p);
  });
  if (p === 'companies')    renderCompanies();
  if (p === 'applications') renderApps();
  if (p === 'technologies') renderTechs();
  if (p === 'locations')    renderLocations();
  if (p === 'dashboard')    renderDash();
}

// ─── Dialogs ──────────────────────────────────────────────────────────────────

function fillTechOpts(selected) {
  const sel = document.getElementById('c-ind');
  sel.innerHTML = '<option value="">Select technology...</option>';
  techs.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(t => {
    const o = document.createElement('option');
    o.value = t.name; o.textContent = t.name;
    if (t.name === selected) o.selected = true;
    sel.appendChild(o);
  });
}

function openDlg(id) {
  if (id === 'dlg-company') {
    document.getElementById('ec-id').value = '';
    document.getElementById('dlg-c-title').textContent = 'New company';
    ['c-name', 'c-web', 'c-notes'].forEach(i => document.getElementById(i).value = '');
    fillTechOpts('');
    fillCityOpts('');
    document.getElementById('hr-fields').innerHTML = '';
    addHR();
  }
  if (id === 'dlg-app') {
    document.getElementById('ea-id').value = '';
    document.getElementById('dlg-a-title').textContent = 'Log application';
    const sel = document.getElementById('a-company');
    sel.innerHTML = '<option value="">Select...</option>';
    companies.forEach(c => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.name; sel.appendChild(o);
    });
    document.getElementById('a-pos').value = '';
    document.getElementById('a-date').value = today();
    document.getElementById('a-status').value = 'Applied';
    document.getElementById('a-hr').innerHTML = '<option value="">None</option>';
    document.getElementById('a-url').value = '';
    document.getElementById('a-notes').value = '';
  }
  if (id === 'dlg-tech') {
    document.getElementById('et-id').value = '';
    document.getElementById('dlg-t-title').textContent = 'Add technology';
    ['t-name', 't-notes'].forEach(i => document.getElementById(i).value = '');
    document.getElementById('t-cat').value = 'Language';
    document.getElementById('t-prof').value = 'Intermediate';
    document.getElementById('t-years').value = '';
  }
  if (id === 'dlg-location') {
    document.getElementById('el-id').value = '';
    document.getElementById('dlg-loc-title').textContent = 'Add location';
    document.getElementById('l-city').value = '';
    document.getElementById('l-area').value = '';
  }
  document.getElementById(id).classList.add('open');
}

function closeDlg(id) { document.getElementById(id).classList.remove('open'); }
function bgClose(e, id) { if (e.target === document.getElementById(id)) closeDlg(id); }

function addHR(hr) {
  const d = document.createElement('div'); d.className = 'hr-block';
  d.innerHTML = `<div class="form-row"><div class="form-field" style="margin-bottom:8px"><label>Name</label><input type="text" class="h-n" value="${hr ? hr.name : ''}" placeholder="HR name"></div><div class="form-field" style="margin-bottom:8px"><label>Email</label><input type="text" class="h-e" value="${hr ? hr.email : ''}" placeholder="hr@company.com"></div></div><div class="form-row"><div class="form-field" style="margin-bottom:0"><label>Phone</label><input type="text" class="h-p" value="${hr ? hr.phone : ''}" placeholder="+91..."></div><div class="form-field" style="margin-bottom:0"><label>Role</label><input type="text" class="h-r" value="${hr ? hr.role : ''}" placeholder="HR Manager"></div></div><button class="rm" onclick="this.parentElement.remove()"><i class="ti ti-x"></i></button>`;
  document.getElementById('hr-fields').appendChild(d);
}

function fillHrOpts() {
  const cid = document.getElementById('a-company').value;
  const sel = document.getElementById('a-hr');
  sel.innerHTML = '<option value="">None</option>';
  const c = companies.find(x => x.id === cid);
  if (!c || !c.hrs) return;
  c.hrs.forEach(h => {
    const o = document.createElement('option');
    o.value = h.name; o.textContent = h.name + (h.role ? ' – ' + h.role : '');
    sel.appendChild(o);
  });
}

function applyFrom(cid) {
  openDlg('dlg-app');
  setTimeout(() => { document.getElementById('a-company').value = cid; fillHrOpts(); }, 20);
}

function editCompany(id) {
  const c = companies.find(x => x.id === id); if (!c) return;
  document.getElementById('ec-id').value = id;
  document.getElementById('dlg-c-title').textContent = 'Edit company';
  document.getElementById('c-name').value = c.name;
  fillTechOpts(c.industry || '');
  // location stored as "Area, City" — split back
  const parts = (c.location || '').split(',').map(s => s.trim());
  const savedCity = parts.length >= 2 ? parts[parts.length - 1] : parts[0] || '';
  const savedArea = parts.length >= 2 ? parts.slice(0, -1).join(', ') : '';
  fillCityOpts(savedCity);
  fillAreaOpts(savedCity, savedArea);
  document.getElementById('c-web').value = c.website || '';
  document.getElementById('c-notes').value = c.notes || '';
  document.getElementById('hr-fields').innerHTML = '';
  (c.hrs || []).forEach(h => addHR(h));
  document.getElementById('dlg-company').classList.add('open');
}

// ─── Populate city filter dropdown ───────────────────────────────────────────
function populateCityFilter() {
  const sel = document.getElementById('cityFilter');
  if (!sel) return;
  const current = sel.value;
  // unique cities sorted
  const cities = [...new Set(locations.map(l => l.city))].sort();
  sel.innerHTML = '<option value="">All Cities</option>';
  cities.forEach(city => {
    const o = document.createElement('option');
    o.value = city; o.textContent = city;
    if (city === current) o.selected = true;
    sel.appendChild(o);
  });
  // reset area filter when cities change
  populateAreaFilter();
}

// ─── Populate area filter — cascades from selected city ───────────────────────
function populateAreaFilter(selectedCity) {
  const sel = document.getElementById('areaFilter');
  if (!sel) return;
  const currentArea = sel.value;
  const city = selectedCity || document.getElementById('cityFilter')?.value || '';
  const areas = locations
    .filter(l => !city || l.city === city)
    .map(l => l.area).filter(Boolean);
  const unique = [...new Set(areas)].sort();
  sel.innerHTML = '<option value="">All Areas</option>';
  unique.forEach(area => {
    const o = document.createElement('option');
    o.value = area; o.textContent = area;
    if (area === currentArea) o.selected = true;
    sel.appendChild(o);
  });
}

// ─── Populate city select in company dialog ───────────────────────────────────
function fillCityOpts(selectedCity) {
  const sel = document.getElementById('c-loc-city');
  if (!sel) return;
  const cities = [...new Set(locations.map(l => l.city))].sort();
  sel.innerHTML = '<option value="">Select city...</option>';
  cities.forEach(city => {
    const o = document.createElement('option');
    o.value = city; o.textContent = city;
    if (city === selectedCity) o.selected = true;
    sel.appendChild(o);
  });
  fillAreaOpts(selectedCity, '');
}

// ─── Populate area select in company dialog — cascades from city ──────────────
function fillAreaOpts(city, selectedArea) {
  const sel = document.getElementById('c-loc-area');
  if (!sel) return;
  const areas = locations
    .filter(l => !city || l.city === city)
    .map(l => l.area).filter(Boolean);
  const unique = [...new Set(areas)].sort();
  sel.innerHTML = '<option value="">Select area...</option>';
  unique.forEach(area => {
    const o = document.createElement('option');
    o.value = area; o.textContent = area;
    if (area === selectedArea) o.selected = true;
    sel.appendChild(o);
  });
}

// ─── Populate industry filter dropdown from techs array ───────────────────────
function populateIndustryFilter() {
  const sel = document.getElementById('industryFilter');
  if (!sel) return;
  const current = sel.value; // preserve current selection
  sel.innerHTML = '<option value="">All Technologies</option>';
  techs.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(t => {
    const o = document.createElement('option');
    o.value = t.name;
    o.textContent = t.name;
    if (t.name === current) o.selected = true;
    sel.appendChild(o);
  });
}

// ─── Filters — only re-render, no network call ────────────────────────────────

function filterIndustry(v) {
  cIndustry = v; cPage = 1;
  renderCompanies();
}

function filterCity(v) {
  cCity = v; cCity_area = ''; cPage = 1;
  // cascade: repopulate area filter for selected city
  populateAreaFilter(v);
  const areaEl = document.getElementById('areaFilter');
  if (areaEl) areaEl.value = '';
  renderCompanies();
}

function filterArea(v) {
  cCity_area = v; cPage = 1;
  renderCompanies();
}

function filterStatus(v) {
  aStatus = v; aPage = 1;
  document.querySelectorAll('#statusStrip .chip').forEach(el => {
    el.classList.toggle('active', (v === '' && el.id === 'sf-all') || (v !== '' && el.id === 'sf-' + v));
  });
  renderApps(); // local filter only — no Supabase call
}

function toggleView(pg) {
  cView = cView === 'grid' ? 'list' : 'grid';
  document.getElementById('viewIconC').className = cView === 'list' ? 'ti ti-layout-grid' : 'ti ti-layout-list';
  renderCompanies();
}

// ─── Search — filter local data, no network call ──────────────────────────────

function onGlobalSearch() {
  gSearch = document.getElementById('globalSearch').value;
  const p = document.querySelector('.page-wrap.active').id.replace('pg-', '');
  if (p === 'companies')    renderCompanies();
  if (p === 'applications') renderApps();
  if (p === 'technologies') renderTechs();
}

// ─── Render ───────────────────────────────────────────────────────────────────

function renderCompanies() {
  const q = gSearch.toLowerCase();
  let data = companies.filter(c => {
    const loc = (c.location || '').toLowerCase();
    const m = c.name.toLowerCase().includes(q) || loc.includes(q);
    const cityMatch  = !cCity      || loc.includes(cCity.toLowerCase());
    const areaMatch  = !cCity_area || loc.includes(cCity_area.toLowerCase());
    return m && (!cIndustry || c.industry === cIndustry) && cityMatch && areaMatch;
  });
  const total = data.length, pages = Math.max(1, Math.ceil(total / PER));
  if (cPage > pages) cPage = 1;
  const slice = data.slice((cPage - 1) * PER, cPage * PER);
  const wrap = document.getElementById('c-cards');

  if (!slice.length) {
    wrap.className = ''; wrap.style.display = 'block';
    wrap.innerHTML = `<div class="empty"><i class="ti ti-building" aria-hidden="true"></i><p>No companies yet</p><small>Click "New company" to add one</small></div>`;
    document.getElementById('c-pager').innerHTML = ''; return;
  }

  if (cView === 'grid') {
    wrap.className = 'cards-grid'; wrap.style.display = '';
    wrap.innerHTML = slice.map(c => {
      const bg = clr(c.name); const appCnt = apps.filter(a => a.cid === c.id).length;
      return `<div class="doc-card">
        <div class="doc-card-preview" style="background:${bg}18">${
          c.website && c.website.includes('.') ?
            `<img src="https://www.google.com/s2/favicons?sz=48&domain=${c.website.replace(/https?:\/\//, '')}" onerror="this.style.display='none';this.nextSibling.style.display='flex'" style="width:48px;height:48px;border-radius:8px"><span style="display:none;width:48px;height:48px;border-radius:8px;background:${bg};color:#fff;align-items:center;justify-content:center;font-size:20px;font-weight:500">${ini(c.name)}</span>` :
            `<span style="width:48px;height:48px;border-radius:8px;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:500">${ini(c.name)}</span>`
        }</div>
        <div class="doc-card-info">
          <div class="doc-card-name">${c.name}</div>
          <div class="doc-card-sub"><i class="ti ti-map-pin" aria-hidden="true" style="font-size:12px"></i>${c.location || c.industry || '—'}</div>
        </div>
        <div class="doc-card-actions">
          <span style="font-size:12px;color:var(--g-gray-600)">${appCnt} applied · ${(c.hrs || []).length} HR</span>
          <div style="display:flex;gap:2px">
            <button class="act-btn" title="Apply" onclick="applyFrom('${c.id}')"><i class="ti ti-send" aria-hidden="true"></i></button>
            <button class="act-btn" title="Edit" onclick="editCompany('${c.id}')"><i class="ti ti-edit" aria-hidden="true"></i></button>
            <button class="act-btn" title="Delete" style="color:var(--g-red)" onclick="delCompany('${c.id}')"><i class="ti ti-trash" aria-hidden="true"></i></button>
          </div>
        </div>
      </div>`;
    }).join('');
  } else {
    wrap.className = ''; wrap.style.display = 'block';
    wrap.innerHTML = `<table class="list-table" style="table-layout:fixed"><thead><tr><th>Company</th><th>Industry</th><th>Location</th><th style="width:100px">HR contacts</th><th style="width:90px">Applied</th><th style="width:90px;text-align:right">Actions</th></tr></thead><tbody>${
      slice.map(c => {
        const bg = clr(c.name); const appCnt = apps.filter(a => a.cid === c.id).length;
        return `<tr><td><div style="display:flex;align-items:center;gap:10px"><span style="width:28px;height:28px;border-radius:6px;background:${bg};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:500;flex-shrink:0">${ini(c.name)}</span>${c.name}</div></td>
        <td><span class="badge b-gray">${c.industry || '—'}</span></td>
        <td style="color:var(--g-gray-600)">${c.location || '—'}</td>
        <td>${(c.hrs || []).length}</td>
        <td>${appCnt}</td>
        <td style="text-align:right"><div style="display:flex;gap:2px;justify-content:flex-end">
          <button class="act-btn" onclick="applyFrom('${c.id}')"><i class="ti ti-send" aria-hidden="true"></i></button>
          <button class="act-btn" onclick="editCompany('${c.id}')"><i class="ti ti-edit" aria-hidden="true"></i></button>
          <button class="act-btn" style="color:var(--g-red)" onclick="delCompany('${c.id}')"><i class="ti ti-trash" aria-hidden="true"></i></button>
        </div></td></tr>`;
      }).join('')
    }</tbody></table>`;
  }
  renderPager('c-pager', cPage, pages, total, p => { cPage = p; renderCompanies(); });
}

function editApp(id) {
  const a = apps.find(x => x.id === id); if (!a) return;
  document.getElementById('ea-id').value = id;
  document.getElementById('dlg-a-title').textContent = 'Edit application';
  const sel = document.getElementById('a-company');
  sel.innerHTML = '<option value="">Select...</option>';
  companies.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = c.name; sel.appendChild(o); });
  sel.value = a.cid; fillHrOpts();
  document.getElementById('a-pos').value = a.pos;
  document.getElementById('a-date').value = a.date;
  document.getElementById('a-status').value = a.status;
  document.getElementById('a-hr').value = a.hr || '';
  document.getElementById('a-url').value = a.url || '';
  document.getElementById('a-notes').value = a.notes || '';
  document.getElementById('dlg-app').classList.add('open');
}

function openStatus(id) {
  document.getElementById('us-id').value = id;
  const a = apps.find(x => x.id === id);
  document.getElementById('us-status').value = a.status;
  document.getElementById('us-note').value = '';
  document.getElementById('dlg-status').classList.add('open');
}

function renderApps() {
  const q = gSearch.toLowerCase();
  const sort = document.getElementById('sortSel').value;
  let data = apps.filter(a => {
    const c = companies.find(x => x.id === a.cid);
    const cn = c ? c.name.toLowerCase() : '';
    return (cn.includes(q) || a.pos.toLowerCase().includes(q)) && (!aStatus || a.status === aStatus);
  });
  if (sort === 'recent')  data.sort((a, b) => new Date(b.date) - new Date(a.date));
  else if (sort === 'oldest') data.sort((a, b) => new Date(a.date) - new Date(b.date));
  else data.sort((a, b) => daysAgo(b.date) - daysAgo(a.date));
  const total = data.length, pages = Math.max(1, Math.ceil(total / PER));
  if (aPage > pages) aPage = 1;
  const slice = data.slice((aPage - 1) * PER, aPage * PER);
  const tb = document.getElementById('appTbody');
  if (!slice.length) {
    tb.innerHTML = `<tr><td colspan="6"><div class="empty"><i class="ti ti-send" aria-hidden="true"></i><p>No applications found</p><small>Use "Log application" to track one</small></div></td></tr>`;
    document.getElementById('a-pager').innerHTML = ''; return;
  }
  tb.innerHTML = slice.map(a => {
    const c = companies.find(x => x.id === a.cid); const cn = c ? c.name : 'Unknown';
    const bg = clr(cn); const days = daysAgo(a.date);
    const dc = days > 30 ? 'var(--g-red)' : days > 14 ? 'var(--g-yellow)' : 'var(--g-gray-600)';
    return `<tr>
      <td><div style="display:flex;align-items:center;gap:10px">
        <span style="width:28px;height:28px;border-radius:6px;background:${bg};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:500;flex-shrink:0">${ini(cn)}</span>
        <div><div style="font-weight:500">${cn}</div><div style="font-size:12px;color:var(--g-gray-600)">${a.pos}</div></div>
      </div></td>
      <td style="color:var(--g-gray-600)">${a.date}</td>
      <td style="font-weight:500;color:${dc}">${days}d</td>
      <td><span class="badge ${SBADGE[a.status] || 'b-gray'}">${a.status}</span></td>
      <td style="color:var(--g-gray-600)">${a.hr || '—'}</td>
      <td style="text-align:right"><div style="display:flex;gap:2px;justify-content:flex-end">
        <button class="act-btn" title="Update status" onclick="openStatus('${a.id}')"><i class="ti ti-refresh" aria-hidden="true"></i></button>
        <button class="act-btn" title="Edit" onclick="editApp('${a.id}')"><i class="ti ti-edit" aria-hidden="true"></i></button>
        <button class="act-btn" title="Delete" style="color:var(--g-red)" onclick="delApp('${a.id}')"><i class="ti ti-trash" aria-hidden="true"></i></button>
      </div></td>
    </tr>`;
  }).join('');
  renderPager('a-pager', aPage, pages, total, p => { aPage = p; renderApps(); });
}

function filterTechCategory(v) {
  techCategory = v; tPage = 1;
  renderTechs();
}

const PROF_COLOR = { Beginner: 'b-gray', Intermediate: 'b-blue', Advanced: 'b-yellow', Expert: 'b-green' };
const TECH_ICONS = { Language: 'ti-code', Framework: 'ti-layout-2', Database: 'ti-database', Tool: 'ti-tool', Cloud: 'ti-cloud', Other: 'ti-tag' };

function renderTechs() {
  const q = gSearch.toLowerCase();
  let data = techs.filter(t =>
    t.name.toLowerCase().includes(q) &&
    (!techCategory || t.category === techCategory)
  ).sort((a, b) => a.name.localeCompare(b.name));

  const total = data.length, pages = Math.max(1, Math.ceil(total / PER));
  if (tPage > pages) tPage = 1;
  const slice = data.slice((tPage - 1) * PER, tPage * PER);
  const wrap = document.getElementById('tech-list');

  if (!slice.length) {
    wrap.innerHTML = `<div class="empty"><i class="ti ti-code" aria-hidden="true"></i><p>No technologies yet</p><small>Click "Add technology" to track your skills</small></div>`;
    document.getElementById('tech-pager').innerHTML = ''; return;
  }

  wrap.innerHTML = `<table class="list-table" style="table-layout:fixed"><thead><tr>
    <th>Technology</th>
    <th style="width:120px">Category</th>
    <th style="width:130px">Proficiency</th>
    <th style="width:80px">Years</th>
    <th>Notes</th>
    <th style="width:90px;text-align:right">Actions</th>
  </tr></thead><tbody>${
    slice.map(t => {
      const bg = clr(t.name);
      return `<tr>
        <td><div style="display:flex;align-items:center;gap:10px">
          <span style="width:32px;height:32px;border-radius:8px;background:${bg};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">
            <i class="ti ${TECH_ICONS[t.category] || 'ti-tag'}"></i>
          </span>
          <span style="font-weight:500">${t.name}</span>
        </div></td>
        <td><span class="badge b-gray">${t.category || '—'}</span></td>
        <td><span class="badge ${PROF_COLOR[t.proficiency] || 'b-gray'}">${t.proficiency || '—'}</span></td>
        <td style="color:var(--g-gray-600)">${t.years ? t.years + ' yr' : '—'}</td>
        <td style="color:var(--g-gray-600);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px">${t.notes || '—'}</td>
        <td style="text-align:right"><div style="display:flex;gap:2px;justify-content:flex-end">
          <button class="act-btn" title="Edit" onclick="editTech('${t.id}')"><i class="ti ti-edit" aria-hidden="true"></i></button>
          <button class="act-btn" title="Delete" style="color:var(--g-red)" onclick="delTech('${t.id}')"><i class="ti ti-trash" aria-hidden="true"></i></button>
        </div></td>
      </tr>`;
    }).join('')
  }</tbody></table>`;

  renderPager('tech-pager', tPage, pages, total, p => { tPage = p; renderTechs(); });
}


function renderDash() {
  const total = apps.length;
  const by = {Applied: 0, Interview: 0, Offered: 0, Rejected: 0, Hired: 0};
  apps.forEach(a => by[a.status] = (by[a.status] || 0) + 1);
  const avg = total ? Math.round(apps.reduce((s, a) => s + daysAgo(a.date), 0) / total) : 0;
  document.getElementById('statsRow').innerHTML = `
    <div class="stat-card"><div class="stat-label">Total applied</div><div class="stat-val">${total}</div><div class="stat-hint">${companies.length} companies tracked</div></div>
    <div class="stat-card"><div class="stat-label">In interview</div><div class="stat-val" style="color:var(--g-green)">${by.Interview}</div><div class="stat-hint">Active rounds</div></div>
    <div class="stat-card"><div class="stat-label">Offers & hires</div><div class="stat-val" style="color:var(--g-yellow)">${by.Offered + by.Hired}</div><div class="stat-hint">${by.Hired} hired</div></div>
    <div class="stat-card"><div class="stat-label">Avg days pending</div><div class="stat-val">${avg}</div><div class="stat-hint">Per application</div></div>`;

  const rec = apps.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
  document.getElementById('recentTbody').innerHTML = rec.length ? rec.map(a => {
    const c = companies.find(x => x.id === a.cid);
    return `<tr><td style="font-weight:500">${c ? c.name : '?'}</td><td style="color:var(--g-gray-600);font-size:12px">${a.pos}</td><td><span class="badge ${SBADGE[a.status]}">${a.status}</span></td></tr>`;
  }).join('') : `<tr><td colspan="3" style="text-align:center;padding:20px;color:var(--g-gray-400);font-size:13px">No applications yet</td></tr>`;

  const aw = apps.filter(a => a.status === 'Applied' || a.status === 'Interview').sort((a, b) => daysAgo(b.date) - daysAgo(a.date)).slice(0, 6);
  document.getElementById('awaitTbody').innerHTML = aw.length ? aw.map(a => {
    const c = companies.find(x => x.id === a.cid); const d = daysAgo(a.date);
    const dc = d > 30 ? 'var(--g-red)' : d > 14 ? 'var(--g-yellow)' : 'var(--g-gray-600)';
    return `<tr><td style="font-weight:500">${c ? c.name : '?'}</td><td><span class="badge ${SBADGE[a.status]}">${a.status}</span></td><td style="font-weight:500;color:${dc}">${d}d</td></tr>`;
  }).join('') : `<tr><td colspan="3" style="text-align:center;padding:20px;color:var(--g-gray-400);font-size:13px">No pending applications</td></tr>`;
}

function renderPager(id, cur, total, count, cb) {
  const el = document.getElementById(id);
  if (total <= 1) { el.innerHTML = `<span style="font-size:13px;color:var(--g-gray-600)">${count} record${count !== 1 ? 's' : ''}</span>`; return; }
  let btns = `<span>${count} records</span>`;
  for (let i = 1; i <= total; i++) btns += `<button class="pg${i === cur ? ' cur' : ''}" onclick="(${cb.toString()})(${i})">${i}</button>`;
  el.innerHTML = btns;
}

// ─── Locations CRUD ───────────────────────────────────────────────────────────

async function saveLocation() {
  const city = document.getElementById('l-city').value.trim();
  const area = document.getElementById('l-area').value.trim();

  if (!city || !area) {
    swal({ icon: 'warning', title: 'Required fields missing', html: `Please fill in: <b>${!city ? 'City' : ''}${!city && !area ? ', ' : ''}${!area ? 'Area' : ''}</b>` });
    return;
  }

  const eid = document.getElementById('el-id').value;

  const duplicate = locations.find(l =>
    l.city.trim().toLowerCase() === city.toLowerCase() &&
    l.area.trim().toLowerCase() === area.toLowerCase() &&
    l.id !== eid
  );
  if (duplicate) {
    swal({ icon: 'info', title: 'Already exists', text: `"${area}, ${city}" is already in your locations list.` });
    return;
  }

  const obj = {
    id:         eid || Date.now().toString(),
    created_at: today(),
    country:    'India',
    state:      'Gujarat',
    city,
    area
  };

  if (eid) {
    const idx = locations.findIndex(l => l.id === eid);
    if (idx !== -1) locations[idx] = obj;
  } else {
    locations.push(obj);
  }

  closeDlg('dlg-location');
  renderLocations();
  populateCityFilter();
  fillCityOpts('');

  const { error } = await supabaseClient.from('locations').upsert(obj);
  if (error) {
    console.error(error);
    swal({ icon: 'error', title: 'Save failed', text: 'Error saving location — please refresh.' });
  }
}

async function delLocation(id) {
  if (!confirm('Delete this city?')) return;
  locations = locations.filter(l => l.id !== id);
  renderLocations();
  populateCityFilter();
  fillCityOpts('');
  await supabaseClient.from('locations').delete().eq('id', id);
}

function editLocation(id) {
  const l = locations.find(x => x.id === id); if (!l) return;
  document.getElementById('el-id').value = id;
  document.getElementById('dlg-loc-title').textContent = 'Edit location';
  document.getElementById('l-city').value = l.city;
  document.getElementById('l-area').value = l.area || '';
  document.getElementById('dlg-location').classList.add('open');
}

function renderLocations() {
  const wrap = document.getElementById('loc-list');
  if (!wrap) return;

  const q = gSearch.toLowerCase();
  let data = locations.filter(l =>
    l.city.toLowerCase().includes(q) || (l.area || '').toLowerCase().includes(q)
  ).sort((a, b) => a.city.localeCompare(b.city) || (a.area || '').localeCompare(b.area || ''));

  const total = data.length, pages = Math.max(1, Math.ceil(total / PER));
  if (lPage > pages) lPage = 1;
  const slice = data.slice((lPage - 1) * PER, lPage * PER);

  if (!slice.length) {
    wrap.innerHTML = `<div class="empty"><i class="ti ti-map-pin" aria-hidden="true"></i><p>No locations yet</p><small>Click "Add location" to add Gujarat cities and areas</small></div>`;
    document.getElementById('loc-pager').innerHTML = ''; return;
  }

  wrap.innerHTML = `<table class="list-table" style="table-layout:fixed">
    <thead><tr>
      <th>City</th>
      <th>Area</th>
      <th style="width:120px">State</th>
      <th style="width:120px">Country</th>
      <th style="width:90px;text-align:right">Actions</th>
    </tr></thead>
    <tbody>${slice.map(l => `<tr>
      <td><div style="display:flex;align-items:center;gap:10px">
        <span style="width:32px;height:32px;border-radius:8px;background:#1a73e8;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">
          <i class="ti ti-map-pin"></i>
        </span>
        <span style="font-weight:500">${l.city}</span>
      </div></td>
      <td style="font-weight:500">${l.area || '—'}</td>
      <td style="color:var(--g-gray-600)">${l.state}</td>
      <td style="color:var(--g-gray-600)">${l.country}</td>
      <td style="text-align:right"><div style="display:flex;gap:2px;justify-content:flex-end">
        <button class="act-btn" title="Edit" onclick="editLocation('${l.id}')"><i class="ti ti-edit"></i></button>
        <button class="act-btn" title="Delete" style="color:var(--g-red)" onclick="delLocation('${l.id}')"><i class="ti ti-trash"></i></button>
      </div></td>
    </tr>`).join('')}</tbody>
  </table>`;

  renderPager('loc-pager', lPage, pages, total, p => { lPage = p; renderLocations(); });
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
initAuth();
