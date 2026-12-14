-- Curtis V1 : première migration, la création complète de la base PostgreSQL (Supabase).
-- Dérivé du MLD (docs/diagrams/mld.png). Clef de substitution id sur chaque table,
-- clefs naturelles conservées en UNIQUE. Aucun DEFAULT : les valeurs initiales
-- viennent de l'API. Les rôles (db/roles.sql) existent avant elle.

CREATE TABLE t_users (
    id                      integer GENERATED ALWAYS AS IDENTITY,
    email_address           varchar(250) NOT NULL,
    user_name               varchar(50)  NOT NULL,
    interface_language      char(2)      NOT NULL,
    -- empreinte Argon2id du mot de passe (format PHC) : jamais le mot de passe lui-même
    password_hash           varchar(255) NOT NULL,
    -- vide tant que l'adresse n'est pas confirmée
    email_confirmation_date timestamptz,
    -- nouvelle adresse en attente de confirmation ; l'adresse actuelle reste valable jusque-là
    pending_email_address   varchar(250),
    CONSTRAINT t_users_pk PRIMARY KEY (id),
    CONSTRAINT t_users_interface_language_ck CHECK (interface_language IN ('fr', 'en'))
);
-- deux adresses qui ne diffèrent que par la casse sont la même adresse
CREATE UNIQUE INDEX t_users_email_address_uk ON t_users (upper(email_address));

-- Une session par appareil connecté. Le navigateur garde le jeton dans un cookie
-- httpOnly ; la base n'en garde que l'empreinte (SHA-256), jamais le jeton lui-même.
CREATE TABLE t_sessions (
    id              integer GENERATED ALWAYS AS IDENTITY,
    id_user         integer     NOT NULL,
    token_hash      char(64)    NOT NULL,
    creation_date   timestamptz NOT NULL,
    expiration_date timestamptz NOT NULL,
    CONSTRAINT t_sessions_pk PRIMARY KEY (id),
    CONSTRAINT t_sessions_id_user_fk FOREIGN KEY (id_user) REFERENCES t_users (id) ON DELETE CASCADE,
    CONSTRAINT t_sessions_token_hash_uk UNIQUE (token_hash),
    CONSTRAINT t_sessions_expiration_date_ck CHECK (expiration_date > creation_date)
);
-- retrouver ou fermer toutes les sessions d'un utilisateur (nouveau mot de passe, suppression du compte)
CREATE INDEX t_sessions_id_user_ix ON t_sessions (id_user);

-- Jetons à usage unique envoyés par e-mail : confirmation de l'adresse, réinitialisation
-- du mot de passe, changement d'adresse. Seule l'empreinte (SHA-256) est stockée ;
-- un jeton est supprimé dès qu'il a servi.
CREATE TABLE t_account_tokens (
    id              integer GENERATED ALWAYS AS IDENTITY,
    id_user         integer     NOT NULL,
    token_purpose   varchar(18) NOT NULL,
    token_hash      char(64)    NOT NULL,
    expiration_date timestamptz NOT NULL,
    CONSTRAINT t_account_tokens_pk PRIMARY KEY (id),
    CONSTRAINT t_account_tokens_id_user_fk FOREIGN KEY (id_user) REFERENCES t_users (id) ON DELETE CASCADE,
    CONSTRAINT t_account_tokens_token_hash_uk UNIQUE (token_hash),
    CONSTRAINT t_account_tokens_token_purpose_ck CHECK (token_purpose IN ('email_confirmation', 'password_reset', 'email_change'))
);
CREATE INDEX t_account_tokens_id_user_ix ON t_account_tokens (id_user);

CREATE TABLE t_formats (
    id                    integer GENERATED ALWAYS AS IDENTITY,
    format_code           char(3) NOT NULL,
    side_capacity_seconds integer NOT NULL,
    CONSTRAINT t_formats_pk PRIMARY KEY (id),
    CONSTRAINT t_formats_format_code_uk UNIQUE (format_code),
    CONSTRAINT t_formats_side_capacity_seconds_ck CHECK (side_capacity_seconds > 0)
);

