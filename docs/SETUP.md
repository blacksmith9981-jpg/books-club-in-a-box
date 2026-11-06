# Setup Guide

## Requirements
- Node.js 20+ and npm
- Git

## Start the frontend

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Environment variables

No credentials are required for the mock-data frontend. Later, copy `.env.example` to `.env` and enter your own Neon, session, Google Books, and image-hosting values. Never commit `.env`.

## Deployment

Deployment is intentionally deferred. Before Vercel/Neon setup, we will confirm the current free-tier limits and use only services that do not require a paid upgrade or card-dependent trial.
