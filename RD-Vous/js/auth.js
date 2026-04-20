/**
 * RD-Vous — Auth Manager
 * Compatible GitHub Pages (getBasePath détecte RD-Vous dans l'URL)
 */
import { signIn, signOut, getSession, getUserProfile } from './supabase.js';

const SESSION_KEY = 'rdvous_profile';

// ── Base path (GitHub Pages compatible) ──────────────────────────
function getBasePath() {
  const path   = window.location.pathname;
  const marker = '/RD-Vous/';
  const idx    = path.indexOf(marker);
  return idx !== -1 ? path.slice(0, idx + marker.length) : '/';
}

// ── Profil sessionStorage ─────────────────────────────────────────
export function saveProfile(p) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(p)); } catch {}
}
export function getProfile() {
  try { const r = sessionStorage.getItem(SESSION_KEY); return r ? JSON.parse(r) : null; }
  catch { return null; }
}
function clearProfile() { sessionStorage.removeItem(SESSION_KEY); }

// ── Redirect path ─────────────────────────────────────────────────
export function getRedirectPath(profile) {
  const base = getBasePath();
  if (profile.role === 'admin')     return base + 'admin/dashboard.html';
  if (profile.role === 'formateur') return base + 'admin/dashboard.html';
  const c = (profile.cohorte || 'ac').toLowerCase();
  return base + 'stagiaire/' + c + '/dashboard.html';
}

// ── Connexion ─────────────────────────────────────────────────────
export async function handleLogin(email, password, uiRefs = {}) {
  const { submitBtn, errorEl, emailErrorEl, passwordErrorEl } = uiRefs;
  hideErrors({ errorEl, emailErrorEl, passwordErrorEl });
  setLoading(submitBtn, true);
  try {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showError(emailErrorEl, 'Adresse email invalide.'); return;
    }
    if (!password || password.length < 6) {
      showError(passwordErrorEl, 'Mot de passe trop court (6 car. min.).'); return;
    }
    const { data: authData, error: authErr } = await signIn(email, password);
    if (authErr) { showError(errorEl, translateError(authErr.message)); return; }
    const authId = authData.user?.id;
    if (!authId) { showError(errorEl, "Erreur d'identification."); return; }
    const { data: profile, error: pErr } = await getUserProfile(authId);
    if (pErr || !profile) { showError(errorEl, 'Profil introuvable. Contactez votre formateur.'); return; }
    if (!profile.is_active) {
      showError(errorEl, 'Compte désactivé. Contactez un administrateur.');
      await signOut(); return;
    }
    saveProfile(profile);
    window.location.href = getRedirectPath(profile);
  } catch(err) {
    console.error('[Auth]', err);
    showError(errorEl, 'Erreur inattendue. Veuillez réessayer.');
  } finally { setLoading(submitBtn, false); }
}

// ── Déconnexion ───────────────────────────────────────────────────
export async function handleLogout() {
  try { await signOut(); } catch {}
  clearProfile();
  window.location.href = getBasePath() + 'index.html';
}

// ── Garde de route ─────────────────────────────────────────────────
export async function requireAuth({ roles = [], cohortes = [] } = {}) {
  const session = await getSession();
  if (!session) { window.location.href = getBasePath() + 'index.html'; return null; }
  let profile = getProfile();
  if (!profile) {
    const { data, error } = await getUserProfile(session.user.id);
    if (error || !data) { window.location.href = getBasePath() + 'index.html'; return null; }
    profile = data; saveProfile(profile);
  }
  if (roles.length && !roles.includes(profile.role)) {
    window.location.href = getRedirectPath(profile); return null;
  }
  if (cohortes.length && profile.role === 'stagiaire' && !cohortes.includes(profile.cohorte)) {
    window.location.href = getRedirectPath(profile); return null;
  }
  return profile;
}

// ── Init page login ───────────────────────────────────────────────
export function initLoginPage() {
  getSession().then(s => { if (s) { const p=getProfile(); if(p) window.location.href=getRedirectPath(p); } });
  const form   = document.getElementById('loginForm');
  const submit = document.getElementById('submitBtn');
  const email  = document.getElementById('email');
  const pass   = document.getElementById('password');
  const toggle = document.getElementById('passwordToggle');
  const eye    = document.getElementById('eyeIcon');
  const errEl  = document.getElementById('error');
  const emailE = document.getElementById('email-error');
  const passE  = document.getElementById('password-error');

  toggle?.addEventListener('click', () => {
    const v = pass.type === 'text';
    pass.type = v ? 'password' : 'text';
    toggle.setAttribute('aria-pressed', String(!v));
    if (eye) { eye.setAttribute('data-lucide', v ? 'eye' : 'eye-off');
      if (typeof lucide !== 'undefined') lucide.createIcons({ root: toggle }); }
  });
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    await handleLogin(email.value, pass.value, { submitBtn:submit, errorEl:errEl, emailErrorEl:emailE, passwordErrorEl:passE });
  });
}

// ── Helpers ────────────────────────────────────────────────────────
function showError(el, msg) {
  if (!el) return; el.textContent = msg; el.style.display = 'flex';
  setTimeout(() => { if(el) el.style.display='none'; }, 6000);
}
function hideErrors(els) { Object.values(els).forEach(el => { if(el){el.textContent='';el.style.display='none';} }); }
function setLoading(btn, loading) {
  if (!btn) return; btn.disabled = loading;
  btn.innerHTML = loading
    ? '<i data-lucide="loader-2" style="animation:spin 1s linear infinite"></i> Connexion…'
    : '<i data-lucide="log-in"></i> Accéder à la plateforme';
  if (!loading && typeof lucide !== 'undefined') lucide.createIcons({ root: btn });
}
function translateError(msg) {
  const map = {
    'Invalid login credentials':'Email ou mot de passe incorrect.',
    'Email not confirmed':'Email non confirmé. Contactez votre formateur.',
    'Too many requests':'Trop de tentatives. Patientez quelques minutes.',
  };
  return map[msg] || 'Connexion échouée. Vérifiez vos identifiants.';
}

export default { handleLogin, handleLogout, requireAuth, getProfile, saveProfile, initLoginPage };
