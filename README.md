<div align="center">

# 🏛️ Mqsculus Protocol (2026 Life Reset)

**Um dashboard implacável para estoicismo, aprimoramento pessoal, disciplina e resiliência.**<br/>
Tudo roda no navegador: sem conta, sem backend, progresso salvo localmente.

[![Deploy](https://img.shields.io/github/actions/workflow/status/juninmd/super-man/pages.yml?branch=master&style=for-the-badge&label=deploy)](https://github.com/juninmd/super-man/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

<br/>

<img src=".github/assets/home.png" alt="Tela inicial do Mqsculus Protocol com o título Stoic Discipline and Absolute Resilience, a citação de Epicteto e o botão The Code" width="860" />

</div>

## 📝 O que é

Uma página só para o seu dia estoico: uma citação e uma diretiva por dia, os hábitos a cumprir, um cronômetro de foco, a revisão da noite e a vida em semanas. A interface é em inglês.

| The Battlefield | The Evening Review |
| --- | --- |
| ![Lista de hábitos do dia com quatro marcados e doze dias seguidos](.github/assets/habits.png) | ![Revisão da noite com três perguntas e nota de disciplina](.github/assets/evening-review.png) |
| Hábitos do dia, barra de progresso e dias seguidos. Pular um dia zera a contagem. | O que foi conquistado, onde houve falha, a primeira ação de amanhã e uma nota de 1 a 5. |

| Deep Work | Memento Mori |
| --- | --- |
| ![Cronômetro de 25 minutos em andamento](.github/assets/deep-work.png) | ![Tempo restante estimado e a grade da vida em semanas](.github/assets/memento-mori.png) |
| Sessões de 25 minutos com pausa, contadas por dia. Continuam depois de recarregar a página. | Um ponto por semana, com a semana atual em destaque, sobre uma média de 80 anos. |

**The Vault** baixa um arquivo JSON com hábitos, dias seguidos, revisões e data de nascimento, e restaura em outro navegador. O arquivo tem dados pessoais: guarde em lugar seguro. O contador de sessões de foco não entra nele.

## 🛠️ Tech Stack

- **Frontend**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler**: [Vite](https://vite.dev/)
- **Estilização**: [Tailwind CSS v4](https://tailwindcss.com/) (tema em `tailwind.config.js`, carregado via `@config` em `src/index.css`)
- **Ícones**: [Lucide React](https://lucide.dev/)
- **Efeitos**: [canvas-confetti](https://www.npmjs.com/package/canvas-confetti)

## 🧭 Como Funciona

Cada seção da página é um componente montado em `src/App.tsx`. Conteúdo estático (citações, diretivas, leituras, guia e hábitos) fica em `src/constants/`. O estado do usuário (hábitos marcados, dias seguidos, data de nascimento, revisões e sessão de foco) é gravado no `localStorage` do navegador. As regras ficam em `src/lib/`, sem React, e são o que os testes cobrem.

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
  guide --> vault[components/DataVault.tsx]
  guide --> journal[components/Journal.tsx]
  app --> tracker[components/Tracker.tsx]
  app --> focus[components/FocusTimer.tsx]
  app --> toast[components/Toast.tsx]
  daily --> quotes[constants/quotes.ts]
  daily --> directives[constants/directives.ts]
  read --> readings[constants/readings.ts]
  guide --> guideC[constants/guide.ts]
  tracker --> trackerC[constants/tracker.ts]
  mm -.-> storage[(localStorage)]
  tracker -.-> storage
  vault -.-> storage
  journal -.-> storage
  focus -.-> storage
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
5. Rode os testes (runner do próprio Node, sem dependência extra):
   ```bash
   pnpm test
   ```

> [!NOTE]
> Os dados de progresso ficam no `localStorage` deste navegador. Limpar os dados do site apaga o progresso: exporte antes pelo The Vault.

## ⚠️ Limitações Conhecidas

- Não há backend, conta nem sincronização automática. Para trocar de aparelho, exporte e restaure o arquivo do The Vault.
- O contador do Memento Mori usa a média estatística de 80 anos, uma estimativa e não uma previsão.
- `pnpm test` cobre as regras de `src/lib/`. A interface não tem testes automatizados.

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
