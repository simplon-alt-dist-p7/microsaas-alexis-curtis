-- Une étiquette suit l'un des deux gabarits de Curtis, que distingue leur fenêtre : arrondie ou
-- rectangulaire (SPECS § 2.1). Les coins sont toujours arrondis et l'étiquette n'a pas de trous :
-- la fenêtre remplace les colonnes rounded_corners et hub_holes.
-- Les étiquettes déjà enregistrées prennent la fenêtre arrondie, celle d'un nouveau projet. La
-- valeur par défaut ne sert qu'à les remplir : comme pour les autres réglages, l'API donne
-- toujours la fenêtre.
ALTER TABLE t_stickers
    ADD COLUMN window_shape varchar(6) NOT NULL DEFAULT 'round',
    ADD CONSTRAINT t_stickers_window_shape_ck CHECK (window_shape IN ('round', 'square')),
    DROP COLUMN rounded_corners,
    DROP COLUMN hub_holes;

ALTER TABLE t_stickers ALTER COLUMN window_shape DROP DEFAULT;
