# Drop-set — design

## Intenção

O usuário faz drop-set na academia (termina a série e, sem descansar, reduz o
peso e continua) e hoje não tem como registrar isso: a única saída é lançar
cada etapa como uma série nova, o que bagunça a numeração, a coluna
"Anterior" e o histórico. O objetivo é registrar o drop **dentro da série**,
mantendo a lógica que o app já usa (comparação série a série com a última
vez, UI otimista, mudança mínima no banco).

Bi-set fica para uma spec própria, depois desta.

## Objetivos

- Durante o treino, adicionar uma ou mais etapas de drop à série que acabou
  de ser feita, cada uma com peso e repetições.
- Drops aparecem ligados à série principal (indentados, com `↳`), tanto no
  treino em andamento quanto no detalhe do treino e no histórico por
  exercício.
- Coluna "Anterior" e sugestão de peso continuam funcionando série a série,
  agora também drop a drop.
- Dados antigos continuam válidos sem migração de conteúdo.

## Não-objetivos

- Bi-set / tri-set / circuito (próxima spec).
- Outros tipos de série: aquecimento, rest-pause, falha.
- Adicionar drop numa série antiga (que não seja a última registrada) — ver
  "Decisões".
- Métricas novas (volume total, contagem de drops, recorde em drop).

## Anti-objetivos

- Deixar o registro da série normal mais lento ou com mais toques: quem não
  usa drop-set não deve perceber diferença além de um botão discreto.
- Quebrar a numeração, o "Anterior" ou o gráfico de quem já tem histórico.

## Restrições

- Stack atual: React + Supabase, sem dependência nova.
- Mudanças de banco seguem o padrão do projeto: arquivo `.sql` em
  `supabase/`, rodado manualmente no SQL Editor do Supabase antes do deploy.
- RLS: nenhuma tabela nova; as políticas de `series` já cobrem tudo.

## Abordagens consideradas

1. **`drop_ordem` em `series` (escolhida).** Coluna inteira, `0` = série
   principal, `1, 2…` = etapas de drop. O drop mantém o mesmo `numero_serie`
   da série principal. Encaixa direto na lógica atual, que já casa séries por
   `numero_serie`: basta casar por `(numero_serie, drop_ordem)`.
2. **`serie_pai_id` (FK para `series.id`).** Ligação explícita e
   `on delete cascade` de graça, mas o código todo compara por número de
   série, não por id; exigiria reescrever "Anterior", sugestão e histórico, e
   complica a UI otimista (o drop não sabe o id real da série-pai enquanto ela
   ainda é temporária).
3. **Coluna `tipo` (`'normal' | 'drop'`).** Simples, mas perde a ordem das
   etapas e a ligação com a série; teria de ser deduzida pela ordem de
   inserção.

## Design

### Banco — `supabase/v1_2_drop_set.sql`

```sql
alter table series add column drop_ordem integer not null default 0;
```

Séries existentes ficam com `0` (série principal). Nada mais muda.

### Serviço — `src/services/serieService.js`

- `adicionarSerie(treinoExercicioId, peso, repeticoes, numeroSerie, dropOrdem = 0)`.
- `removerSerie`: ao remover uma série **principal**, remove também os drops
  dela (`delete` por `treino_exercicio_id` + `numero_serie`). Remover um drop
  remove só ele.
- `buscarHistoricoSeries` (`exercicioService.js`) passa a trazer
  `drop_ordem` e ordenar por `numero_serie, drop_ordem`.
- `buscarHistoricoCompleto` e `buscarTreinoComExercicios` passam a trazer
  `drop_ordem` no select.

### Util puro (testado com vitest) — `src/utils/series.js`

- `seriesPrincipais(series)` → só `drop_ordem === 0`.
- `dropsDa(series, numeroSerie)` → drops daquela série, em ordem.
- `encontrarAnterior(historico, numeroSerie, dropOrdem)` → a série/etapa
  equivalente da última vez (ou `null`).

### Treino em andamento — `CardExercicio.jsx` / `LinhaSerie.jsx`

- **Numeração:** a próxima série passa a ser o maior `numero_serie` das
  séries principais + 1 (hoje é `series.length + 1`, que conta drops e, depois
  de remover uma série do meio, repete um número já usado — com drops, a
  série nova herdaria os drops da antiga).
- **Sugestão da próxima série principal:** igual a hoje, mas olhando só as
  séries principais do histórico.
- **Botão "+ Drop":** aparece logo abaixo da **última série principal
  registrada** (e dos drops dela, se houver). Tocar abre uma linha de entrada
  com `↳` na coluna "Série", campos de peso/reps e confirmar.

  ```
  Série  Anterior  Peso   Reps
    1     20x12     20     12   ✕
    2     20x10     20     10   ✕
    ↳     15x8      15      8   ✕
    ↳     10x8     [10 ]  [ 8 ]  +     ← linha do drop em edição
           + Drop
    3     20x10    [20 ]  [10 ]  +     ← próxima série normal
  ```

- **Sugestão do drop:** `encontrarAnterior(historico, n, dropOrdem)`; se não
  houver, o campo vem vazio.
- **"Anterior" das linhas de drop:** mesma regra, por `(numero_serie,
  drop_ordem)`.
- **UI otimista:** igual às séries (id `temp-…`, substitui quando o servidor
  confirmar, remove e avisa se falhar).
- **Timer:** registrar um drop **reinicia** o descanso daquele exercício — o
  descanso de verdade começa depois da última etapa.
- **Editar drop:** igual a série (toque no peso/reps). **Remover série
  principal com drops:** o confirm avisa "Remover a série 2 e os 2 drops?".
- **Card recolhido e contadores** ("N séries", total de séries do treino em
  `TreinoAndamento` e `DetalheTreino`): contam só séries principais.

### Histórico por exercício — `utils/evolucao.js` (`agruparSessoes`)

Hoje renumera todas as séries 1..n. Passa a renumerar só as principais e os
drops herdam o novo número da série-pai (mantendo `drop_ordem`). Exibição em
`HistoricoExercicio.jsx` e `DetalheTreino.jsx`:

```
1 · 20kg × 12
2 · 20kg × 10
  ↳ 15kg × 8
  ↳ 10kg × 8
```

`pesoMaximo`, recorde e gráfico não mudam (drop nunca é a carga máxima; se
for, conta normalmente — é uma carga real levantada).

## Decisões (minhas, para você conferir)

- Drop só na **última série principal** registrada: é quando ele acontece de
  fato (sem descanso), e evita um botão em cada linha.
- Drops **entram** no "Anterior" e na sugestão, comparando drop a drop com a
  vez anterior — mesma lógica série a série de hoje.
- Remover a série principal apaga os drops junto.
- Drop reinicia o timer de descanso.
- Contadores de séries ignoram drops (drop é parte da série, não uma série).

## Fica para quem implementar

- Texto/estilo exato do botão "+ Drop" e do `↳` (seguir os tokens de cor e
  tamanho já usados no card).
- Testes vitest para `utils/series.js` e para `agruparSessoes` com drops,
  incluindo série removida no meio (buraco na numeração) com drops.
