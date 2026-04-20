/**
 * RD-Vous — Content Loader
 * Charge le JSON de contenu pour chaque cohorte.
 * Permet de piloter vidéos, ressources, et contenu sans toucher au HTML.
 *
 * Usage dans un module :
 *   import { loadContent, renderVideo, renderRessources } from '../../js/content.js';
 *   const content = await loadContent('AC', 0, 1); // cohorte, module, seance
 */

// ── Loader principal ──────────────────────────────────────────────
const _cache = {};

export async function loadContent(cohorte, moduleNum, seanceNum = null) {
  const key   = cohorte.toLowerCase();
  const mKey  = `m${moduleNum}`;
  const cacheKey = `${key}-${mKey}`;

  if (!_cache[cacheKey]) {
    try {
      // Chemin relatif depuis n'importe quelle page
      const depth = window.location.pathname.split('/').filter(p => p && !p.endsWith('.html')).length;
      const prefix = depth > 0 ? '../'.repeat(depth) : '';
      // Détecter RD-Vous dans le path
      const path = window.location.pathname;
      const marker = '/RD-Vous/';
      const idx = path.indexOf(marker);
      const base = idx !== -1 ? path.slice(0, idx + marker.length) : '/';

      const url = base + `content/${key}/${mKey}.json`;
      const res = await fetch(url);
      if (!res.ok) { _cache[cacheKey] = {}; }
      else { _cache[cacheKey] = await res.json(); }
    } catch { _cache[cacheKey] = {}; }
  }

  const moduleData = _cache[cacheKey];
  if (seanceNum === null) return moduleData;
  return moduleData.seances?.[seanceNum] || {};
}

// ── Render vidéo YouTube ──────────────────────────────────────────
export function renderVideo(config = {}) {
  const { videoId, titre, duree, description } = config;
  if (!videoId) {
    return `
      <div style="position:relative;width:100%;padding-bottom:56.25%;background:linear-gradient(135deg,#1a1a2e,#0f3460);
        border-radius:var(--radius-2xl);overflow:hidden;display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-3);">
          <div style="width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,.1);
            display:flex;align-items:center;justify-content:center;">
            <svg viewBox="0 0 24 24" fill="rgba(255,255,255,.4)" style="width:28px;height:28px;"><path d="M8 5v14l11-7z"/></svg>
          </div>
          <p style="color:rgba(255,255,255,.4);font-size:var(--font-body2-size);">Vidéo à venir</p>
        </div>
      </div>`;
  }
  const ytUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
  const thumb = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  return `
    <div id="vid-${videoId}" style="position:relative;width:100%;padding-bottom:56.25%;
      background:#000;border-radius:var(--radius-2xl);overflow:hidden;box-shadow:var(--shadow-xl);cursor:pointer;"
      onclick="(function(el,url){
        var iframe=document.createElement('iframe');
        iframe.src=url;iframe.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:none;';
        iframe.allow='accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture';
        iframe.allowFullscreen=true;
        el.innerHTML='';el.style.cursor='default';el.appendChild(iframe);
      })(this,'${ytUrl}')"
      role="button" tabindex="0" aria-label="Lancer : ${titre || 'Vidéo de formation'}">
      <img src="${thumb}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.6;" onerror="this.style.display='none'">
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-3);">
        <div style="width:68px;height:68px;border-radius:50%;background:rgba(255,0,0,.9);
          display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(255,0,0,.4);transition:transform .2s;"
          onmouseenter="this.style.transform='scale(1.1)'" onmouseleave="this.style.transform='scale(1)'">
          <svg viewBox="0 0 24 24" fill="white" style="width:28px;height:28px;margin-left:4px;"><path d="M8 5v14l11-7z"/></svg>
        </div>
        ${titre ? `<p style="color:white;font-family:var(--font-heading);font-size:var(--font-h5-size);font-weight:600;text-align:center;padding:0 var(--space-6);text-shadow:0 2px 8px rgba(0,0,0,.7);">${titre}</p>` : ''}
        ${duree ? `<span style="background:rgba(0,0,0,.65);color:white;font-size:var(--font-caption-size);font-weight:700;padding:3px 12px;border-radius:var(--radius-full);">${duree}</span>` : ''}
      </div>
    </div>
    ${description || duree ? `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:var(--space-3);
      padding:var(--space-3) var(--space-4);background:var(--surface-subtle);border-radius:var(--radius-xl);flex-wrap:wrap;gap:var(--space-2);">
      <span style="font-size:var(--font-body2-size);color:var(--text-muted);">${description || ''}</span>
      ${duree ? `<span class="badge badge--neutral">${duree}</span>` : ''}
    </div>` : ''}`;
}

