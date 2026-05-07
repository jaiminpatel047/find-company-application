// ─── Supabase ─────────────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://wqghxxfbijoevbqszdtj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_3bvNevL9bK4k3lEVBzXSDA_Ak4_T7TY';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── Sign out and start countdown ────────────────────────────────────────────
(async function init() {
  // Sign out from Supabase
  await supabaseClient.auth.signOut();

  // Countdown redirect
  let seconds = 5;
  const countEl = document.getElementById('countdown');

  const timer = setInterval(() => {
    seconds--;
    countEl.textContent = seconds;
    if (seconds <= 0) {
      clearInterval(timer);
      window.location.href = 'login.html';
    }
  }, 1000);
})();
