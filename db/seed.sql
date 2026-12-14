-- Curtis V1 : jeu d'essai de la base de test, à exécuter après les migrations, sur une base sans données.
-- Les identifiants valent 1, 2, 3… dans l'ordre d'insertion (formats : 1 = C46, 2 = C60, 3 = C90).
-- Deux comptes confirmés pour vérifier le cloisonnement, un compte en attente de confirmation ;
-- trois projets, dont un exporté. Données fictives.

-- mot de passe des comptes d'essai : essai-curtis-2026 (base de test uniquement)
INSERT INTO t_users (email_address, user_name, interface_language, password_hash, email_confirmation_date) VALUES
    ('marie.dubois@example.com', 'Marie Dubois', 'fr',
     '$argon2id$v=19$m=19456,t=2,p=1$LewuO2dPcFYi4tgCRQONiA$6fovW2v7lIAtYZy74XmFGClIjNpXC1HDB+vPKY7F5/Q', '2026-10-02 20:41+02'),
    ('sam.carter@example.org',   'Sam Carter',   'en',
     '$argon2id$v=19$m=19456,t=2,p=1$WnhlYMBVog58NiGm2QlSaw$L3bGkxiz5IgoXbpb+S+5O9xLdns1Ht7HRW6xjpdljjk', '2026-11-01 09:58+01'),
    ('lea.martin@example.net',   'Léa Martin',   'fr',
     '$argon2id$v=19$m=19456,t=2,p=1$7AIzwrV9967iPQoNCMOCNQ$kheO3exffYOWs6qWCLWJ3q87yLsJGy6/2UBxVhhmq1w', NULL);

-- Marie est connectée sur un appareil ; Léa n'a pas encore ouvert son lien de confirmation.
-- Les empreintes sont le SHA-256 de jetons d'essai fixes, jamais de vrais jetons.
INSERT INTO t_sessions (id_user, token_hash, creation_date, expiration_date) VALUES
    (1, 'fbcbc25f75996d2d4bd9769fa8ee2e06f02e239ef24dd19b6acac51f14b18890', '2026-11-03 19:05+01', '2026-12-03 19:05+01');

INSERT INTO t_account_tokens (id_user, token_purpose, token_hash, expiration_date) VALUES
    (3, 'email_confirmation', '7511a4af52ad045970a0f673d92367a165f733ec5db6784b262b47b689329375', '2026-11-06 18:20+01');

-- projets 1 et 2 à Marie, projet 3 à Sam
INSERT INTO t_projects (id_user, id_format, project_title, creation_date, modification_date,
                        jcard_title, jcard_notes, primary_color, secondary_color, accent_color,
                        type_set, insert_type, flap_type, panel_count, numbered_tracklist, show_durations) VALUES
    (1, 2, 'Nuit blanche', '2026-10-02 21:04+02', '2026-10-03 22:15+02',
     'NUIT BLANCHE', 'Pour Théo, hiver 2026', '#1A1C1B', '#F1F1EE', '#FFED00', 'dark', 'jcard', 'standard', 3, true, true),
    (1, 3, 'Last Summer', '2026-10-20 18:30+02', '2026-10-20 18:52+02',
     'LAST SUMMER', NULL, '#F9F9F6', '#1A1C1B', '#B81211', 'white', 'ucard', 'standard', 5, false, true),
    (2, 1, 'Tape Diary', '2026-11-01 10:12+01', '2026-11-01 10:40+01',
     'TAPE DIARY', 'Recorded at home', '#B81211', '#F9F9F6', '#FFED00', 'vermilion', 'jcard', 'short', 4, true, false);

