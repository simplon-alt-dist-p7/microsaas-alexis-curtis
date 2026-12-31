-- Les rangs d'empilement restent uniques dans un projet, mais la base ne le vérifie plus qu'à la
-- fin de la transaction. Passer un élément devant ou derrière, ou en retirer un, renumérote les
-- autres ligne par ligne : un rang est un instant occupé deux fois. À la validation, la pile est
-- de nouveau cohérente ; un doublon qui resterait fait échouer toute la transaction.
-- Prisma ne sait pas décrire une contrainte différée : elle ne vit que dans cette migration.
ALTER TABLE t_elements
    DROP CONSTRAINT t_elements_stack_rank_uk,
    ADD CONSTRAINT t_elements_stack_rank_uk UNIQUE (id_project, stack_rank)
        DEFERRABLE INITIALLY DEFERRED;
