-- Curtis V1 : tests de la base, à exécuter après roles.sql, les migrations et seed.sql, sur la base de test.
-- Chaque cas compare un résultat attendu à un résultat obtenu. Un cas réussi affiche « ok » ;
-- un cas raté arrête le script sur un message « ÉCHEC ». Tout se joue dans une transaction
-- annulée à la fin : la base ressort des tests telle qu'elle y est entrée.

\set ON_ERROR_STOP on
-- seuls les messages « ok » et « ÉCHEC » s'affichent, pas les résultats vides des appels
\o /dev/null
BEGIN;

-- Vérifie qu'une requête de comptage renvoie le nombre attendu.
CREATE FUNCTION pg_temp.expect_count(test_case text, count_query text, expected bigint) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    obtained bigint;
BEGIN
    EXECUTE count_query INTO obtained;
    IF obtained <> expected THEN
        RAISE EXCEPTION 'ÉCHEC — % : % attendu, % obtenu', test_case, expected, obtained;
    END IF;
    RAISE NOTICE 'ok — %', test_case;
END $$;

-- Vérifie qu'une écriture est refusée, et par la contrainte attendue.
-- Un refus attendu qui se produit est un succès.
CREATE FUNCTION pg_temp.expect_rejected(test_case text, statement text, expected_constraint text) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    obtained_constraint text;
BEGIN
    EXECUTE statement;
    RAISE EXCEPTION 'ÉCHEC — % : écriture acceptée', test_case;
EXCEPTION
    WHEN integrity_constraint_violation THEN
        GET STACKED DIAGNOSTICS obtained_constraint = CONSTRAINT_NAME;
        IF obtained_constraint <> expected_constraint THEN
            RAISE EXCEPTION 'ÉCHEC — % : refusée par %, et non par %', test_case, obtained_constraint, expected_constraint;
        END IF;
        RAISE NOTICE 'ok — % (refusée par %)', test_case, obtained_constraint;
END $$;


-- 1. Le jeu d'essai couvre les règles de gestion

SELECT pg_temp.expect_count('trois comptes', 'SELECT count(*) FROM t_users', 3);
SELECT pg_temp.expect_count('un compte en attente de confirmation (RG-36)', 'SELECT count(*) FROM t_users WHERE email_confirmation_date IS NULL', 1);
SELECT pg_temp.expect_count('une session ouverte', 'SELECT count(*) FROM t_sessions', 1);
SELECT pg_temp.expect_count('un jeton de confirmation', 'SELECT count(*) FROM t_account_tokens', 1);
SELECT pg_temp.expect_count('trois formats de référence (RG-15)', 'SELECT count(*) FROM t_formats', 3);
SELECT pg_temp.expect_count('trois projets', 'SELECT count(*) FROM t_projects', 3);
SELECT pg_temp.expect_count('treize morceaux', 'SELECT count(*) FROM t_tracks', 13);
SELECT pg_temp.expect_count('quinze éléments', 'SELECT count(*) FROM t_elements', 15);
SELECT pg_temp.expect_count('les trois natures d''élément (RG-27)', 'SELECT count(DISTINCT element_type) FROM t_elements', 3);
SELECT pg_temp.expect_count('aucun projet sans exactement deux étiquettes (RG-12)',
    $sql$SELECT count(*) FROM t_projects p
         WHERE (SELECT count(*) FROM t_stickers s WHERE s.id_project = p.id) <> 2$sql$, 0);
SELECT pg_temp.expect_count('aucune face au-delà de la capacité du format (RG-20)',
    $sql$SELECT count(*) FROM (
             SELECT t.id_project, t.listening_side
             FROM t_tracks t
             JOIN t_projects p ON p.id = t.id_project
             JOIN t_formats f ON f.id = p.id_format
             GROUP BY t.id_project, t.listening_side, f.side_capacity_seconds
             HAVING sum(t.duration_seconds) > f.side_capacity_seconds) faces$sql$, 0);
SELECT pg_temp.expect_count('un projet prêt, c''est-à-dire exporté (RG-33)',
    'SELECT count(*) FROM t_projects p WHERE EXISTS (SELECT 1 FROM t_exports e WHERE e.id_project = p.id)', 1);


-- 2. Les contraintes refusent les données invalides

SELECT pg_temp.expect_rejected('une adresse déjà prise, à la casse près (RG-01)',
    $sql$INSERT INTO t_users (email_address, user_name, interface_language, password_hash)
         VALUES ('MARIE.DUBOIS@example.com', 'Doublon', 'fr', 'empreinte')$sql$,
    't_users_email_address_uk');
