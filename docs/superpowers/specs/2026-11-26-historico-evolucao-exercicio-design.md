# Histórico e evolução por exercício — design

## Intenção

Hoje, durante o treino, a coluna "Anterior" mostra só a **última** vez que o
exercício foi feito. O usuário quer ver **todas** as execuções passadas das
séries de um exercício, e acompanhar a evolução de carga ao longo do tempo
(objetivo central do app, segundo o README).

## Objetivos

- Uma tela por exercício com todas as sessões passadas, série a série
  (ex: `1 · 20kg × 12`, `2 · 22kg × 10`).
- Um gráfico simples de evolução no topo dessa tela.
- Acessível de dentro do treino em andamento (sem perder o treino) e fora dele.

## Não-objetivos

- Timer de descanso, "progressão automática", vídeo de execução (aparecem na
  imagem de referência, mas ficam para depois).
- Comparar exercícios entre si, metas, recordes pessoais com notificação.
- Mudanças no banco: tudo sai das tabelas atuais (`treinos`,
  `treino_exercicios`, `series`), já protegidas por RLS.

## Anti-objetivos

- Deixar o treino em andamento mais lento ou poluído: a entrada para o
  histórico é um botão discreto no card.
- Adicionar dependência pesada ao PWA só para um gráfico de linha.

## Abordagens consideradas

1. **Gráfico em SVG feito à mão** (escolhida) — zero dependência, bundle do
   PWA não cresce, visual 100% no tema do app. Custo: escrever ~80 linhas de
   escala/eixos.
2. **Biblioteca (Recharts/Chart.js)** — mais recursos (tooltip, zoom), mas
   ~100 KB a mais no bundle para um único gráfico de linha.
3. **Só lista, sem gráfico** — mais simples, mas não mostra tendência de
   relance, que é o que "evolução" pede.

Escolha da IA (usuário delegou "o que achar melhor"): abordagem 1.

## Design

### Dados — `exercicioService.buscarHistoricoCompleto(exercicioId)`

Uma consulta: `treino_exercicios` do exercício com `treinos!inner(id, data,
nome, finalizado)` e `series!inner(numero_serie, peso, repeticoes)`, apenas
treinos **finalizados**, ordenado por data decrescente. Retorna uma lista de
sessões `{ treinoId, data, nome, series: [...] }` com séries ordenadas por
número. Se o mesmo exercício aparecer duas vezes no mesmo treino, as séries
são agrupadas na mesma sessão.

### Métrica do gráfico

Um ponto por sessão = **maior peso usado no dia** (eixo Y, kg), datas no
eixo X, ordem cronológica. É a pergunta mais direta para "estou subindo
carga?". Abaixo do gráfico, três números: carga máxima de todas as sessões
(recorde), primeira carga máxima → última, e total de sessões.
Com 1 sessão só, mostra o ponto e a frase "Faça mais treinos para ver a
evolução".

### Tela — rota `/exercicio/:exercicioId` (`HistoricoExercicio.jsx`)

```
← Voltar
SUPINO RETO
Recorde 40kg · 12 sessões

[ gráfico de linha: carga máx por sessão ]

26/11 · Treino A
  1  30kg × 12
  2  35kg × 10
  3  40kg × 8
19/11
  1  30kg × 12
  ...
```

Cada sessão leva ao detalhe do treino (`/historico/:treinoId`).
Estado vazio: "Você ainda não registrou esse exercício."

### Pontos de entrada

- **Treino em andamento:** ícone/botão "Histórico" no cabeçalho do
  `CardExercicio`, ao lado de Trocar/Remover. Navega para a tela; o botão
  voltar retorna ao treino (dados já estão no banco).
- **Detalhe do treino:** nome do exercício vira link para a tela.
- **Home:** link "Evolução" → `/evolucao`, lista dos exercícios que o usuário
  já fez (com nº de sessões e última data), cada um abrindo a tela acima.

### Gráfico — `components/treino/GraficoEvolucao.jsx`

SVG responsivo (`viewBox`, largura 100%), linha + pontos na cor `acento`,
grade horizontal discreta com 3–4 rótulos de kg, rótulos de data só no
primeiro e último ponto. Toque num ponto mostra `data · peso` acima do
gráfico.

## Deixado para o builder

- Estilo exato dos componentes, seguindo o tema existente (`index.css`).
- Formatação de datas reutilizando `utils/formatarData.js`.
