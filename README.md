# estudios

Live demo: https://curriq-six.vercel.app

estudios shows department heads and career offices in Dhaka, Chattogram and Rajshahi which skills employers ask for, where the curriculum misses them, and whether graduates find work in their field.

Every person, employer, institution and job ad in this repository is synthetic demo data. estudios drafts proposals. Academic councils decide.

## Run it

```sh
npm install
npm run dev
```

The demo needs no login and no database. It loads its data into the browser (IndexedDB) on the first visit.

## Live AI

Set `AI_API_KEY` (a Claude API key) in the environment of the Vercel project and redeploy. Without a key the app uses its rule-based fallback and says so on screen. `AI_MODEL` changes the model. Never put a key in the code.

## Check it

```sh
npm run typecheck
npm test            # rules R1 to R8, agents, fallbacks, API
npm run build
npm run test:e2e    # every route and feature claim, needs Google Chrome
```

`BASE_URL=https://your-site npm run test:e2e` runs the same checks on the live site and writes the results shown on `/audit` and `/features`.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/lib/rules.ts` | Rules R1 to R8 as plain functions |
| `src/lib/agents` | The five agents, the harness and their schemas |
| `src/lib/repo.ts` | Every write, with role checks and audit rows |
| `src/data` | Synthetic data, made by `npm run seed` |
| `src/i18n/source` | English and Bangla text, built by `npm run i18n` |
| `api/ai.ts` | Server function that holds the key and calls Claude |

Decisions made while building are on the `/docs` page of the site.
