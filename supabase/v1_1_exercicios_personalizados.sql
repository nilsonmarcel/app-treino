-- Adiciona suporte a exercícios personalizados, privados por usuário.
-- Rode isso no SQL Editor do Supabase.

-- Coluna que identifica quem criou o exercício.
-- NULL = exercício do catálogo padrão (visível para todos).
-- Preenchido = exercício personalizado (visível só para quem criou).
alter table exercicios add column usuario_id uuid references auth.users(id) on delete cascade;

-- Atualiza a política de leitura: agora só retorna exercícios do
-- catálogo padrão (usuario_id nulo) OU exercícios criados pelo
-- próprio usuário logado.
drop policy "Qualquer usuário autenticado pode ler exercícios" on exercicios;

create policy "Usuário lê catálogo padrão e seus próprios exercícios"
  on exercicios for select
  to authenticated
  using (usuario_id is null or usuario_id = auth.uid());

-- Nova política: permite que o usuário crie exercícios, desde que
-- o usuario_id do novo registro seja obrigatoriamente o dele mesmo
-- (impede criar um exercício "em nome" de outra pessoa).
create policy "Usuário cria seus próprios exercícios personalizados"
  on exercicios for insert
  to authenticated
  with check (usuario_id = auth.uid());
