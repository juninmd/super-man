<div align="center">

# 🏛️ Mqsculus Protocol (2026 Life Reset)

**Um dashboard implacável para estoicismo, aprimoramento pessoal, disciplina e resiliência.**<br/>
Tudo roda no navegador: sem conta, sem backend, progresso salvo localmente.

[![Deployment Status](https://img.shields.io/badge/ArgoCD-Synced-success?style=for-the-badge&logo=argocd)](https://argocd.antonio-code.duckdns.org)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

<br/>

<img src=".github/assets/home.png" alt="Tela inicial do Mqsculus Protocol com o título Stoic Discipline and Absolute Resilience, a citação de Epicteto e o botão The Code" width="860" />

</div>

## 📝 Descrição

O **Mqsculus Protocol** é um painel de controle de alta performance desenvolvido com React e Vite, com foco total em **estoicismo, aprimoramento pessoal, construção de disciplina e força mental e física**.

O aplicativo rejeita o caminho fácil e incentiva o usuário a ser mais disciplinado, forte e resiliente através de princípios como *Amor Fati*, *Memento Mori* e *Premeditatio Malorum*. Ele oferece visualizações dinâmicas e acompanhamento de rotinas focadas em forjar uma mente inabalável.

## 🛠️ Tech Stack

- **Frontend**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler**: [Vite](https://vite.dev/)
- **Estilização**: [Tailwind CSS v4](https://tailwindcss.com/) (tema em `tailwind.config.js`, carregado via `@config` em `src/index.css`)
- **Ícones**: [Lucide React](https://lucide.dev/)
- **Efeitos**: [canvas-confetti](https://www.npmjs.com/package/canvas-confetti)

## 🧭 Como Funciona

Cada seção da página é um componente montado em `src/App.tsx`. Conteúdo estático (citações, diretivas, leituras, guia e hábitos) fica em `src/constants/`. O estado do usuário (data, hábitos marcados, streak, Memento Mori, revisões noturnas e backup local) é gravado no `localStorage` do navegador.

A seção **The Evening Review** (`Journal`) registra uma revisão estoica por dia — o que foi conquistado, onde houve falha, a primeira ação de amanhã e uma nota de disciplina de 1 a 5 — com histórico recente, média de disciplina e inclusão no backup JSON do The Vault.

```mermaid
flowchart TD
  main[src/main.tsx] --> app[src/App.tsx]
  app --> hero[components/Hero.tsx]
  app --> daily[components/DailyStoic.tsx]
  app --> diag[components/Diagnosis.tsx]
  app --> mm[components/MementoMori.tsx]
  app --> persp[components/Perspective.tsx]
  app --> read[components/Readings.tsx]
  app --> guide[components/Guide.tsx]
  app --> tracker[components/Tracker.tsx]
  app --> toast[components/Toast.tsx]
  daily --> quotes[constants/quotes.ts]
  daily --> directives[constants/directives.ts]
  read --> readings[constants/readings.ts]
  guide --> guideC[constants/guide.ts]
  tracker --> trackerC[constants/tracker.ts]
  mm -.-> storage[(localStorage)]
  tracker -.-> storage
```

## 🚀 Como Rodar Localmente

Pré-requisitos: Node.js 22 (versão usada no CI/Pages) e pnpm 8.14.3 (campo `packageManager` do `package.json`).

1. Clone o repositório:
   ```bash
   git clone https://github.com/juninmd/super-man.git
   ```
2. Instale as dependências:
   ```bash
   pnpm install
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   pnpm run dev      # Vite em modo dev, com hot reload
   ```
4. Gere o build de produção e visualize-o:
   ```bash
   pnpm run build    # tsc + vite build, saída em dist/
   pnpm run preview  # serve o dist/ gerado pelo build
   ```

> [!NOTE]
> Os dados de progresso ficam no `localStorage` deste navegador. Limpar os dados do site apaga o progresso.

## ⚠️ Limitações Conhecidas

- Não há backend, conta nem sincronização entre dispositivos ou navegadores.
- O contador do Memento Mori usa a média estatística de 80 anos, uma estimativa e não uma previsão.
- `pnpm test` roda os testes do cálculo do Memento Mori com o runner do próprio Node (22.18 ou mais novo). A interface não tem testes automatizados.

## 📦 Deployment

O deploy para **GitHub Pages** é definido em `.github/workflows/pages.yml`: a cada push em `master` (ou disparo manual), o workflow instala as dependências com `pnpm install --frozen-lockfile`, compila com `vite build --base=/super-man/` e publica `dist/` usando `actions/deploy-pages`.

- **URL de Produção**: [https://super-man.antonio-code.duckdns.org](https://super-man.antonio-code.duckdns.org)

## 🔐 Guardrails de CI e Segurança

Todos os guardrails reutilizam os workflows do [`juninmd/base-actions`](https://github.com/juninmd/base-actions) fixados em `@main`:

- **Validate** (`.github/workflows/validate.yml`) — `reusable-validate.yml@main` em `pull_request` e `push` para `main`/`master`: instala dependências, roda build e auditoria de dependências, além da varredura de segredos no intervalo do PR.
- **Security Scan** (`.github/workflows/security.yml`) — `reusable-security-scan.yml@main` em `push`, `pull_request` e `workflow_dispatch`: Gitleaks + TruffleHog no histórico git.
- **SAST** (`.github/workflows/sast.yml`) — `reusable-sast.yml@main` em `push`, `pull_request` e `workflow_dispatch`: TruffleHog, Trivy, Semgrep (modo relatório, `fail-semgrep: false`) e zizmor.
- **Comments Scan** (`.github/workflows/comments-scan.yml`) — `reusable-comments-scan.yml@main` em `issue_comment`, `issues`, `pull_request_review`, `pull_request_review_comment` e `workflow_dispatch`: procura segredos em issues, PRs, reviews e comentários. É orientado a eventos, sem `schedule`/cron.
- **Release Drafter** (`.github/workflows/release-drafter.yml`) — `reusable-release-drafter.yml@main` em `push` para `main`/`master` e `pull_request_target` para autolabels; a configuração de categorias fica em `.github/release-drafter.yml`.
- **Deploy to GitHub Pages** (`.github/workflows/pages.yml`) — build com `vite build --base=/super-man/` e publicação via GitHub Pages.

Higiene aplicada em todos os workflows: `permissions` explícito de menor privilégio, `concurrency` nos fluxos de PR, `timeout-minutes` nos jobs com runner próprio e actions de terceiros fixadas por SHA completo de 40 caracteres (os workflows internos do `juninmd/base-actions` permanecem em `@main`).

## 📄 Licença

MIT — veja [LICENSE](LICENSE).
