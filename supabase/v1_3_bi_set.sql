-- Bi-set: dois exercícios do mesmo treino com o mesmo grupo_id formam um par
-- (feitos alternando série por série, com descanso depois do par).
-- null = exercício normal. O valor só precisa ser único dentro do treino.
-- Rode isso no SQL Editor do Supabase ANTES de publicar o código novo.

alter table treino_exercicios add column grupo_id uuid null;
