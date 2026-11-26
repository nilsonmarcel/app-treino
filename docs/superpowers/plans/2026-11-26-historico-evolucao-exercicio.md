# Histórico e evolução por exercício — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tela por exercício com todas as execuções passadas (série a série) e um gráfico SVG de carga máxima por sessão, acessível do treino, do detalhe e da Home.

**Architecture:** Lógica pura (agrupar linhas do Supabase em sessões, resumo, escala do gráfico) em `src/utils/evolucao.js`, coberta por Vitest. Serviços finos em `exercicioService.js` fazem uma consulta cada e delegam para os utilitários. Páginas/componentes React consomem isso.

**Tech Stack:** React 19, React Router 7, Supabase JS, Tailwind 4, Vitest (novo, dev).

**Spec:** `docs/superpowers/specs/2026-11-26-historico-evolucao-exercicio-design.md`

## Global Constraints

- Nenhuma mudança de banco; só tabelas `treinos`, `treino_exercicios`, `series`, `exercicios`.
- Só treinos com `finalizado = true` entram no histórico/gráfico.
- Gráfico sem biblioteca: SVG próprio. Única dependência nova: `vitest` (devDependency).
- Ponto do gráfico = maior `peso` da sessão; ordem cronológica.
- Textos em português, cores do tema (`acento`, `superficie`, `borda`, `texto-secundario`).

## Review Focus

- Exercício com uma única sessão → gráfico mostra um ponto + "Faça mais treinos para ver a evolução" (sem divisão por zero na escala X). Teste em Task 1.
- Todas as sessões com o mesmo peso máximo → escala Y não pode ter faixa zero (NaN). Teste em Task 1.
- Mesmo exercício duas vezes no mesmo treino → uma sessão só, séries das duas entradas juntas e ordenadas. Teste em Task 1.
- Peso vem do Supabase como string em `numeric` → converter para Number antes de comparar. Teste em Task 1.
- Navegar ao histórico no meio do treino e voltar → treino em andamento recarrega intacto (verificação manual, Task 3).

---

### Task 1: Lógica pura + Vitest

**Files:**
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)
- Create: `src/utils/evolucao.js`
- Test: `src/utils/evolucao.test.js`

**Interfaces:**
- Produces:
  - `agruparSessoes(linhas) -> Sessao[]` — `linhas` = retorno do Supabase `[{ treinos: { id, data, nome }, series: [{ numero_serie, peso, repeticoes }] }]`. `Sessao = { treinoId, data, nome, series, pesoMaximo }`, `series` ordenadas por `numero_serie`, `peso` como Number, sessões em ordem **decrescente** de data.
  - `resumoEvolucao(sessoes) -> { recorde, primeiraCarga, ultimaCarga, totalSessoes } | null` (null se vazio).
  - `escalarPontos(sessoes, largura, altura, margem) -> { pontos: [{ x, y, sessao }], min, max }` — pontos em ordem **crescente** de data; com 1 ponto, x no centro; com min === max, faixa expandida para ±1 kg.
  - `resumirExerciciosFeitos(linhas) -> [{ exercicioId, nome, totalSessoes, ultimaData }]` — `linhas` = `[{ exercicios: { id, nome }, treinos: { id, data } }]`, ordenado por `ultimaData` decrescente; sessões contadas por `treinos.id` distinto.

- [ ] **Step 1:** `npm i -D vitest` e adicionar script `test`.
- [ ] **Step 2: Testes que falham** em `src/utils/evolucao.test.js`:
  - `agruparSessoes` junta duas linhas com mesmo `treinos.id` em uma sessão com séries `[1,2,3]` ordenadas; converte `peso: "22.50"` → `22.5`; `pesoMaximo` correto; mais recente primeiro.
  - `resumoEvolucao([])` → `null`; com sessões de máximos 30, 35, 40 (cronológico) → `{ recorde: 40, primeiraCarga: 30, ultimaCarga: 40, totalSessoes: 3 }`.
  - `escalarPontos` com 1 sessão → `pontos[0].x === largura / 2`, todos números finitos.
  - `escalarPontos` com dois pesos iguais → `max - min === 2`, `y` finito; ponto mais antigo tem menor `x`.
  - `resumirExerciciosFeitos` conta 2 sessões para 3 linhas de 2 treinos distintos.
