-- Adiciona mais exercícios ao catálogo, para teste do MVP.
-- Rode esse script no SQL Editor do Supabase.

insert into exercicios (nome, grupo_muscular_id)
select 'Puxada Frente Aberta', id from grupos_musculares where nome = 'Costas'
union all
select 'Puxada Frente Fechada Neutra', id from grupos_musculares where nome = 'Costas'
union all
select 'Remada Sentada Baixa', id from grupos_musculares where nome = 'Costas'
union all
select 'Remada Articulada Neutra', id from grupos_musculares where nome = 'Costas'
union all
select 'Rosca Polia Barra Reta', id from grupos_musculares where nome = 'Bíceps'
union all
select 'Rosca Alternada', id from grupos_musculares where nome = 'Bíceps'
union all
select 'Rosca Martelo Polia Corda', id from grupos_musculares where nome = 'Bíceps';
