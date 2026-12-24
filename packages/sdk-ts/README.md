# NILE TypeScript SDK

`@nile/sdk` is a dependency-free fetch client for the NILE demo API. It targets TypeScript and Node.js 20.11 or newer.

```ts
import { NileClient } from '@nile/sdk';

const nile = new NileClient({ baseUrl: 'http://localhost:3000' });
const result = await nile.search({
  query: 'Open-source vector databases with local-first support',
  mode: 'auto',
  budgetMs: 800,
  numResults: 5,
  contents: { highlights: true, text: true, maxTokens: 900 },
  zdr: true,
});
console.log(result.results[0]?.highlights, result.costUsd);
```

An API key is optional. If supplied, the client sends `Authorization: Bearer <key>`. The client also supports contents, extractive answers, decisions, websets, monitor previews, usage, and API-key lifecycle methods.

Build with `pnpm --filter @nile/sdk build`. No paid provider or metered runtime dependency is added.
