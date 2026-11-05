-- Curtis V1 : jeu d'essai de la base de test, à exécuter après mpd.sql.
-- Deux comptes pour vérifier le cloisonnement ; trois projets, dont un exporté.
-- Les titres, artistes et adresses sont fictifs.

INSERT INTO t_users (auth_user_id, email_address, user_name, interface_language) VALUES
    ('3f6c2a1e-8b4d-4c2a-9e1f-5a7b9c0d1e2f', 'marie.dubois@example.com', 'Marie Dubois', 'fr'),
    ('9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d', 'sam.carter@example.org',   'Sam Carter',   'en');

INSERT INTO t_projects (id_user, id_format, project_title, creation_date, modification_date,
                        jcard_title, jcard_notes, primary_color, secondary_color, accent_color,
                        type_set, insert_type, flap_type, panel_count, numbered_tracklist, show_durations)
SELECT u.id, f.id, v.project_title, v.creation_date, v.modification_date,
       v.jcard_title, v.jcard_notes, v.primary_color, v.secondary_color, v.accent_color,
       v.type_set, v.insert_type, v.flap_type, v.panel_count, v.numbered_tracklist, v.show_durations
FROM (VALUES
    ('marie.dubois@example.com', 'C60', 'Nuit blanche', TIMESTAMPTZ '2026-10-02 21:04+02', TIMESTAMPTZ '2026-10-03 22:15+02',
     'NUIT BLANCHE', 'Pour Théo — hiver 2026', '#1A1C1B', '#F1F1EE', '#FFED00', 'dark', 'jcard', 'standard', 3, true, true),
    ('marie.dubois@example.com', 'C90', 'Last Summer', TIMESTAMPTZ '2026-10-20 18:30+02', TIMESTAMPTZ '2026-10-20 18:52+02',
     'LAST SUMMER', NULL, '#F9F9F6', '#1A1C1B', '#B81211', 'white', 'ucard', 'standard', 5, false, true),
    ('sam.carter@example.org', 'C46', 'Tape Diary', TIMESTAMPTZ '2026-11-01 10:12+01', TIMESTAMPTZ '2026-11-01 10:40+01',
     'TAPE DIARY', 'Recorded at home', '#B81211', '#F9F9F6', '#FFED00', 'vermilion', 'jcard', 'short', 4, true, false)
) AS v (email_address, format_code, project_title, creation_date, modification_date,
        jcard_title, jcard_notes, primary_color, secondary_color, accent_color,
        type_set, insert_type, flap_type, panel_count, numbered_tracklist, show_durations)
JOIN t_users u   ON u.email_address = v.email_address
JOIN t_formats f ON f.format_code = v.format_code;

INSERT INTO t_tracks (id_project, track_position, track_title, artist_name, duration_seconds, listening_side)
SELECT p.id, v.track_position, v.track_title, v.artist_name, v.duration_seconds, v.listening_side
FROM (VALUES
    ('marie.dubois@example.com', 'Nuit blanche', 1, 'Néons sur la Loire', 'Clara Vey',    214, 'A'),
    ('marie.dubois@example.com', 'Nuit blanche', 2, 'Dernier métro',      'Les Horaires', 187, 'A'),
    ('marie.dubois@example.com', 'Nuit blanche', 3, 'Lumière d''hiver',   'Paul Aster',   243, 'A'),
    ('marie.dubois@example.com', 'Nuit blanche', 4, '4 h 12',             'Nadia K.',     198, 'A'),
    ('marie.dubois@example.com', 'Nuit blanche', 5, 'Aube rouge',         'Les Horaires', 225, 'B'),
    ('marie.dubois@example.com', 'Nuit blanche', 6, 'Café de nuit',       'Clara Vey',    176, 'B'),
    ('marie.dubois@example.com', 'Nuit blanche', 7, 'Le dernier verre',   'Sami Rhode',   260, 'B'),
    ('marie.dubois@example.com', 'Nuit blanche', 8, 'Retour à pied',      'Paul Aster',   205, 'B'),
    ('marie.dubois@example.com', 'Last Summer',  1, 'Salt Water',         'June Okafor',  231, 'A'),
    ('marie.dubois@example.com', 'Last Summer',  2, 'Boardwalk',          'The Lates',    199, 'A'),
    ('marie.dubois@example.com', 'Last Summer',  3, 'Heatwave Radio',     'June Okafor',  254, 'B'),
    ('sam.carter@example.org',   'Tape Diary',   1, 'Kitchen Demo',       'Sam Carter',   142, 'A'),
    ('sam.carter@example.org',   'Tape Diary',   2, 'Window Seat',        'Sam Carter',   188, 'B')
) AS v (email_address, project_title, track_position, track_title, artist_name, duration_seconds, listening_side)
JOIN t_users u    ON u.email_address = v.email_address
JOIN t_projects p ON p.id_user = u.id AND p.project_title = v.project_title;

