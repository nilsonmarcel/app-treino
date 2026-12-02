-- Drop-set: etapas de drop ficam dentro da série, com o mesmo numero_serie.
-- drop_ordem = 0 é a série principal; 1, 2... são as etapas de drop.
-- Séries já existentes ficam com 0 (série principal).
-- Rode isso no SQL Editor do Supabase ANTES de publicar o código novo.

alter table series add column drop_ordem integer not null default 0;
