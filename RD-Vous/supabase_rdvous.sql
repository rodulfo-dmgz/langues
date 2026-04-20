-- ═══════════════════════════════════════════════════════════════
-- RD-Vous — Table progression anglais
-- Partage tb_kpi_users avec DASHBOA_RD
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.tb_rdvous_progression (
  id            uuid        NOT NULL DEFAULT gen_random_uuid(),
  user_id       uuid        NOT NULL,

  -- Format : {COHORTE}_M{num}_{type}
  -- Exemples : AC_M0, AC_M1, AC_M2, AD_M0, AD_M1, AD_M2
  -- Pour les séances : AC_M0_S1, AC_M0_S2 ...
  module_code   varchar(30) NOT NULL,

  statut        varchar(20) NOT NULL DEFAULT 'non_commence',
  score_pct     numeric(5,2) NULL DEFAULT NULL,
  niveau_cecrl  varchar(5)  NULL,   -- A1, A2, B1, B2
  temps_passe_s integer     NULL,   -- temps en secondes
  started_at    timestamptz NULL,
  completed_at  timestamptz NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NULL,

  CONSTRAINT tb_rdvous_progression_pkey PRIMARY KEY (id),
  CONSTRAINT tb_rdvous_progression_user_module_key UNIQUE (user_id, module_code),
  CONSTRAINT tb_rdvous_progression_user_fkey
    FOREIGN KEY (user_id) REFERENCES tb_kpi_users(id) ON DELETE CASCADE,
  CONSTRAINT tb_rdvous_progression_statut_check CHECK (
    statut = ANY (ARRAY['non_commence','en_cours','termine','valide'])
  ),
  CONSTRAINT tb_rdvous_progression_score_check CHECK (
    score_pct IS NULL OR (score_pct >= 0 AND score_pct <= 100)
  )
);

CREATE INDEX IF NOT EXISTS idx_rdvous_prog_user  ON tb_rdvous_progression(user_id);
CREATE INDEX IF NOT EXISTS idx_rdvous_prog_module ON tb_rdvous_progression(module_code);

ALTER TABLE tb_rdvous_progression ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rdvous_select_own" ON tb_rdvous_progression
  FOR SELECT USING (user_id = (SELECT id FROM tb_kpi_users WHERE auth_id = auth.uid()));
CREATE POLICY "rdvous_upsert_own" ON tb_rdvous_progression
  FOR ALL USING (user_id = (SELECT id FROM tb_kpi_users WHERE auth_id = auth.uid()));
CREATE POLICY "rdvous_admin_all" ON tb_rdvous_progression
  FOR ALL USING ((SELECT role FROM tb_kpi_users WHERE auth_id = auth.uid()) IN ('admin','formateur'));

-- ── Bucket Supabase Storage ──────────────────────────────────────
-- À exécuter dans Storage > New Bucket :
-- Nom : rdvous-audio
-- Public : true (pour les audios de cours)
-- Nom : rdvous-uploads
-- Public : false (pour les productions des stagiaires)

-- ── Vue récapitulative pour admin/formateur ────────────────────────
CREATE OR REPLACE VIEW v_rdvous_summary AS
SELECT
  u.prenom, u.nom, u.cohorte,
  p.module_code,
  p.statut,
  p.score_pct,
  p.niveau_cecrl,
  p.temps_passe_s,
  p.started_at,
  p.completed_at
FROM tb_rdvous_progression p
JOIN tb_kpi_users u ON u.id = p.user_id
ORDER BY u.cohorte, u.nom, p.module_code;

COMMENT ON TABLE tb_rdvous_progression IS
  'RD-Vous : progression anglais par module/séance — partagé avec tb_kpi_users';
