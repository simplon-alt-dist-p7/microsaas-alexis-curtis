-- Les positions d'une liste des titres restent uniques dans un projet, mais la base ne le vérifie
-- plus qu'à la fin de la transaction. Déplacer ou retirer un morceau renumérote les autres ligne
-- par ligne : une position est un instant occupée deux fois. À la validation, la liste est de
-- nouveau cohérente ; un doublon qui resterait fait échouer toute la transaction.
-- Prisma ne sait pas décrire une contrainte différée : elle ne vit que dans cette migration.
ALTER TABLE t_tracks
    DROP CONSTRAINT t_tracks_track_position_uk,
    ADD CONSTRAINT t_tracks_track_position_uk UNIQUE (id_project, track_position)
        DEFERRABLE INITIALLY DEFERRED;
