<div align="center">

<img src="public/favicon.svg" alt="" width="72">

# README Generator

**Paste a GitHub repo URL. Get a ready-to-use README and an AI summary in seconds.**

[![Deploy](https://github.com/thefaraazansari/readme-generator/actions/workflows/deploy.yml/badge.svg)](https://github.com/thefaraazansari/readme-generator/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vitest](https://img.shields.io/badge/Vitest-5-6e9f18?logo=vitest&logoColor=white)](https://vitest.dev)
[![ESLint](https://img.shields.io/badge/ESLint-10-4b32c3?logo=eslint&logoColor=white)](https://eslint.org)

### [🚀 Live Demo](https://thefaraazansari.github.io/readme-generator/)

<img src="docs/previews/demo.gif" alt="Entering a repo URL, generating, and reading the AI summary and README" width="800">

</div>

Writing a good README by hand is slow, and a bare repo page tells you little about what the project is or how active it is. README Generator reads the repo and does the work for you. Nothing to install and no account needed.

## Features

- 📝 **Instant README** built from the repo, ready to edit, copy or download
- ✨ **AI summary**, plus an AI-written README on request
- 📊 **Repo insights**: languages, a year of commit activity and recent commits
- 🔒 **Private repos** with your own GitHub token; their code is never sent to AI
- ⚡ **Browser caching** to save API calls on repeat visits
- 🌗 **Light and dark themes**

<table>
  <tr>
    <td align="center">
      <img src="docs/previews/dark-1-summary.png" alt="Repo URL form with file tray, commit activity and AI summary" width="420"><br>
      🔗 Paste a repo · AI summary
    </td>
    <td width="40"></td>
    <td align="center">
      <img src="docs/previews/dark-2-readme.png" alt="Generated README with repo facts and latest commits" width="420"><br>
      📝 Generated README · Facts · Commits
    </td>
  </tr>
</table>

## Tech Stack

![Stack](https://skillicons.dev/icons?i=react,ts,vite,tailwind,cloudflare)

| Role | Tech |
| --- | --- |
| UI | React 19, Tailwind CSS 4, react-markdown |
| Illustration | Interactive file tray (wide screens), drawn with the [Hairline](https://lucasmarkes.com/lab/hairline) engine (`src/components/hairline/`) |
| AI | Gemini, called through a Cloudflare Worker (`worker/`) |
| Tooling | TypeScript, Vite, ESLint |

## How It Works

From pasting a repo to reading the result.

```mermaid
flowchart TD
    url([Enter a GitHub repo URL]) --> cache{"Saved in localStorage<br/>and still fresh?"}
    cache -- Yes --> saved[Use the saved data]
    cache -- No --> github["Call the GitHub API<br/>repo info, languages, files, commits"]
    github -- save --> saved
    saved --> page[Show the README, stats and commits]
    page --> aicache{Saved AI answer?}
    aicache -- Yes --> out([Show the AI summary or README])
    aicache -- No --> key{Own Gemini key?}
    key -- Yes --> gemini[Gemini API]
    key -- No --> worker[Cloudflare Worker] --> gemini
    gemini -- save --> out
```

The AI summary starts by itself; the AI README is written on request. Private repos are never cached or sent to AI.

What is saved in the browser:

| Saved in `localStorage` | Kept for | Effect |
| --- | --- | --- |
| Last result (README, commits, activity) | 7 days, last repo only | A reload shows it immediately |
| GitHub API answers | 1 hour | The same request is not sent to GitHub again |
| AI summary and AI README | Until the description, topics, license, languages or file list change; up to 20 repos | No repeat AI request |

## Quick Start

1. Clone the repo and enter it:

```sh
git clone https://github.com/thefaraazansari/readme-generator.git
cd readme-generator
```

2. Install dependencies:

```sh
npm install
```

3. Start the dev server:

```sh
npm run dev
```

4. Open the local URL Vite prints, usually http://localhost:5173.

| Command           | What it does                      |
| ----------------- | --------------------------------- |
| `npm run dev`     | Start the dev server              |
| `npm run build`   | Type-check and build into `dist/` |
| `npm run preview` | Serve the production build        |
| `npm run lint`    | Lint the code (ESLint)            |
| `npm test`        | Run the tests (Vitest)            |

## AI Worker

The AI summary calls a small Cloudflare Worker in `worker/`. It forwards the prompt to Gemini so the API key never reaches the browser. It tries several models in turn and moves on when one is missing, rate limited or overloaded.

To run your own:

1. Set the key: `npx wrangler secret put GEMINI_API_KEY` (run it inside `worker/`).
2. Add your site's origin to `ALLOWED_ORIGINS` in `worker/wrangler.toml`.
3. Deploy with `npx wrangler deploy` (Wrangler 4.36 or later). Each address is limited to 10 requests a minute; change this under `[[ratelimits]]` in `worker/wrangler.toml`.
4. Point the app at it by setting `VITE_AI_WORKER_URL` to the Worker URL before you build.

## Deployment

Every push to `main` runs the workflow in `.github/workflows/deploy.yml`. It has two jobs that run in order, and the second starts only if the first succeeds:

1. **Build.** Checks out the code, installs dependencies with `npm ci` on Node 22, runs `npm run build`, and uploads `dist/` as the Pages artifact.
2. **Deploy.** Publishes that artifact to GitHub Pages, which updates the live site.

A push that arrives while a run is in progress cancels it and takes its place.

One-time setup: in the repo go to Settings → Pages → Source and choose **GitHub Actions**.

## License

[MIT](LICENSE) © 2026 Faraaz Ansari

---

<div align="center">⭐ Star the repo if README Generator saved you time · Made with ❤️ by Faraaz Ansari</div>
