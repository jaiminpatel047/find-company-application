// ─── Supabase (read-only, public) ─────────────────────────────────────────────
const SUPABASE_URL = 'https://wqghxxfbijoevbqszdtj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_3bvNevL9bK4k3lEVBzXSDA_Ak4_T7TY';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── State ────────────────────────────────────────────────────────────────────
const PALETTE = ['#1a73e8','#ea4335','#fbbc04','#34a853','#ff6d00','#46bdc6','#9c27b0','#00796b'];
const PER = 9;

let companies  = [];
let cPage      = 1;
let cIndustry  = '';
let cCity      = '';
let gSearch    = '';
let cView      = 'grid';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function clr(s) {
  let h = 0;
  for (let c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function ini(n) {
  return n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

// ─── Load ─────────────────────────────────────────────────────────────────────
async function loadCompanies() {
  const [{ data: cData, error: cErr },
         { data: tData, error: tErr },
         { data: lData, error: lErr }] = await Promise.all([
    supabaseClient.from('companies').select('*'),
    supabaseClient.from('technologies').select('name').order('name'),
    supabaseClient.from('locations').select('city').order('city')
  ]);

  if (cErr) { console.error(cErr); } else { companies = cData || []; }

  // Populate technology filter
  const indSel = document.getElementById('industryFilter');
  if (!tErr && tData) {
    indSel.innerHTML = '<option value="">All Technologies</option>';
    tData.forEach(t => {
      const o = document.createElement('option');
      o.value = t.name; o.textContent = t.name;
      indSel.appendChild(o);
    });
  }

  // Populate city filter
  const citySel = document.getElementById('cityFilter');
  if (!lErr && lData) {
    citySel.innerHTML = '<option value="">All Cities</option>';
    lData.forEach(l => {
      const o = document.createElement('option');
      o.value = l.city; o.textContent = l.city;
      citySel.appendChild(o);
    });
  }

  render();
}

// ─── Search & filter ──────────────────────────────────────────────────────────
function onSearch() {
  gSearch = document.getElementById('publicSearch').value;
  cPage = 1;
  render();
}

function filterIndustry(v) {
  cIndustry = v;
  cPage = 1;
  render();
}

function filterCity(v) {
  cCity = v;
  cPage = 1;
  render();
}

function toggleView() {
  cView = cView === 'grid' ? 'list' : 'grid';
  document.getElementById('viewIconC').className =
    cView === 'list' ? 'ti ti-layout-grid' : 'ti ti-layout-list';
  render();
}

// ─── Render ───────────────────────────────────────────────────────────────────
function render() {
  const q = gSearch.toLowerCase();
  const data = companies.filter(c => {
    const match = c.name.toLowerCase().includes(q) ||
                  (c.location || '').toLowerCase().includes(q);
    return match && (!cIndustry || c.industry === cIndustry) && (!cCity || c.location === cCity);
  });

  const total = data.length;
  const pages = Math.max(1, Math.ceil(total / PER));
  if (cPage > pages) cPage = 1;
  const slice = data.slice((cPage - 1) * PER, cPage * PER);
  const wrap  = document.getElementById('c-cards');

  if (!slice.length) {
    wrap.className = '';
    wrap.style.display = 'block';
    wrap.innerHTML = `<div class="empty">
      <i class="ti ti-building" aria-hidden="true"></i>
      <p>No companies found</p>
      <small>Try a different search or filter</small>
    </div>`;
    document.getElementById('c-pager').innerHTML = '';
    return;
  }

  if (cView === 'grid') {
    wrap.className = 'cards-grid';
    wrap.style.display = '';
    wrap.innerHTML = slice.map(c => {
      const bg = clr(c.name);
      const logo = c.website && c.website.includes('.')
        ? `<img src="https://www.google.com/s2/favicons?sz=48&domain=${c.website.replace(/https?:\/\//, '')}"
               onerror="this.style.display='none';this.nextSibling.style.display='flex'"
               style="width:48px;height:48px;border-radius:8px">
           <span style="display:none;width:48px;height:48px;border-radius:8px;background:${bg};color:#fff;align-items:center;justify-content:center;font-size:20px;font-weight:500">${ini(c.name)}</span>`
        : `<span style="width:48px;height:48px;border-radius:8px;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:500">${ini(c.name)}</span>`;

      return `<div class="doc-card">
        <div class="doc-card-preview" style="background:${bg}18">${logo}</div>
        <div class="doc-card-info">
          <div class="doc-card-name">${c.name}</div>
          <div class="doc-card-sub">
            <i class="ti ti-map-pin" aria-hidden="true" style="font-size:12px"></i>
            ${c.location || c.industry || '—'}
          </div>
        </div>
        <div class="doc-card-actions">
          <span style="font-size:12px;color:var(--g-gray-600)">
            <span class="badge b-gray">${c.industry || '—'}</span>
          </span>
          ${c.website ? `<a href="${c.website}" target="_blank" rel="noopener" class="act-btn" title="Visit website">
            <i class="ti ti-external-link" aria-hidden="true"></i>
          </a>` : ''}
        </div>
      </div>`;
    }).join('');

  } else {
    wrap.className = '';
    wrap.style.display = 'block';
    wrap.innerHTML = `<table class="list-table" style="table-layout:fixed">
      <thead><tr>
        <th>Company</th>
        <th>Industry</th>
        <th>Location</th>
        <th style="width:100px">HR contacts</th>
        <th style="width:80px;text-align:right">Website</th>
      </tr></thead>
      <tbody>${slice.map(c => {
        const bg = clr(c.name);
        return `<tr>
          <td><div style="display:flex;align-items:center;gap:10px">
            <span style="width:28px;height:28px;border-radius:6px;background:${bg};color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:500;flex-shrink:0">${ini(c.name)}</span>
            ${c.name}
          </div></td>
          <td><span class="badge b-gray">${c.industry || '—'}</span></td>
          <td style="color:var(--g-gray-600)">${c.location || '—'}</td>
          <td>${(c.hrs || []).length}</td>
          <td style="text-align:right">
            ${c.website
              ? `<a href="${c.website}" target="_blank" rel="noopener" class="act-btn" title="Visit website"><i class="ti ti-external-link"></i></a>`
              : '—'}
          </td>
        </tr>`;
      }).join('')}</tbody>
    </table>`;
  }

  renderPager(cPage, pages, total);
}

// ─── Pager ────────────────────────────────────────────────────────────────────
function renderPager(cur, total, count) {
  const el = document.getElementById('c-pager');
  if (total <= 1) {
    el.innerHTML = `<span style="font-size:13px;color:var(--g-gray-600)">${count} record${count !== 1 ? 's' : ''}</span>`;
    return;
  }
  let btns = `<span>${count} records</span>`;
  for (let i = 1; i <= total; i++) {
    btns += `<button class="pg${i === cur ? ' cur' : ''}" onclick="goPage(${i})">${i}</button>`;
  }
  el.innerHTML = btns;
}

function goPage(p) {
  cPage = p;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
loadCompanies();