INSERT INTO t_tracks (id_project, track_position, track_title, artist_name, duration_seconds, listening_side) VALUES
    (1, 1, 'Néons sur la Loire', 'Clara Vey',    214, 'A'),
    (1, 2, 'Dernier métro',      'Les Horaires', 187, 'A'),
    (1, 3, 'Lumière d''hiver',   'Paul Aster',   243, 'A'),
    (1, 4, '4 h 12',             'Nadia K.',     198, 'A'),
    (1, 5, 'Aube rouge',         'Les Horaires', 225, 'B'),
    (1, 6, 'Café de nuit',       'Clara Vey',    176, 'B'),
    (1, 7, 'Le dernier verre',   'Sami Rhode',   260, 'B'),
    (1, 8, 'Retour à pied',      'Paul Aster',   205, 'B'),
    (2, 1, 'Salt Water',         'June Okafor',  231, 'A'),
    (2, 2, 'Boardwalk',          'The Lates',    199, 'A'),
    (2, 3, 'Heatwave Radio',     'June Okafor',  254, 'B'),
    (3, 1, 'Kitchen Demo',       'Sam Carter',   142, 'A'),
    (3, 2, 'Window Seat',        'Sam Carter',   188, 'B');

INSERT INTO t_stickers (id_project, sticker_side, background_color, rounded_corners, hub_holes) VALUES
    (1, 'A', '#1A1C1B', true,  true),
    (1, 'B', '#1A1C1B', true,  true),
    (2, 'A', '#F9F9F6', false, true),
    (2, 'B', '#FFED00', false, true),
    (3, 'A', '#B81211', true,  false),
    (3, 'B', '#B81211', true,  false);

-- les trois natures d'élément : bloc lié, texte, image (visuel personnel ou badge commun)
INSERT INTO t_elements (id_project, element_number, element_type, surface, pos_x_mm, pos_y_mm,
                        width_mm, height_mm, rotation_degrees, stack_rank,
                        displayed_data, text_content, visual_file, darkened) VALUES
    (1,  1, 'image',        'jcard_front', 0,  0,  104, 101.5, 0,     1, NULL, NULL, 'users/1/visuals/neons.webp', true),
    (1,  2, 'linked_block', 'jcard_front', 6,  62, 53,  18,    0,     2, 'title', NULL, NULL, NULL),
    (1,  3, 'text',         'jcard_front', 6,  84, 40,  8,     355.5, 3, NULL, 'Pour Théo', NULL, NULL),
    (1,  4, 'linked_block', 'jcard_back',  6,  8,  53,  40,    0,     4, 'tracklist_a', NULL, NULL, NULL),
    (1,  5, 'linked_block', 'jcard_back',  6,  52, 53,  40,    0,     5, 'tracklist_b', NULL, NULL, NULL),
    (1,  6, 'linked_block', 'jcard_back',  70, 8,  28,  30,    0,     6, 'notes', NULL, NULL, NULL),
    (1,  7, 'linked_block', 'label_a',     4,  3,  60,  8,     0,     7, 'title', NULL, NULL, NULL),
    (1,  8, 'linked_block', 'label_a',     4,  13, 81,  18,    0,     8, 'tracklist_a', NULL, NULL, NULL),
    (1,  9, 'linked_block', 'label_a',     70, 34, 15,  5,     0,     9, 'duration_a', NULL, NULL, NULL),
    (1, 10, 'image',        'label_a',     70, 2,  12,  12,    15,   10, NULL, NULL, 'library/badges/etoile.webp', false),
    (1, 11, 'linked_block', 'label_b',     4,  3,  60,  8,     0,    11, 'title', NULL, NULL, NULL),
    (1, 12, 'linked_block', 'label_b',     4,  13, 81,  18,    0,    12, 'tracklist_b', NULL, NULL, NULL),
    (1, 13, 'linked_block', 'label_b',     70, 34, 15,  5,     0,    13, 'duration_b', NULL, NULL, NULL),
    (3,  1, 'linked_block', 'jcard_front', 6,  62, 53,  18,    0,     1, 'title', NULL, NULL, NULL),
    (3,  2, 'linked_block', 'jcard_back',  6,  8,  53,  40,    0,     2, 'tracklist_a', NULL, NULL, NULL);

-- Nuit blanche a un export : c'est le projet « prêt » du jeu d'essai
INSERT INTO t_exports (id_project, export_number, export_date, pdf_file) VALUES
    (1, 1, '2026-10-03 22:20+02', 'users/1/exports/nuit-blanche-1.pdf');
