/**
 * RD-Vous — Client Supabase
 * Partage la même base que DASHBOA_RD (tb_kpi_users)
 */
const SUPABASE_URL      = 'https://iomzcbmyzjwtswrkvxqk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvbXpjYm15emp3dHN3cmt2eHFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyMjM4MTAsImV4cCI6MjA4NTc5OTgxMH0.ap4Fk6pxGZgVSAdb6krWbv8CM-Dzw0ZQRcsKPKScSVw';

const { createClient } = window.supabase;
export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// ── Auth ──────────────────────────────────────────────────────────
export async function signIn(email, password) {
  return sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
}
export async function signOut() { return sb.auth.signOut(); }
export async function getSession() {
  const { data: { session } } = await sb.auth.getSession();
  return session;
}
export function onAuthChange(cb) {
  const { data: { subscription } } = sb.auth.onAuthStateChange(cb);
  return subscription;
}

// ── Profil ────────────────────────────────────────────────────────
export async function getUserProfile(authId) {
  const { data, error } = await sb
    .from('tb_kpi_users').select('*').eq('auth_id', authId).single();
  if (error || !data) return { data: null, error };
  return {
    data: {
      id: data.id, auth_id: data.auth_id,
      civilite: data.civilite || '', nom: data.nom || '', prenom: data.prenom || '',
      email: data.adresse_mail || '', role: data.role || 'stagiaire',
      cohorte: data.cohorte || null, is_active: data.is_activated ?? false,
      niveau_adaptatif: data.niveau_adaptatif || null,
      score_diagnostic: data.score_diagnostic || null,
    },
    error: null,
  };
}

export async function updateProfile(userId, updates) {
  return sb.from('tb_kpi_users').update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId);
}

// ── Progression Anglais ───────────────────────────────────────────
export async function getProgression(userId) {
  const { data, error } = await sb
    .from('tb_rdvous_progression').select('*').eq('user_id', userId)
    .order('module_code', { ascending: true });
  return { data: data || [], error };
}

export async function upsertProgression(userId, moduleCode, statut, scorePct = null) {
  const now = new Date().toISOString();
  const payload = {
    user_id: userId, module_code: moduleCode,
    statut, score_pct: scorePct, updated_at: now,
  };
  if (statut === 'en_cours')   payload.started_at    = now;
  if (statut === 'valide' || statut === 'termine') payload.completed_at = now;

  const { data, error } = await sb
    .from('tb_rdvous_progression')
    .upsert(payload, { onConflict: 'user_id,module_code' })
    .select().maybeSingle();
  return { data, error };
}

// ── Storage (Supabase Buckets) ────────────────────────────────────
export async function uploadAudio(path, file) {
  return sb.storage.from('rdvous-audio').upload(path, file, { upsert: true });
}
export function getAudioUrl(path) {
  const { data } = sb.storage.from('rdvous-audio').getPublicUrl(path);
  return data.publicUrl;
}
export async function listAudio(prefix) {
  return sb.storage.from('rdvous-audio').list(prefix);
}

export default sb;
