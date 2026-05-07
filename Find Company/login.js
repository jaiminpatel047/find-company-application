// ─── Supabase ─────────────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://wqghxxfbijoevbqszdtj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_3bvNevL9bK4k3lEVBzXSDA_Ak4_T7TY';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── Redirect if already logged in ───────────────────────────────────────────
supabaseClient.auth.getSession().then(({ data: { session } }) => {
  if (session) window.location.href = 'dashboard.html';
});

// ─── Toggle password visibility ───────────────────────────────────────────────
function togglePw(inputId, btn) {
  const input = document.getElementById(inputId);
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  btn.querySelector('i').className = isHidden ? 'ti ti-eye-off' : 'ti ti-eye';
}

// ─── Show / hide error banner ─────────────────────────────────────────────────
function showError(msg) {
  const el = document.getElementById('authError');
  document.getElementById('authErrorMsg').textContent = msg;
  el.classList.add('show');
}

function hideError() {
  document.getElementById('authError').classList.remove('show');
}

// ─── Login handler ────────────────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  hideError();

  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const btn      = document.getElementById('loginBtn');

  if (!email || !password) {
    showError('Please enter your email and password.');
    return;
  }

  // Loading state
  btn.disabled = true;
  btn.innerHTML = '<i class="ti ti-loader-2 spin"></i> Signing in…';

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

  if (error) {
    showError(error.message);
    btn.disabled = false;
    btn.innerHTML = '<i class="ti ti-login"></i> Sign in';
    return;
  }

  window.location.href = 'dashboard.html';
}