// ── Render ressources téléchargeables ─────────────────────────────
export function renderRessources(ressources = []) {
  if (!ressources.length) return '<p style="color:var(--text-muted);font-size:var(--font-body2-size);">Aucune ressource disponible pour cette séance.</p>';
  const COLORS = { pdf:'#dc2626',xlsx:'#16a34a',pptx:'#ea580c',docx:'#2563eb',mp3:'#7c3aed',zip:'#374151',link:'var(--brand-navy)' };
  const ICONS = {
    pdf:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    xlsx:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>`,
    pptx:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`,
    docx:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    mp3:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    link:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  };
  const dlIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;

  return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:var(--space-3);">` +
    ressources.map(r => {
      const color   = COLORS[r.type] || 'var(--brand-navy)';
      const icon    = ICONS[r.type]  || ICONS.link;
      const coming  = !r.url;
      const isLink  = r.type === 'link';
      const tag     = coming ? 'div' : 'a';
      const attrs   = r.url ? `href="${r.url}" ${isLink ? 'target="_blank" rel="noopener"' : 'download'}` : '';
      return `<${tag} ${attrs} style="display:flex;align-items:center;gap:var(--space-3);
        padding:var(--space-3) var(--space-4);background:var(--surface-base);
        border:1px solid var(--border-light);border-radius:var(--radius-xl);
        border-left:3px solid ${color};text-decoration:none;
        ${coming ? 'opacity:.55;cursor:not-allowed;' : 'cursor:pointer;transition:box-shadow var(--transition-fast);'}">
        <div style="width:36px;height:36px;border-radius:var(--radius-lg);flex-shrink:0;
          background:color-mix(in srgb,${color} 12%,transparent);color:${color};
          display:flex;align-items:center;justify-content:center;">${icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:var(--font-body2-size);font-weight:600;color:var(--text-primary);
            white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${r.nom}</div>
          <div style="font-size:var(--font-caption-size);color:var(--text-muted);">
            ${r.type.toUpperCase()}${r.taille ? ' · ' + r.taille : ''}${coming ? ' · Bientôt' : ''}
          </div>
        </div>
        ${!coming ? `<div style="color:${color};flex-shrink:0;">${dlIcon}</div>` : ''}
      </${tag}>`;
    }).join('') + '</div>';
}

// ── Render audio player ───────────────────────────────────────────
export function renderAudio(config = {}) {
  const { url, titre, duree } = config;
  if (!url) return `
    <div style="display:flex;align-items:center;gap:var(--space-3);padding:var(--space-4);
      background:var(--surface-subtle);border-radius:var(--radius-xl);border:1px solid var(--border-light);">
      <div style="width:42px;height:42px;border-radius:50%;background:var(--border-light);
        display:flex;align-items:center;justify-content:center;">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" style="width:18px;height:18px;">
          <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/></svg>
      </div>
      <div>
        <div style="font-size:var(--font-body2-size);font-weight:600;color:var(--text-muted);">${titre || 'Audio'}</div>
        <div style="font-size:var(--font-caption-size);color:var(--text-muted);">Fichier audio à venir</div>
      </div>
    </div>`;

  return `
    <div style="padding:var(--space-4);background:var(--surface-subtle);border-radius:var(--radius-xl);
      border:1px solid var(--border-light);">
      ${titre ? `<p style="font-size:var(--font-body2-size);font-weight:600;color:var(--text-secondary);margin-bottom:var(--space-3);">${titre}</p>` : ''}
      <audio controls style="width:100%;border-radius:var(--radius-lg);" preload="none">
        <source src="${url}" type="audio/mpeg">
        Votre navigateur ne supporte pas l'audio HTML5.
      </audio>
      ${duree ? `<p style="font-size:var(--font-caption-size);color:var(--text-muted);margin-top:var(--space-2);">Durée : ${duree}</p>` : ''}
    </div>`;
}
