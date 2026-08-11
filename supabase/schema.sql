-- ============================================================
-- Treino App — Schema do banco de dados (Supabase / PostgreSQL)
-- Baseado na modelagem definida na Fase 5 do planejamento
-- ============================================================

-- Extensão necessária para gerar UUIDs automaticamente
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. GRUPOS MUSCULARES
-- Catálogo fixo, pré-cadastrado por nós (não pelo usuário)
-- ------------------------------------------------------------
create table grupos_musculares (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique
);

-- ------------------------------------------------------------
-- 2. EXERCICIOS
-- Catálogo fixo no MVP, ligado a um grupo muscular
-- ------------------------------------------------------------
create table exercicios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  grupo_muscular_id uuid not null references grupos_musculares(id)
);

-- ------------------------------------------------------------
-- 3. TREINOS
-- Uma sessão de treino de um usuário
-- ------------------------------------------------------------
create table treinos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  data timestamptz not null default now(),
  finalizado boolean not null default false
);

-- ------------------------------------------------------------
-- 4. TREINO_EXERCICIOS
-- Ponte entre um treino e os exercícios feitos nele
-- ------------------------------------------------------------
create table treino_exercicios (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references treinos(id) on delete cascade,
  exercicio_id uuid not null references exercicios(id),
  ordem integer not null default 1
);

-- ------------------------------------------------------------
-- 5. SERIES
-- Cada série executada dentro de um exercício de um treino
-- ------------------------------------------------------------
create table series (
  id uuid primary key default gen_random_uuid(),
  treino_exercicio_id uuid not null references treino_exercicios(id) on delete cascade,
  peso numeric(6,2) not null,
  repeticoes integer not null,
  numero_serie integer not null default 1
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- Garante que cada usuário só acesse os próprios dados.
-- Sem isso, qualquer pessoa poderia ler/editar treinos de outros!
-- ============================================================

-- Catálogos (grupos_musculares, exercicios) são de leitura pública
alter table grupos_musculares enable row level security;
alter table exercicios enable row level security;

create policy "Qualquer usuário autenticado pode ler grupos musculares"
  on grupos_musculares for select
  to authenticated
  using (true);

create policy "Qualquer usuário autenticado pode ler exercícios"
  on exercicios for select
  to authenticated
  using (true);

-- Treinos: usuário só vê/edita os próprios
alter table treinos enable row level security;

create policy "Usuário só vê os próprios treinos"
  on treinos for select
  to authenticated
  using (auth.uid() = usuario_id);

create policy "Usuário só cria treinos para si mesmo"
  on treinos for insert
  to authenticated
  with check (auth.uid() = usuario_id);

create policy "Usuário só atualiza os próprios treinos"
  on treinos for update
  to authenticated
  using (auth.uid() = usuario_id);

create policy "Usuário só apaga os próprios treinos"
  on treinos for delete
  to authenticated
  using (auth.uid() = usuario_id);

-- Treino_exercicios: acesso segue o treino ao qual pertence
alter table treino_exercicios enable row level security;

create policy "Usuário só vê exercícios dos próprios treinos"
  on treino_exercicios for select
  to authenticated
  using (
    exists (
      select 1 from treinos
      where treinos.id = treino_exercicios.treino_id
      and treinos.usuario_id = auth.uid()
    )
  );

create policy "Usuário só adiciona exercícios aos próprios treinos"
  on treino_exercicios for insert
  to authenticated
  with check (
    exists (
      select 1 from treinos
      where treinos.id = treino_exercicios.treino_id
      and treinos.usuario_id = auth.uid()
    )
  );

create policy "Usuário só apaga exercícios dos próprios treinos"
  on treino_exercicios for delete
  to authenticated
  using (
    exists (
      select 1 from treinos
      where treinos.id = treino_exercicios.treino_id
      and treinos.usuario_id = auth.uid()
    )
  );

-- Series: acesso segue o treino_exercicio ao qual pertence
alter table series enable row level security;

create policy "Usuário só vê séries dos próprios treinos"
  on series for select
  to authenticated
  using (
    exists (
      select 1 from treino_exercicios
      join treinos on treinos.id = treino_exercicios.treino_id
      where treino_exercicios.id = series.treino_exercicio_id
      and treinos.usuario_id = auth.uid()
    )
  );

create policy "Usuário só cria séries nos próprios treinos"
  on series for insert
  to authenticated
  with check (
    exists (
      select 1 from treino_exercicios
      join treinos on treinos.id = treino_exercicios.treino_id
      where treino_exercicios.id = series.treino_exercicio_id
      and treinos.usuario_id = auth.uid()
    )
  );

create policy "Usuário só atualiza séries dos próprios treinos"
  on series for update
  to authenticated
  using (
    exists (
      select 1 from treino_exercicios
      join treinos on treinos.id = treino_exercicios.treino_id
      where treino_exercicios.id = series.treino_exercicio_id
      and treinos.usuario_id = auth.uid()
    )
  );

create policy "Usuário só apaga séries dos próprios treinos"
  on series for delete
  to authenticated
  using (
    exists (
      select 1 from treino_exercicios
      join treinos on treinos.id = treino_exercicios.treino_id
      where treino_exercicios.id = series.treino_exercicio_id
      and treinos.usuario_id = auth.uid()
    )
  );

-- ============================================================
-- DADOS INICIAIS (seed)
-- Catálogo básico de grupos musculares e exercícios para o MVP
-- ============================================================

insert into grupos_musculares (nome) values
  ('Peito'), ('Costas'), ('Ombro'), ('Bíceps'), ('Tríceps'), ('Perna'), ('Abdômen');

insert into exercicios (nome, grupo_muscular_id)
select 'Supino Reto', id from grupos_musculares where nome = 'Peito'
union all
select 'Supino Inclinado', id from grupos_musculares where nome = 'Peito'
union all
select 'Crucifixo', id from grupos_musculares where nome = 'Peito'
union all
select 'Puxada Frontal', id from grupos_musculares where nome = 'Costas'
union all
select 'Remada Curvada', id from grupos_musculares where nome = 'Costas'
union all
select 'Desenvolvimento', id from grupos_musculares where nome = 'Ombro'
union all
select 'Elevação Lateral', id from grupos_musculares where nome = 'Ombro'
union all
select 'Rosca Direta', id from grupos_musculares where nome = 'Bíceps'
union all
select 'Tríceps Corda', id from grupos_musculares where nome = 'Tríceps'
union all
select 'Agachamento Livre', id from grupos_musculares where nome = 'Perna'
union all
select 'Leg Press', id from grupos_musculares where nome = 'Perna'
union all
select 'Cadeira Extensora', id from grupos_musculares where nome = 'Perna'
union all
select 'Abdominal Supra', id from grupos_musculares where nome = 'Abdômen';
