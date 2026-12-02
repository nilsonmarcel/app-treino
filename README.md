# Treino App

Aplicativo web (PWA) para registrar treinos de musculação e acompanhar evolução de carga.

## Stack

- **Front-end:** React + Vite
- **Estilização:** Tailwind CSS
- **Back-end / Banco de dados / Autenticação:** Supabase
- **Hospedagem:** Vercel
- **PWA:** vite-plugin-pwa

## Como rodar o projeto localmente

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Copie o arquivo de variáveis de ambiente e preencha com as chaves do seu projeto Supabase:
   ```bash
   cp .env.example .env
   ```
   Encontre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em:
   `supabase.com → seu projeto → Project Settings → API`

3. Rode o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

4. Acesse `http://localhost:5173`

## Estrutura de pastas

```
src/
├── assets/       → imagens, ícones, fontes
├── components/   → peças reutilizáveis de interface
│   ├── ui/        → genéricos (botões, inputs, cards)
│   └── treino/    → específicos do domínio de treino
├── pages/        → telas completas do app
├── hooks/        → lógica reutilizável (ex: useTreinos, useAuth)
├── services/     → toda comunicação com o Supabase
├── utils/        → funções auxiliares
└── routes/       → configuração de navegação
```

## Convenção de commits

Usamos commits semânticos:

- `feat:` nova funcionalidade
- `fix:` correção de bug
- `refactor:` melhoria de código sem mudar comportamento
- `docs:` documentação

## Status do projeto

- [x] Setup do projeto (React + Vite + Tailwind + Supabase + PWA)
- [x] Criação das tabelas no Supabase
- [x] Autenticação (login/cadastro)
- [x] Fluxo de registro de treino
- [x] Histórico de treinos
- [x] v1.1 Parte A — editar/remover série, trocar/remover exercício
- [x] v1.1 Parte B — recolher/expandir exercícios
- [x] Nome do treino e coluna "Anterior" série a série
- [x] Histórico e evolução por exercício (gráfico de carga máxima)
- [x] Timer de descanso entre séries (por exercício, com vibração e bipe)
- [x] Drop-set (etapas de drop dentro da série)
- [x] Bi-set (par de exercícios alternados, descanso depois do par)

🎉 **MVP + v1.1 (Treino Editável) completos!**
