# Real Estate AI Command Center — Demo

A working frontend demo of an AI-assisted brokerage operations hub: real-time dashboard, AI lead qualification, and AI listing copy generation. Built to show the **AI layer and UX** of a full brokerage system — the production architecture it plugs into is described below.

**Stack:** React 19 + Vite. No UI framework, no component library — all components and the chart are hand-rolled. No API keys live in this repo.

## What it does

**Dashboard** — KPI cards (active listings, pipeline value, lead volume, median response time), a lead-source breakdown, and a transaction pipeline view. Demo data, real layout.

**AI Lead Triage** — paste any raw inbound lead message (email, web form, text) and get back a structured qualification: a 0–100 score, an intent label, a two-sentence summary, a concrete next action, and a ready-to-send SMS reply draft. The prompt instructs the model to return strict JSON, which the UI parses and renders.

**Listing Writer** — structured property fields in, polished MLS-ready paragraph out. The same structured-data → document pattern extends to buyer agreements and listing paperwork, with a human-review step before anything is sent.

## Live AI with graceful fallback

Each AI feature attempts a live Claude API call first. If the runtime can't reach the API (e.g., running locally without a backend proxy), the app falls back to built-in sample responses and labels the result **Offline Demo Mode** instead of **Live AI Response** — the demo never silently breaks, and it never pretends a canned answer was live.

This pattern came out of a real lesson: an earlier demo of mine failed silently when its API proxy wasn't available in the viewing environment. Fail loudly or fall back honestly.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173. Locally you'll see Offline Demo Mode on the AI tabs — expected, since browser-side calls to the Anthropic API require a proxy that holds the key server-side. Shipping a small Express endpoint for that is the natural next step and keeps the key out of client code entirely.

## How this maps to production

This demo is deliberately a frontend. In a deployed brokerage system, the same flows run as webhooks rather than button clicks:

```
New lead (Zillow / website / referral)
        │
        ▼
CRM intake (GoHighLevel) ──► AI qualification (Claude) ──► score + SMS draft
        │                                                        │
        ▼                                                        ▼
Contact record updated ◄──── agent approves/edits reply ◄── review queue
        │
        ▼
Dashboard reporting (live CRM data, not demo data)
```

The patterns here are ones I've shipped before: an AI assistant on the Anthropic API with persistent per-user memory in PostgreSQL ([discord-ai-chatbot](https://github.com/vasquez98gaspar-ctrl/-discord-ai-chatbot)), and an n8n pipeline normalizing three vendors' data formats into a single schema across 1,000+ records ([n8n-automation-workflow](https://github.com/vasquez98gaspar-ctrl/n8n-automation-workflow)).

## Honest scope

This is a demo, not a CRM. There's no database, no auth, and the dashboard numbers are illustrative. What it demonstrates is the part most systems get wrong: the AI integration pattern (structured prompts, JSON contracts, human-in-the-loop review) and a UI that a non-technical agent would actually use.

---

Built by **Gaspar Vasquez** — [GitHub](https://github.com/vasquez98gaspar-ctrl)