CREATE TABLE t_projects (
    id                 integer GENERATED ALWAYS AS IDENTITY,
    id_user            integer      NOT NULL,
    id_format          integer      NOT NULL,
    project_title      varchar(100) NOT NULL,
    creation_date      timestamptz  NOT NULL,
    modification_date  timestamptz  NOT NULL,
    jcard_title        varchar(100) NOT NULL,
    jcard_notes        text,
    primary_color      char(7)      NOT NULL,
    secondary_color    char(7)      NOT NULL,
    accent_color       char(7)      NOT NULL,
    type_set           varchar(10)  NOT NULL,
    insert_type        varchar(6)   NOT NULL,
    flap_type          varchar(8)   NOT NULL,
    panel_count        smallint     NOT NULL,
    numbered_tracklist boolean      NOT NULL,
    show_durations     boolean      NOT NULL,
    CONSTRAINT t_projects_pk PRIMARY KEY (id),
    CONSTRAINT t_projects_id_user_fk   FOREIGN KEY (id_user)   REFERENCES t_users (id)   ON DELETE CASCADE,
    CONSTRAINT t_projects_id_format_fk FOREIGN KEY (id_format) REFERENCES t_formats (id) ON DELETE RESTRICT,
    CONSTRAINT t_projects_project_title_uk UNIQUE (id_user, project_title),
    CONSTRAINT t_projects_type_set_ck    CHECK (type_set IN ('dark', 'white', 'vermilion')),
    CONSTRAINT t_projects_insert_type_ck CHECK (insert_type IN ('jcard', 'ucard')),
    CONSTRAINT t_projects_flap_type_ck   CHECK (flap_type IN ('standard', 'short')),
    CONSTRAINT t_projects_panel_count_ck CHECK (panel_count BETWEEN 3 AND 5),
    -- une couleur s'écrit #RRGGBB, en majuscules : une seule écriture par couleur
    CONSTRAINT t_projects_primary_color_ck   CHECK (primary_color   ~ '^#[0-9A-F]{6}$'),
    CONSTRAINT t_projects_secondary_color_ck CHECK (secondary_color ~ '^#[0-9A-F]{6}$'),
    CONSTRAINT t_projects_accent_color_ck    CHECK (accent_color    ~ '^#[0-9A-F]{6}$')
);

CREATE TABLE t_tracks (
    id               integer GENERATED ALWAYS AS IDENTITY,
    id_project       integer      NOT NULL,
    track_position   integer      NOT NULL,
    track_title      varchar(150) NOT NULL,
    artist_name      varchar(150) NOT NULL,
    duration_seconds integer      NOT NULL,
    listening_side   char(1)      NOT NULL,
    CONSTRAINT t_tracks_pk PRIMARY KEY (id),
    CONSTRAINT t_tracks_id_project_fk FOREIGN KEY (id_project) REFERENCES t_projects (id) ON DELETE CASCADE,
    CONSTRAINT t_tracks_track_position_uk UNIQUE (id_project, track_position),
    CONSTRAINT t_tracks_track_position_ck   CHECK (track_position >= 1),
    CONSTRAINT t_tracks_duration_seconds_ck CHECK (duration_seconds > 0),
    CONSTRAINT t_tracks_listening_side_ck   CHECK (listening_side IN ('A', 'B'))
);

CREATE TABLE t_stickers (
    id               integer GENERATED ALWAYS AS IDENTITY,
    id_project       integer NOT NULL,
    sticker_side     char(1) NOT NULL,
    background_color char(7) NOT NULL,
    rounded_corners  boolean NOT NULL,
    hub_holes        boolean NOT NULL,
    CONSTRAINT t_stickers_pk PRIMARY KEY (id),
    CONSTRAINT t_stickers_id_project_fk FOREIGN KEY (id_project) REFERENCES t_projects (id) ON DELETE CASCADE,
    CONSTRAINT t_stickers_sticker_side_uk UNIQUE (id_project, sticker_side),
    CONSTRAINT t_stickers_sticker_side_ck CHECK (sticker_side IN ('A', 'B')),
    CONSTRAINT t_stickers_background_color_ck CHECK (background_color ~ '^#[0-9A-F]{6}$')
);

