[![Deploy to GitHub Pages](https://github.com/spidey077/repoready/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/spidey077/repoready/actions/workflows/deploy.yml)

**Live demo:** [https://spidey077.github.io/repoready/](https://spidey077.github.io/repoready/)

# RepoReady

## Description

RepoReady is a browser-based readiness auditor for public GitHub repositories. It scores a project against a hackathon rubric and produces an actionable, points-ranked fix list.

## Problem statement

Hackathon submissions are often judged on more than a working demo. Missing licenses, thin documentation, exposed credentials, and unclear collaboration can make an otherwise strong project harder to evaluate.

## Solution and features

RepoReady audits a **public GitHub repository** against a 100-point readiness rubric. It checks license eligibility, public access, README quality, committed secret patterns, collaboration signals, and meaningful project files, then ranks actionable fixes by potential points gained.

Features:

- Parallel checks and an animated score out of 100.
- Pass/warn/fail checklists grouped by eligibility, documentation, security, collaboration, and functionality.
- Prioritized remediation list and Markdown report export.
- An offline sample report for demos.
- Optional GitHub token held in memory only; no backend, database, token storage, or token logging.
- Public GitHub REST API and `raw.githubusercontent.com` requests from the browser; credential matches are masked.
- Four core GitHub API requests per standard audit; shared tree data is reused across checks. GitHub's unauthenticated rate limit still applies.
- Deterministic, rule-based checks only; RepoReady does not call AI services.

## Tech Stack

- Vite
- React (JavaScript)
- Tailwind CSS
- Vitest
- GitHub REST API and raw GitHub file content

## Architecture

```mermaid
flowchart TD
    A[Repo URL and optional in-memory token] --> B[React app]
    B --> C[GitHub REST helper]
    C --> D[License check]
    C --> E[README check]
    C --> F[Secret safety check]
    C --> G[Team check]
    C --> H[Functionality check]
    F --> I[raw.githubusercontent.com]
    D --> J[Score and fix list]
    E --> J
    F --> J
    G --> J
    H --> J
```

## Setup Instructions

Requirements: Node.js 20 or newer.

```bash
npm ci
npm run dev
```

Run the production build and unit tests:

```bash
npm test --if-present
npm run build
```

To deploy on GitHub Pages, push to the `main` branch and enable GitHub Actions as the Pages source. The workflow builds the app and deploys `dist`. Vite is configured with a relative base path for project pages.

## Demo

Live link: (placeholder — add the deployed GitHub Pages URL).

Screenshots:

- Landing page: `docs/screenshots/landing-page.png` (placeholder)
- Audit results: `docs/screenshots/audit-results.png` (placeholder)

Demo video: (placeholder — add a recording link).

Try the built-in offline sample report from the landing screen.

## Team Contributions

| Contributor | Contribution |
|---|---|
| Imdadullah (@spidey077) | Idea, design, development, testing, deployment |

## License

This project is released under the MIT License. See [LICENSE](./LICENSE).

## Acknowledgements

- [GitHub REST API](https://docs.github.com/en/rest)
- [Choose a License](https://choosealicense.com/)
- The hackathon communities building open, collaborative projects

## Built with Kiro

Kiro note: (placeholder — describe how Kiro supported the project).

AWS note: (placeholder — add deployment or AWS-related details if applicable).

## Author

[Imdadullah (@spidey077)](https://github.com/spidey077) · [Portfolio](https://www.imdadullah.me)
