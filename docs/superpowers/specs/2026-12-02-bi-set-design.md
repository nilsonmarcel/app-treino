# Bi-set — design

## Intenção

O usuário segue uma ficha fixa (4 treinos) com bi-sets: dois exercícios
feitos em sequência, **alternando série por série** (1ª do A, 1ª do B, 2ª do
A, 2ª do B…) e **descansando só depois do par**. Exemplos da ficha dele:
Supino Reto c/ Halteres + Tríceps Testa c/ Halteres; Puxada Frente Fechada
Neutra + Remada Sentada Baixa.

Hoje o app não sabe que dois exercícios formam um par: o timer de descanso
dispara depois de cada série do A (quando não há descanso de verdade) e o
treino não mostra o agrupamento.

Na maioria das vezes ele começa o treino com **"Repetir este treino"**; então
o par precisa ser montado uma vez e vir pronto nas repetições seguintes.

Continua a spec do drop-set (`2026-12-02-drop-set-design.md`), já entregue.

## Objetivos

- Juntar dois exercícios vizinhos do treino em um bi-set, e desfazer.
- Os dois cards aparecem unidos, com rótulo "Bi-set".
- Timer de descanso só ao fechar a rodada do par (ver regra abaixo).
- "Repetir este treino" copia os pares.
- Detalhe do treino mostra o rótulo "Bi-set".

## Não-objetivos

- Tri-set / circuito (a ficha só tem pares).
- Ficha/modelo de treino (o "Repetir" cumpre esse papel por ora).
- Reordenar exercícios (o app não tem; o par é sempre de vizinhos).
- Guiar a execução (rolar a tela até o próximo exercício, destacar "agora é
  o B"). Pode vir depois, se fizer falta no uso.
- Histórico por exercício e gráfico: não mudam (cada exercício mantém as
  próprias séries).

## Anti-objetivos

- O timer disparar entre o A e o B — é exatamente o que o bi-set resolve.
- Quebrar treinos sem bi-set ou o fluxo de quem não usa a função.
- O par "pular" para o exercício errado ao remover/trocar exercícios.

## Restrições

- Stack atual (React + Supabase), sem dependência nova.
- Mudança de banco em `supabase/v1_3_bi_set.sql`, rodada pelo usuário no SQL
  Editor antes de publicar.
- RLS: nenhuma política nova; `treino_exercicios` já tem select/insert/
  update/delete do dono do treino (`v1_1_rls_update_treino_exercicios.sql`).

## Abordagens consideradas

1. **`grupo_id uuid null` em `treino_exercicios` (escolhida pelo usuário).**
   Os dois exercícios do par têm o mesmo valor. Só precisa ser único dentro do
   treino, então "Repetir" copia o valor como está. Remover um dos dois deixa
   o outro sozinho no grupo → volta a ser normal, sem limpeza obrigatória.
2. **Marca "junto com o próximo" no exercício.** Mais simples, mas depende da
   posição: remover/trocar o de baixo faz a marca ligar o exercício errado.
3. **Tabela própria de bi-sets.** Flexível demais para pares fixos; o
   "Repetir" teria de copiar duas tabelas.

## Design

### Banco — `supabase/v1_3_bi_set.sql`

```sql
alter table treino_exercicios add column grupo_id uuid null;
```

### Regra do par

- Um bi-set existe quando **exatamente dois** exercícios do treino têm o
  mesmo `grupo_id`. O **A** é o de menor `ordem`, o **B** o outro.
- Grupo com um só exercício (o outro foi removido) é tratado como normal. Na
  hora de remover, o app também limpa o `grupo_id` do que sobrou (best-effort;
  se falhar, a regra acima já cobre).
- Trocar o exercício (`trocarExercicio`) mantém a linha e o `grupo_id`: o par
  continua.

### Montar e desfazer

- No card de um exercício **sem par**, cujo vizinho de baixo também está sem
  par: ação **"Bi-set com o próximo"** → grava o mesmo `grupo_id` novo
  (`crypto.randomUUID()`) nos dois.
- No par: ação **"Desfazer bi-set"** (no rótulo do grupo) → `grupo_id = null`
  nos dois.
- Os botões do card já estão apertados na tela do celular (Evolução, Trocar,
  Remover): a ação de juntar fica como texto pequeno no rodapé do card, ao
  lado do ajuste de descanso, não no topo.

### Na tela do treino

```
┌ BI-SET ─────────────── Desfazer ┐
│ Supino Reto c/ Halteres     ... │
│ Tríceps Testa c/ Halteres   ... │
└─────────────────────────────────┘
```

Os dois cards ficam num contêiner com borda/rótulo, sem espaço entre eles.
O resto do card (séries, drops, recolher, trocar, remover) não muda.

### Timer de descanso

Hoje cada card chama `onDescansoIniciar(descanso)` ao salvar série ou drop.
Para cards em par, `TreinoAndamento` decide:

- Conta as séries **principais** (sem drops) de A e de B **depois** de salvar.
- **Rodada fechada** (A e B com a mesma quantidade) → inicia o descanso, com o
  tempo configurado no **B**.
- Rodada aberta (um à frente do outro) → não inicia, e **não cancela** um
  descanso que já esteja correndo.
- Drop segue a mesma regra (não muda a contagem: reinicia o descanso só se a
  rodada estiver fechada).

Isso cobre alternar começando pelo A ou pelo B. Caso de borda aceito: se um
dos dois tiver séries a mais (ex.: A com 4, B com 3), a 4ª do A não inicia o
descanso.

A conta fica numa função pura testada (ex.: `deveIniciarDescanso`).

### Repetir este treino — `duplicarTreino`

Passa a copiar o `grupo_id` de cada exercício como está
(`adicionarExercicioAoTreino(..., ordem, grupoId)`). Ordem e pares preservados.

### Posição dos exercícios (`ordem`)

Hoje o exercício novo recebe `ordem = quantidade + 1`; depois de remover um
exercício isso repete uma `ordem` já usada, e "o próximo" de um card fica
ambíguo. Treinos antigos já têm `ordem` repetida, e o "Repetir" copia esses
empates para cada treino novo. Decisões (minhas):

- Exercício novo: **maior `ordem` + 1**.
- `listarExerciciosDoTreino` ordena por `ordem` e, no empate, por `id` —
  ordem estável na tela.
- `duplicarTreino` **renumera** a `ordem` 1..n na ordem em que carregou o
  treino de origem, em vez de copiar o valor. Como o usuário quase sempre
  começa pelo "Repetir", os empates somem dos treinos novos sem precisar
  corrigir dados antigos no banco (o SQL não mexe em `ordem`).
- Se ainda assim os dois do par não estiverem vizinhos (dado antigo), a tela
  **puxa o B para logo abaixo do A** dentro do contêiner do par. O agrupamento
  é uma função pura testada.

### Detalhe do treino

Exercícios do mesmo par aparecem juntos sob um rótulo "Bi-set" (mesmo
desenho, sem ações).

## Fica para quem implementar

- Estilo exato do contêiner do par e do rótulo, seguindo os tokens de cor.
- Testes Vitest das funções puras (formar pares a partir da lista, regra do
  descanso, quem pode "Bi-set com o próximo").