-- Héritage ÉLÉMENT -> BLOC LIÉ / TEXTE / IMAGE replié en une table.
CREATE TABLE t_elements (
    id               integer GENERATED ALWAYS AS IDENTITY,
    id_project       integer      NOT NULL,
    element_number   integer      NOT NULL,
    element_type     varchar(12)  NOT NULL,
    surface          varchar(11)  NOT NULL,
    pos_x_mm         numeric(6,2) NOT NULL,
    pos_y_mm         numeric(6,2) NOT NULL,
    width_mm         numeric(6,2) NOT NULL,
    height_mm        numeric(6,2) NOT NULL,
    rotation_degrees numeric(5,2) NOT NULL,
    stack_rank       integer      NOT NULL,
    displayed_data   varchar(12),
    text_content     varchar(500),
    visual_file      varchar(255),
    darkened         boolean,
    CONSTRAINT t_elements_pk PRIMARY KEY (id),
    CONSTRAINT t_elements_id_project_fk FOREIGN KEY (id_project) REFERENCES t_projects (id) ON DELETE CASCADE,
    CONSTRAINT t_elements_element_number_uk UNIQUE (id_project, element_number),
    CONSTRAINT t_elements_stack_rank_uk     UNIQUE (id_project, stack_rank),
    CONSTRAINT t_elements_element_number_ck CHECK (element_number >= 1),
    CONSTRAINT t_elements_stack_rank_ck     CHECK (stack_rank >= 1),
    -- millimètres depuis le coin haut gauche de l'emplacement ; la rotation se ramène à [0, 360[
    CONSTRAINT t_elements_pos_x_mm_ck       CHECK (pos_x_mm >= 0),
    CONSTRAINT t_elements_pos_y_mm_ck       CHECK (pos_y_mm >= 0),
    CONSTRAINT t_elements_width_mm_ck       CHECK (width_mm > 0),
    CONSTRAINT t_elements_height_mm_ck      CHECK (height_mm > 0),
    CONSTRAINT t_elements_rotation_degrees_ck CHECK (rotation_degrees >= 0 AND rotation_degrees < 360),
    CONSTRAINT t_elements_surface_ck CHECK (surface IN ('jcard_front', 'jcard_back', 'label_a', 'label_b')),
    CONSTRAINT t_elements_displayed_data_ck CHECK (displayed_data IS NULL OR displayed_data IN
        ('title', 'notes', 'tracklist_a', 'tracklist_b', 'duration_a', 'duration_b')),
    -- partition : chaque nature a ses colonnes, et seulement les siennes
    CONSTRAINT t_elements_partition_ck CHECK (
           (element_type = 'linked_block' AND displayed_data IS NOT NULL AND text_content IS NULL     AND visual_file IS NULL     AND darkened IS NULL)
        OR (element_type = 'text'         AND text_content IS NOT NULL   AND displayed_data IS NULL   AND visual_file IS NULL     AND darkened IS NULL)
        OR (element_type = 'image'        AND visual_file IS NOT NULL    AND darkened IS NOT NULL     AND displayed_data IS NULL  AND text_content IS NULL)
    )
);

CREATE TABLE t_exports (
    id            integer GENERATED ALWAYS AS IDENTITY,
    id_project    integer      NOT NULL,
    export_number integer      NOT NULL,
    export_date   timestamptz  NOT NULL,
    pdf_file      varchar(255) NOT NULL,
    CONSTRAINT t_exports_pk PRIMARY KEY (id),
    CONSTRAINT t_exports_id_project_fk FOREIGN KEY (id_project) REFERENCES t_projects (id) ON DELETE CASCADE,
    CONSTRAINT t_exports_export_number_uk UNIQUE (id_project, export_number),
    CONSTRAINT t_exports_export_number_ck CHECK (export_number >= 1)
);

-- Données de référence : les trois formats du commerce, capacité par face en secondes.
INSERT INTO t_formats (format_code, side_capacity_seconds) VALUES
    ('C46', 1380),
    ('C60', 1800),
    ('C90', 2700);

-- Droits : curtis_api lit et écrit les lignes, en lecture seule pour les formats,
-- sans pouvoir créer, modifier ni supprimer une table.
GRANT SELECT, INSERT, UPDATE, DELETE
    ON t_users, t_sessions, t_account_tokens, t_projects, t_tracks, t_stickers, t_elements, t_exports
    TO curtis_api;
GRANT SELECT ON t_formats TO curtis_api;

-- RLS : l'API REST automatique de Supabase ne voit aucune ligne, seul curtis_api en voit
ALTER TABLE t_users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_account_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_formats        ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_projects       ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_tracks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_stickers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_elements       ENABLE ROW LEVEL SECURITY;
ALTER TABLE t_exports        ENABLE ROW LEVEL SECURITY;

CREATE POLICY t_users_api          ON t_users          TO curtis_api USING (true);
CREATE POLICY t_sessions_api       ON t_sessions       TO curtis_api USING (true);
CREATE POLICY t_account_tokens_api ON t_account_tokens TO curtis_api USING (true);
CREATE POLICY t_formats_api        ON t_formats        FOR SELECT TO curtis_api USING (true);
CREATE POLICY t_projects_api       ON t_projects       TO curtis_api USING (true);
CREATE POLICY t_tracks_api         ON t_tracks         TO curtis_api USING (true);
CREATE POLICY t_stickers_api       ON t_stickers       TO curtis_api USING (true);
CREATE POLICY t_elements_api       ON t_elements       TO curtis_api USING (true);
CREATE POLICY t_exports_api        ON t_exports        TO curtis_api USING (true);
