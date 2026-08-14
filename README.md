# AUD/USD Compass — Netlify Stage 1

AUD/USD Compass is a mobile-first personal reference tool for USD/AUD conversions, historical context, scenario modelling, and conversion-basis guidance.

## What Stage 1 includes

- A public, browser-side AUD/USD daily reference-rate feed via Frankfurter.
- Live USD→AUD and AUD→USD reference conversions.
- A first-page conversion-basis tool: enter USD sent, USD fee, and AUD received, then compare the all-in basis with the current reference rate.
- Plain-English reference-rate guidance: **consider AUD→USD**, **consider USD→AUD**, or **no clear edge**.
- Browser-local saved conversion lots. No account, database, server, or secret is required.
- Historical AUD/USD and USD/AUD charts with independently toggleable RBA, Fed, ECB, and Bank of Japan decision markers.
- Bear/base/bull scenario modelling and USD-paycheck sensitivity.

> This tool uses indicative public reference rates. It does not supply an executable transfer rate, a price prediction, financial advice, tax advice, or a guarantee of outcome. Check provider fees and spreads before moving money.

## Deploy to Netlify

1. Upload or push this repository to GitHub.
2. In Netlify, select **Add new project → Import an existing project** and select the repository.
3. Use these settings. They are also included in `netlify.toml`.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank |
| Build command | `pnpm build` |
| Publish directory | `dist/public` |
| Node version | `22` |

4. Deploy. No environment variables are required for Stage 1.
5. On iPhone, open the deployed site in Safari and choose **Share → Add to Home Screen**.

## Local development

```bash
pnpm install
pnpm test
pnpm check
pnpm build
pnpm dev
```

## Data source

The app fetches daily AUD/USD public reference data from the Frankfurter API. The service documents historical and latest data access without an API key. For a paid, intraday, executable, or licensed forecast data feed, use a dedicated provider and keep its key in a server-side function—not in the browser.

## Privacy and persistence

Stage 1 keeps saved conversion lots in the browser’s local storage. Clearing browser data, changing devices, or using private mode can remove them. A future private sync stage can add authentication and a database.

## Important files

| Path | Purpose |
| --- | --- |
| `netlify.toml` | Netlify static-build and SPA rewrite configuration |
| `client/src/pages/Home.tsx` | Mobile application interface and client-side persistence |
| `client/src/lib/stage1Market.ts` | Public AUD/USD reference-rate fetcher |
| `shared/fx.ts` | Testable conversion and conversion-basis decision logic |
| `shared/fx.test.ts` | Calculation and guidance tests |