SELECT pg_temp.expect_rejected('une langue d''interface inconnue (RG-01)',
    $sql$INSERT INTO t_users (email_address, user_name, interface_language, password_hash)
         VALUES ('nouveau@example.com', 'Nouveau', 'de', 'empreinte')$sql$,
    't_users_interface_language_ck');
SELECT pg_temp.expect_rejected('une empreinte de session en double (RG-40)',
    $sql$INSERT INTO t_sessions (id_user, token_hash, creation_date, expiration_date)
         SELECT id_user, token_hash, now(), now() + interval '30 days' FROM t_sessions LIMIT 1$sql$,
    't_sessions_token_hash_uk');
SELECT pg_temp.expect_rejected('une session qui expire avant d''être ouverte (RG-41)',
    $sql$INSERT INTO t_sessions (id_user, token_hash, creation_date, expiration_date)
         VALUES (1, repeat('a', 64), now(), now() - interval '1 day')$sql$,
    't_sessions_expiration_date_ck');
SELECT pg_temp.expect_rejected('un jeton d''usage inconnu (RG-43)',
    $sql$INSERT INTO t_account_tokens (id_user, token_purpose, token_hash, expiration_date)
         VALUES (1, 'login', repeat('b', 64), now() + interval '1 hour')$sql$,
    't_account_tokens_token_purpose_ck');
SELECT pg_temp.expect_rejected('une empreinte de jeton en double (RG-42)',
    $sql$INSERT INTO t_account_tokens (id_user, token_purpose, token_hash, expiration_date)
         SELECT id_user, 'password_reset', token_hash, now() + interval '1 hour' FROM t_account_tokens LIMIT 1$sql$,
    't_account_tokens_token_hash_uk');
SELECT pg_temp.expect_rejected('un titre de projet déjà pris par le même utilisateur (RG-03)',
    $sql$INSERT INTO t_projects (id_user, id_format, project_title, creation_date, modification_date,
                                jcard_title, primary_color, secondary_color, accent_color,
                                type_set, insert_type, flap_type, panel_count, numbered_tracklist, show_durations)
         SELECT id_user, id_format, project_title, now(), now(), 'X', '#000000', '#000000', '#000000',
                'dark', 'jcard', 'standard', 3, true, true
         FROM t_projects WHERE project_title = 'Nuit blanche'$sql$,
    't_projects_project_title_uk');
SELECT pg_temp.expect_rejected('une J-card à six volets (RG-09)',
    $sql$UPDATE t_projects SET panel_count = 6 WHERE project_title = 'Nuit blanche'$sql$,
    't_projects_panel_count_ck');
SELECT pg_temp.expect_rejected('un texte qui porte aussi un visuel (RG-27)',
    $sql$INSERT INTO t_elements (id_project, element_number, element_type, surface, pos_x_mm, pos_y_mm,
                                width_mm, height_mm, rotation_degrees, stack_rank, text_content, visual_file)
         VALUES (1, 99, 'text', 'label_a', 0, 0, 10, 10, 0, 99, 'Texte', 'visuel.webp')$sql$,
    't_elements_partition_ck');
-- l'unicité des rangs n'est vérifiée qu'à la validation (migration deferrable_stack_rank) : ce
-- test la vérifie tout de suite, la transaction étant annulée à la fin
SET CONSTRAINTS t_elements_stack_rank_uk IMMEDIATE;
SELECT pg_temp.expect_rejected('un rang d''empilement déjà pris dans le projet (RG-26)',
    $sql$INSERT INTO t_elements (id_project, element_number, element_type, surface, pos_x_mm, pos_y_mm,
                                width_mm, height_mm, rotation_degrees, stack_rank, displayed_data)
         VALUES (1, 99, 'linked_block', 'label_a', 0, 0, 10, 10, 0, 1, 'title')$sql$,
    't_elements_stack_rank_uk');
SET CONSTRAINTS t_elements_stack_rank_uk DEFERRED;
SELECT pg_temp.expect_rejected('la suppression d''un format encore visé par un projet (RG-04)',
    $sql$DELETE FROM t_formats WHERE format_code = 'C60'$sql$,
    't_projects_id_format_fk');
SELECT pg_temp.expect_rejected('une couleur écrite en minuscules (RG-05)',
    $sql$UPDATE t_projects SET primary_color = '#1a1c1b' WHERE project_title = 'Nuit blanche'$sql$,
    't_projects_primary_color_ck');
SELECT pg_temp.expect_rejected('une étiquette sans l''une des deux fenêtres (RG-23)',
    $sql$UPDATE t_stickers SET window_shape = 'oval' WHERE id_project = 1 AND sticker_side = 'A'$sql$,
    't_stickers_window_shape_ck');
SELECT pg_temp.expect_rejected('un morceau en position 0 (RG-17)',
    $sql$UPDATE t_tracks SET track_position = 0 WHERE track_title = 'Dernier métro'$sql$,
    't_tracks_track_position_ck');
