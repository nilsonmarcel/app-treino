-- Adiciona exercícios extras ao catálogo, para teste do MVP.
-- Rode esse script no SQL Editor do Supabase (mesmo lugar do schema.sql).

insert into exercicios (nome, grupo_muscular_id)
select 'Supino Vertical', id from grupos_musculares where nome = 'Peito'
union all
select 'Supino Inclinado com Halteres', id from grupos_musculares where nome = 'Peito'
union all
select 'Voador', id from grupos_musculares where nome = 'Peito'
union all
select 'Supino Reto com Halteres', id from grupos_musculares where nome = 'Peito'
union all
select 'Tríceps Testa com Halteres', id from grupos_musculares where nome = 'Tríceps'
union all
select 'Tríceps Corda Polia', id from grupos_musculares where nome = 'Tríceps'
union all
select 'Tríceps Coice Unilateral na Polia', id from grupos_musculares where nome = 'Tríceps';