- [ ] **Step 3:** `npm test` → FAIL (módulo não existe).
- [ ] **Step 4:** Implementar `src/utils/evolucao.js`.
- [ ] **Step 5:** `npm test` → todos PASS.
- [ ] **Step 6:** Commit `feat: utilitários de histórico/evolução por exercício + vitest`.

### Task 2: Serviços

**Files:** Modify `src/services/exercicioService.js`

**Interfaces:**
- Consumes: `agruparSessoes`, `resumirExerciciosFeitos` (Task 1).
- Produces:
  - `buscarHistoricoCompleto(exercicioId) -> Promise<Sessao[]>` — `treino_exercicios.select('treinos!inner(id, data, nome, finalizado), series!inner(numero_serie, peso, repeticoes)').eq('exercicio_id', exercicioId).eq('treinos.finalizado', true)`.
  - `buscarExercicio(exercicioId) -> Promise<{ id, nome }>`.
  - `listarExerciciosComHistorico() -> Promise<ReturnType<resumirExerciciosFeitos>>` — `treino_exercicios.select('exercicios(id, nome), treinos!inner(id, data, finalizado), series!inner(id)').eq('treinos.finalizado', true)`.

- [ ] **Step 1:** Implementar as três funções (erro do Supabase → `throw`).
- [ ] **Step 2:** `npm run build` → sucesso. Commit `feat: serviços de histórico completo por exercício`.

### Task 3: Tela `HistoricoExercicio` + gráfico + entradas

**Files:**
- Create: `src/components/treino/GraficoEvolucao.jsx` — props `{ sessoes }`; usa `escalarPontos(sessoes, 320, 160, 24)`; SVG com `viewBox="0 0 320 160"`, `width="100%"`; linha + círculos `acento`; 3 linhas de grade com rótulos kg; datas do primeiro/último ponto; toque num ponto define selecionado e mostra `formatarData(data) · {pesoMaximo}kg` acima. Com 1 sessão, texto "Faça mais treinos para ver a evolução".
- Create: `src/pages/HistoricoExercicio.jsx` — rota `/exercicio/:exercicioId`; botão `← Voltar` (`navigate(-1)`); título = nome; subtítulo `Recorde {recorde}kg · {n} sessões`; gráfico; lista de sessões (`formatarData` + ` · nome` se houver; linhas `numero  peso kg × reps`), cada sessão clicável para `/historico/:treinoId`. Vazio: "Você ainda não registrou esse exercício."
- Create: `src/pages/Evolucao.jsx` — rota `/evolucao`; lista de `listarExerciciosComHistorico()` (nome, `{n} sessões · {formatarData(ultimaData)}`), clique → `/exercicio/:id`. Vazio: "Finalize um treino para começar a ver sua evolução."
- Modify: `src/App.jsx` — duas rotas novas dentro de `RotaProtegida`.
- Modify: `src/components/treino/CardExercicio.jsx` — botão "Histórico" antes de "Trocar", `navigate(`/exercicio/${treinoExercicio.exercicios.id}`)`.
- Modify: `src/pages/DetalheTreino.jsx` — nome do exercício vira botão para `/exercicio/:id`.
- Modify: `src/pages/Home.jsx` — link "Evolução" abaixo de "Ver histórico", mesmo estilo.

- [ ] **Step 1:** Implementar arquivos acima.
- [ ] **Step 2:** `npm test && npm run build` → sucesso.
- [ ] **Step 3:** Verificação manual (`npm run dev`, logado): Home → Evolução → exercício mostra gráfico e sessões; no treino em andamento, "Histórico" → voltar mantém o treino; detalhe → nome do exercício abre a tela.
- [ ] **Step 4:** Atualizar checklist do README (`[x] Histórico e evolução por exercício`). Commit `feat: tela de histórico e evolução por exercício`.
