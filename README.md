# README Generator

Get a README for any GitHub repo in seconds. Writing a good README by hand is slow, and a bare repo page tells you little about what the project is or how active it is. README Generator reads the repo and does the work for you.

Paste a GitHub repository URL and get a ready-to-use README, an AI-written summary, the languages used, commit activity and recent commits. Download the README or copy it straight into your project. Nothing to install and no account needed.

📝 Generate yours → [<u>thefaraazansari.github.io/readme-generator</u>](https://thefaraazansari.github.io/readme-generator/)

<table>
  <tr>
    <td align="center">
      <img src="public/previews/dark-1-summary.png" alt="Repo URL, commit activity and AI summary" width="420"><br>
      🔗 Paste a repo · AI summary
    </td>
    <td width="40"></td>
    <td align="center">
      <img src="public/previews/dark-2-readme.png" alt="Generated README with repo facts and latest commits" width="420"><br>
      📝 Generated README · Facts · Commits
    </td>
  </tr>
</table>

## Link Previews

Share the live link and chat apps show a preview card built from the Open Graph tags in `index.html`, with `public/og-image-v4.png` as the image. These are mockups of how it looks on small and large screens.

<table>
  <tr>
    <td align="center">
      <img src="public/previews/share-whatsapp-mobile.png" alt="WhatsApp link preview on a phone" width="220"><br>
      💬 WhatsApp · Small screen
    </td>
    <td width="40"></td>
    <td align="center">
      <img src="public/previews/share-whatsapp-desktop.png" alt="WhatsApp link preview on a large screen" width="420"><br>
      💬 WhatsApp · Big screen
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="public/previews/share-teams-mobile.png" alt="Microsoft Teams link preview on a phone" width="220"><br>
      👥 Teams · Small screen
    </td>
    <td width="40"></td>
    <td align="center">
      <img src="public/previews/share-teams-desktop.png" alt="Microsoft Teams link preview on a large screen" width="420"><br>
      👥 Teams · Big screen
    </td>
  </tr>
</table>

## Tech Stack

![Stack](https://skillicons.dev/icons?i=react,ts,vite,tailwind,cloudflare)

| Role | Tech |
| --- | --- |
| UI | React 19, Tailwind CSS 4, react-markdown |
| AI | Gemini, called through a Cloudflare Worker (`worker/`) |
| Tooling | TypeScript, Vite, ESLint |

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

## AI Worker

The AI summary calls a small Cloudflare Worker in `worker/`. It forwards the prompt to Gemini so the API key never reaches the browser. It tries several models in turn and moves on when one is missing, rate limited or overloaded.

To run your own:

1. Set the key: `npx wrangler secret put GEMINI_API_KEY` (run it inside `worker/`).
2. Add your site's origin to `ALLOWED_ORIGINS` in `worker/wrangler.toml`.
3. Deploy with `npx wrangler deploy`.
4. Point the app at it by setting `VITE_AI_WORKER_URL` to the Worker URL before you build.

## Deployment

Every push to `main` runs the workflow in `.github/workflows/deploy.yml`. It has two jobs that run in order, and the second starts only if the first succeeds:

1. **Build.** Checks out the code, installs dependencies with `npm ci` on Node 22, runs `npm run build`, and uploads `dist/` as the Pages artifact.
2. **Deploy.** Publishes that artifact to GitHub Pages, which updates the live site.

A push that arrives while a run is in progress cancels it and takes its place.

One-time setup: in the repo go to Settings → Pages → Source and choose **GitHub Actions**.

---

<div align="center">⭐ Star the repo if README Generator saved you time · Made with ❤️ by Faraaz Ansari</div>
