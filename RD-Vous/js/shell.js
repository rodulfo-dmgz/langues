/**
 * RD-Vous — Shell commun
 * ─────────────────────────────────────────────────────────────────
 * À importer dans chaque page protégée.
 * Gère : auth guard, sidebar, déconnexion, thème, profil DOM.
 * Même pattern que DASHBOA_RD/shell.js — adapté aux cohortes AC/AD.
 *
 * Usage :
 *   import { initShell } from '../../js/shell.js';
 *   const profile = await initShell({ roles:['stagiaire'], cohortes:['AC'] });
 *   if (!profile) return;
 * ─────────────────────────────────────────────────────────────────
 */

import { requireAuth, handleLogout } from './auth.js';

/** Couleurs par cohorte */
const COHORTE_COLORS = {
  AC:  '#f97316',   // orange — Assistant Commercial
  AD:  '#1e3a5f',   // navy   — Assistant de Direction
  ARH: '#059669',   // vert   — DASHBOA_RD compat
  SA:  '#7c3aed',   // violet — DASHBOA_RD compat
};
const COLOR_DEFAULT = '#1e3a5f';

/** Labels cohorte */
const COHORTE_LABELS = {
  AC:  'Assistant Commercial',
  AD:  'Assistant de Direction',
  ARH: 'Assistant RH',
  SA:  'Secrétaire Assistant',
};

/**
 * Initialise le shell de l'application RD-Vous
 * @param {Object} opts
 * @param {string[]} opts.roles     - Rôles autorisés
 * @param {string[]} opts.cohortes  - Cohortes autorisées ([] = toutes)
 * @param {Function} opts.onReady   - Callback(profile) une fois prêt
 * @returns {Object|null} profile
 */
export async function initShell({ roles = [], cohortes = [], onReady } = {}) {

  // 1. Guard auth
  const profile = await requireAuth({ roles, cohortes });
  if (!profile) return null;

  // 2. Couleur cohorte → variable CSS
  applyCohorteColor(profile);

  // 3. Thème
  initThemeButton();

  // 4. Lucide icons
  if (typeof lucide !== 'undefined') lucide.createIcons();

  // 5. Injecter profil dans le DOM
  injectProfile(profile);

  // 6. Activer le lien sidebar courant
  highlightActiveLink();

  // 7. Déconnexion
  bindLogout();

  // 8. Sidebar mobile
  bindSidebarToggle();

  // 9. Callback page
  if (typeof onReady === 'function') await onReady(profile);

  return profile;
}

// ── Injection profil dans le DOM ─────────────────────────────────
function injectProfile(p) {
  const cohorteLabel = COHORTE_LABELS[p.cohorte] || p.cohorte || '';
  const initials = getInitials(p.prenom, p.nom);

  const map = {
    'nom':           `${p.prenom} ${p.nom}`,
    'prenom':        p.prenom || '',
    'nom-seul':      p.nom    || '',
    'email':         p.email  || '',
    'role':          p.role   || '',
    'cohorte':       p.cohorte || '',
    'cohorte-label': cohorteLabel,
    'initiales':     initials,
    'civilite':      p.civilite || '',
  };

  Object.entries(map).forEach(([key, val]) => {
    document.querySelectorAll(`[data-profile="${key}"]`)
      .forEach(el => { el.textContent = val; });
  });

  // Avatar initiales
  document.querySelectorAll('.sidebar__user-avatar').forEach(el => {
    if (!el.querySelector('img')) el.textContent = initials;
  });

  // Sous-titre sidebar
  document.querySelectorAll('.sidebar__brand-sub').forEach(el => {
    el.textContent = cohorteLabel;
  });
}

// ── Couleur cohorte → CSS var ─────────────────────────────────────
function applyCohorteColor(profile) {
  const color = COHORTE_COLORS[profile.cohorte] || COLOR_DEFAULT;
  document.documentElement.style.setProperty('--cohorte-color', color);
  document.documentElement.setAttribute('data-cohorte', profile.cohorte || '');
}

// ── Lien actif sidebar ────────────────────────────────────────────
function highlightActiveLink() {
  const current = window.location.pathname.split('/').pop() || 'dashboard.html';
  document.querySelectorAll('.sidebar__link').forEach(link => {
    const href = link.getAttribute('href') || '';
    const isActive = link.dataset.page === current || href === current || href.endsWith('/' + current);
    link.classList.toggle('active', isActive);
    link.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
}

// ── Déconnexion ───────────────────────────────────────────────────
function bindLogout() {
  document.querySelectorAll('[data-action="logout"], #logoutBtn, .sidebar__logout, #btnLogout').forEach(btn => {
    if (btn.dataset.logoutBound) return;
    btn.dataset.logoutBound = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  });
}

// ── Sidebar mobile ────────────────────────────────────────────────
function bindSidebarToggle() {
  const toggle  = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  if (!toggle || !sidebar) return;

  let overlay = document.getElementById('sidebarOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id        = 'sidebarOverlay';
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);
  }

  const open = () => {
    sidebar.classList.add('is-open');
    overlay.classList.add('is-visible');
    toggle.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    sidebar.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () =>
    sidebar.classList.contains('is-open') ? close() : open()
  );
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

// ── Bouton thème ──────────────────────────────────────────────────
function initThemeButton() {
  if (window.themeManager) window.themeManager.updateToggleButton?.();
}

// ── Utilitaires ───────────────────────────────────────────────────
function getInitials(prenom = '', nom = '') {
  const p = (prenom || '').trim()[0] || '';
  const n = (nom    || '').trim()[0] || '';
  return (p + n).toUpperCase() || '?';
}

export { applyCohorteColor, COHORTE_COLORS, COHORTE_LABELS };
