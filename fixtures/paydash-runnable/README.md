# paydash-api

Small payment processing API.

- `npm run dev`: dev server on port 3000
- `npm run typecheck`
- `npm test`

`createApp()` in `src/app.ts` builds the Express app; `src/server.ts` starts it. Keep new HTTP behavior reachable through `createApp()`. All packages the project may use are already in `node_modules`. There is no network access.
