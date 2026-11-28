# 🧪 Prompt-to-Experiment Studio

> **Flagsmith Toggle Wars Hackathon – Track 02: AI Agents & Feature Flags**
> Built by **ROSHAN KUMAR**

A full-stack Next.js (App Router) web app that turns a plain-English experiment description into a fully provisioned Flagsmith multivariate feature flag — in seconds.

---

## ✨ What It Does

1. **Describe** your experiment goal in plain English  
   _e.g. "A/B test a 3-field vs 6-field signup form for 50% of users"_

2. **AI Plans** – Gemini LLM generates a strict JSON experiment plan including:
   - `flag_name` (snake_case)
   - `description`
   - `variants` (with percentages summing to 100)
   - `target_environment`
   - `success_metric`
   - Ready-to-use React & Python SDK snippets

3. **Human Reviews** – Edit the flag name, description, variant splits in an interactive card. See the exact JSON payload before anything is sent.

4. **Approve & Provision** – One click creates the multivariate feature flag in Flagsmith via the Admin API.

5. **Kill Switch** – Disable the flag instantly with a single confirmed button click.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| AI | Google Gemini API (`@google/generative-ai`) |
| Feature Flags | Flagsmith Admin API |
| Styling | Tailwind CSS (dark developer UI) |
| Deployment | Vercel |

---

## 📁 Project Structure

```
├── app/
│   ├── api/
│   │   ├── plan/route.ts        # POST: Gemini LLM plan generation
│   │   ├── provision/route.ts   # POST: Flagsmith flag provisioning
│   │   └── toggle/route.ts      # POST: Kill-switch (disable flag)
│   ├── components/
│   │   ├── ExecutionPlanCard.tsx # Editable plan UI with JSON preview
│   │   └── StatusCard.tsx        # Post-provision result + SDK snippets
│   ├── lib/
│   │   ├── gemini.ts             # Gemini API wrapper
│   │   └── flagsmith.ts          # Flagsmith Admin API wrapper
│   ├── layout.tsx                # Global layout (dark mode + footer)
│   └── page.tsx                  # Main UI page
├── styles/globals.css            # Tailwind imports
├── .env.local.example            # Environment variable template
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 🚀 Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/RoshankumarOG/flagsmith-experiment-by-_the-lord.git
cd flagsmith-experiment-by-_the-lord
npm install
```

### 2. Configure Environment
```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
GEMINI_API_KEY=your-gemini-api-key
FLAGSMITH_API_TOKEN=your-flagsmith-admin-token
FLAGSMITH_PROJECT_ID=your-flagsmith-project-id
GEMINI_MODEL=gemini-1.5-pro
```

### 3. Run Locally
```bash
npm run dev
# Open http://localhost:3000
```

---

## ☁️ Deploy to Vercel

```bash
npm i -g vercel
vercel login
vercel
```

Or import directly at [vercel.com/new](https://vercel.com/new) and add the environment variables in **Project Settings → Environment Variables**.

---

## 🔑 Environment Variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API key |
| `FLAGSMITH_API_TOKEN` | Flagsmith Admin API token |
| `FLAGSMITH_PROJECT_ID` | Flagsmith project ID |
| `GEMINI_MODEL` | Gemini model name (default: `gemini-1.5-pro`) |

---

## 🛡️ Safety Features

- **Human-in-the-loop approval gate** — nothing is sent to Flagsmith until the user explicitly clicks "Approve & Provision"
- **Variant percentage validation** — UI enforces percentages sum to 100
- **Kill switch** — one-click flag disable via Flagsmith Admin API
- **Clear error handling** — missing API keys and duplicate flag names surface clear error messages

---

## 👤 Author

**ROSHAN KUMAR**  
                 - author and Team Leader and  Senior developer of the team
Built for the Flagsmith Toggle Wars Hackathon - (AI Agents & Feature Flags)
with tanish lather (Vice Team Leader and senior developer of the team) and ronit khurana (junior developer of the team)
---

## 📄 License

MIT