INSERT INTO t_stickers (id_project, sticker_side, background_color, rounded_corners, hub_holes)
SELECT p.id, v.sticker_side, v.background_color, v.rounded_corners, v.hub_holes
FROM (VALUES
    ('marie.dubois@example.com', 'Nuit blanche', 'A', '#1A1C1B', true,  true),
    ('marie.dubois@example.com', 'Nuit blanche', 'B', '#1A1C1B', true,  true),
    ('marie.dubois@example.com', 'Last Summer',  'A', '#F9F9F6', false, true),
    ('marie.dubois@example.com', 'Last Summer',  'B', '#FFED00', false, true),
    ('sam.carter@example.org',   'Tape Diary',   'A', '#B81211', true,  false),
    ('sam.carter@example.org',   'Tape Diary',   'B', '#B81211', true,  false)
) AS v (email_address, project_title, sticker_side, background_color, rounded_corners, hub_holes)
JOIN t_users u    ON u.email_address = v.email_address
JOIN t_projects p ON p.id_user = u.id AND p.project_title = v.project_title;

-- les trois natures d'élément : bloc lié, texte, image (visuel personnel ou badge commun)
INSERT INTO t_elements (id_project, element_number, element_type, surface, pos_x_mm, pos_y_mm,
                        width_mm, height_mm, rotation_degrees, stack_rank,
                        displayed_data, text_content, visual_file, darkened)
SELECT p.id, v.element_number, v.element_type, v.surface, v.pos_x_mm, v.pos_y_mm,
       v.width_mm, v.height_mm, v.rotation_degrees, v.stack_rank,
       v.displayed_data, v.text_content, v.visual_file, v.darkened
FROM (VALUES
    ('marie.dubois@example.com', 'Nuit blanche',  1, 'image',        'jcard_front', 0,  0,  104, 101.5, 0,    1, NULL, NULL, 'users/3f6c2a1e-8b4d-4c2a-9e1f-5a7b9c0d1e2f/visuals/neons.webp', true),
    ('marie.dubois@example.com', 'Nuit blanche',  2, 'linked_block', 'jcard_front', 6,  62, 53,  18,    0,    2, 'title', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  3, 'text',         'jcard_front', 6,  84, 40,  8,     -4.5, 3, NULL, 'Pour Théo', NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  4, 'linked_block', 'jcard_back',  6,  8,  53,  40,    0,    4, 'tracklist_a', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  5, 'linked_block', 'jcard_back',  6,  52, 53,  40,    0,    5, 'tracklist_b', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  6, 'linked_block', 'jcard_back',  70, 8,  28,  30,    0,    6, 'notes', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  7, 'linked_block', 'label_a',     4,  3,  60,  8,     0,    7, 'title', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  8, 'linked_block', 'label_a',     4,  13, 81,  18,    0,    8, 'tracklist_a', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche',  9, 'linked_block', 'label_a',     70, 34, 15,  5,     0,    9, 'duration_a', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche', 10, 'image',        'label_a',     70, 2,  12,  12,    15,  10, NULL, NULL, 'library/badges/etoile.webp', false),
    ('marie.dubois@example.com', 'Nuit blanche', 11, 'linked_block', 'label_b',     4,  3,  60,  8,     0,   11, 'title', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche', 12, 'linked_block', 'label_b',     4,  13, 81,  18,    0,   12, 'tracklist_b', NULL, NULL, NULL),
    ('marie.dubois@example.com', 'Nuit blanche', 13, 'linked_block', 'label_b',     70, 34, 15,  5,     0,   13, 'duration_b', NULL, NULL, NULL),
    ('sam.carter@example.org',   'Tape Diary',    1, 'linked_block', 'jcard_front', 6,  62, 53,  18,    0,    1, 'title', NULL, NULL, NULL),
    ('sam.carter@example.org',   'Tape Diary',    2, 'linked_block', 'jcard_back',  6,  8,  53,  40,    0,    2, 'tracklist_a', NULL, NULL, NULL)
) AS v (email_address, project_title, element_number, element_type, surface, pos_x_mm, pos_y_mm,
        width_mm, height_mm, rotation_degrees, stack_rank,
        displayed_data, text_content, visual_file, darkened)
JOIN t_users u    ON u.email_address = v.email_address
JOIN t_projects p ON p.id_user = u.id AND p.project_title = v.project_title;

-- Nuit blanche a un export : c'est le projet « prêt » du jeu d'essai
INSERT INTO t_exports (id_project, export_number, export_date, pdf_file)
SELECT p.id, 1, TIMESTAMPTZ '2026-10-03 22:20+02',
       'users/3f6c2a1e-8b4d-4c2a-9e1f-5a7b9c0d1e2f/exports/nuit-blanche-1.pdf'
FROM t_projects p
JOIN t_users u ON u.id = p.id_user
WHERE u.email_address = 'marie.dubois@example.com' AND p.project_title = 'Nuit blanche';