SELECT pg_temp.expect_rejected('un élément de largeur nulle (RG-26)',
    $sql$UPDATE t_elements SET width_mm = 0 WHERE id_project = 1 AND element_number = 2$sql$,
    't_elements_width_mm_ck');
SELECT pg_temp.expect_rejected('un élément qui commence avant le bord de son emplacement (RG-26)',
    $sql$UPDATE t_elements SET pos_x_mm = -1 WHERE id_project = 1 AND element_number = 2$sql$,
    't_elements_pos_x_mm_ck');
SELECT pg_temp.expect_rejected('une rotation de 360° au lieu de 0° (RG-26)',
    $sql$UPDATE t_elements SET rotation_degrees = 360 WHERE id_project = 1 AND element_number = 2$sql$,
    't_elements_rotation_degrees_ck');
SELECT pg_temp.expect_rejected('un export numéro 0 (RG-31)',
    $sql$UPDATE t_exports SET export_number = 0 WHERE pdf_file = 'exports/1/8c1e3f4a-2b5d-4c6e-9f0a-1b2c3d4e5f60.pdf'$sql$,
    't_exports_export_number_ck');


-- 3. Droits : curtis_api lit et écrit les lignes, sans toucher à la structure ;
--    un rôle sans politique RLS, comme ceux de l'API automatique de Supabase, ne voit rien

CREATE ROLE curtis_test_public;
GRANT USAGE ON SCHEMA public TO curtis_test_public;
GRANT SELECT ON t_users, t_sessions, t_account_tokens, t_projects TO curtis_test_public;

SET ROLE curtis_api;
DO $$
BEGIN
    IF (SELECT count(*) FROM t_projects) <> 3 OR (SELECT count(*) FROM t_sessions) <> 1 THEN
        RAISE EXCEPTION 'ÉCHEC — curtis_api devrait voir toutes les lignes';
    END IF;
    RAISE NOTICE 'ok — curtis_api voit toutes les lignes';
END $$;
DO $$
BEGIN
    INSERT INTO t_users (email_address, user_name, interface_language, password_hash)
        VALUES ('essai.api@example.com', 'Essai API', 'fr', 'empreinte');
    RAISE NOTICE 'ok — curtis_api peut créer un compte';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE EXCEPTION 'ÉCHEC — curtis_api devrait pouvoir créer un compte';
END $$;
DO $$
BEGIN
    DROP TABLE t_exports;
    RAISE EXCEPTION 'ÉCHEC — curtis_api a pu supprimer une table';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE 'ok — curtis_api ne peut pas supprimer une table';
END $$;
RESET ROLE;

SET ROLE curtis_test_public;
DO $$
BEGIN
    IF (SELECT count(*) FROM t_users) + (SELECT count(*) FROM t_sessions)
       + (SELECT count(*) FROM t_account_tokens) + (SELECT count(*) FROM t_projects) <> 0 THEN
        RAISE EXCEPTION 'ÉCHEC — un rôle sans politique RLS voit des lignes';
    END IF;
    RAISE NOTICE 'ok — un rôle sans politique RLS ne voit aucune ligne';
END $$;
RESET ROLE;


-- 4. Supprimer un compte efface tout ce qui lui appartient, et rien d'autre (droit à l'effacement)

-- Marie n'a pas de jeton dans le jeu d'essai : on lui en donne un pour vérifier qu'il disparaît aussi.
INSERT INTO t_account_tokens (id_user, token_purpose, token_hash, expiration_date)
    VALUES (1, 'password_reset', repeat('c', 64), now() + interval '1 hour');
DELETE FROM t_users WHERE email_address = 'marie.dubois@example.com';

SELECT pg_temp.expect_count('ses projets disparaissent, celui de Sam reste', 'SELECT count(*) FROM t_projects', 1);
SELECT pg_temp.expect_count('ses morceaux disparaissent', 'SELECT count(*) FROM t_tracks', 2);
SELECT pg_temp.expect_count('ses étiquettes disparaissent', 'SELECT count(*) FROM t_stickers', 2);
SELECT pg_temp.expect_count('ses éléments disparaissent', 'SELECT count(*) FROM t_elements', 2);
SELECT pg_temp.expect_count('ses exports disparaissent', 'SELECT count(*) FROM t_exports', 0);
SELECT pg_temp.expect_count('ses sessions disparaissent', 'SELECT count(*) FROM t_sessions', 0);
SELECT pg_temp.expect_count('son jeton disparaît, celui de Léa reste', 'SELECT count(*) FROM t_account_tokens', 1);

\echo 'Tous les tests de la base passent.'
ROLLBACK;
