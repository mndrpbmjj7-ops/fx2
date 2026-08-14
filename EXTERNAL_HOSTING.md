# External Hosting Handoff

This repository is an export of the AUD/USD Compass source application. It contains **no `.env` file or deployed credentials**. To verify the source after uploading it to GitHub, install dependencies with `pnpm install`, run `pnpm check`, build with `pnpm build`, and start the Node server with `pnpm start`.

| Area | What an external deployment requires |
| --- | --- |
| Database | A MySQL-compatible `DATABASE_URL` for saved lots and rate alerts. |
| Authentication | The template currently uses Manus OAuth. Replace the integration in `server/_core/oauth.ts` with your preferred external provider, or remove protected saving features. |
| Live market data | `server/routers/fx.ts` first calls Manus’s data service and then falls back to the public Frankfurter API’s ECB reference-rate history. The fallback works externally without credentials; for production-grade intraday pricing, replace or supplement it with your chosen licensed provider. |
| App icon | The production Manus app references a Manus storage URL. Host the generated Compass icon under your own static path and update `client/index.html` and `client/public/manifest.webmanifest` accordingly. |

> The app’s policy-date overlays are static, source-controlled data. Their source links are retained in `policy_marker_sources.md` and `global_policy_marker_sources.md` for audit and future updates.

The source is therefore **GitHub-ready**. The live-rate fallback requires no Manus credential, but authentication, the database, and the icon storage still need external equivalents. This is deliberate: it prevents any Manus credentials from being copied into the archive.
