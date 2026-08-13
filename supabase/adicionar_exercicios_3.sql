-- Adiciona mais exercícios ao catálogo, para teste do MVP.
-- Rode esse script no SQL Editor do Supabase.

insert into exercicios (nome, grupo_muscular_id)
select 'Manguito Interno e Externo na Polia', id from grupos_musculares where nome = 'Ombro'
union all
select 'Elevação Lateral na Polia', id from grupos_musculares where nome = 'Ombro'
union all
select 'Elevação Frontal com Halteres', id from grupos_musculares where nome = 'Ombro'
union all
select 'Posterior no Cabo', id from grupos_musculares where nome = 'Ombro'
union all
select 'Elevação Lateral com Halteres', id from grupos_musculares where nome = 'Ombro'
union all
select 'Abdominal Remador', id from grupos_musculares where nome = 'Abdômen'
union all
select 'Abdominal Prancha', id from grupos_musculares where nome = 'Abdômen';
