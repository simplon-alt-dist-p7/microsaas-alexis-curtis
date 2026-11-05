-- Curtis V1 : accès aux tables (Supabase), à exécuter après mpd.sql.
-- Le back se connecte avec curtis_api ; son mot de passe se définit à part,
-- jamais dans le dépôt.

CREATE ROLE curtis_api LOGIN;
GRANT USAGE ON SCHEMA public TO curtis_api;
GRANT SELECT, INSERT, UPDATE, DELETE
    ON t_users, t_projects, t_tracks, t_stickers, t_elements, t_exports TO curtis_api;
GRANT SELECT ON t_formats TO curtis_api;

-- RLS : l'API REST automatique de Supabase ne voit aucune ligne, seul curtis_api en voit
ALTER TABLE t_users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_formats  ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_tracks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_stickers ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_exports  ENABLE ROW LEVEL SECURITY;

CREATE POLICY t_users_api    ON t_users    TO curtis_api USING (true);
CREATE POLICY t_formats_api  ON t_formats  FOR SELECT TO curtis_api USING (true);
CREATE POLICY t_projects_api ON t_projects TO curtis_api USING (true);
CREATE POLICY t_tracks_api   ON t_tracks   TO curtis_api USING (true);
CREATE POLICY t_stickers_api ON t_stickers TO curtis_api USING (true);
CREATE POLICY t_elements_api ON t_elements TO curtis_api USING (true);
CREATE POLICY t_exports_api  ON t_exports  TO curtis_api USING (true);
