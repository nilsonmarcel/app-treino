-- Adiciona a política de UPDATE que faltava em treino_exercicios,
-- necessária para a funcionalidade de "trocar exercício" (v1.1).
-- Rode isso no SQL Editor do Supabase.

create policy "Usuário só troca exercícios dos próprios treinos"
  on treino_exercicios for update
  to authenticated
  using (
    exists (
      select 1 from treinos
      where treinos.id = treino_exercicios.treino_id
      and treinos.usuario_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from treinos
      where treinos.id = treino_exercicios.treino_id
      and treinos.usuario_id = auth.uid()
    )
  );
