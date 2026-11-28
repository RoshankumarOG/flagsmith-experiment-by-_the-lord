# Prompt-to-Experiment Studio

A Next.js (App Router) web app that lets you describe an experiment in plain English, generates a Flagsmith multivariate feature flag via Gemini AI, and provides ready-to-copy SDK snippets.

## Features
- **AI-generated experiment plan** - enter a goal, get a strict JSON payload.
- **Human-in-the-loop approval** - edit flag name, description, variant splits before provisioning.
- **Provisioning via Flagsmith Admin API** - creates the flag and variants.
- **Live status & kill-switch** - confirm creation and disable the flag on demand.
- Tailwind-CSS dark UI, minimal boilerplate, ready for Vercel deployment.

## Getting Started
```bash
git clone https://github.com/RoshankumarOG/flagsmith-experiment-by-_the-lord.git
cd flagsmith-experiment-by-_the-lord
npm install
cp .env.local.example .env.local
npm run dev
```

## Deploy to Vercel
```bash
npm i -g vercel
vercel login
vercel
```

## Author
**ROSHAN KUMAR** - creator of this hackathon entry for Flagsmith Toggle Wars Track 02.
