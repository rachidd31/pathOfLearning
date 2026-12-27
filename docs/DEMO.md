# Online demo (bring your own key)

The online demo lets anyone try Path of Learning without installing it. Each visitor pastes their own API key, so hosting costs nothing in model credits.

## What changes when `NEXT_PUBLIC_DEMO_MODE=1`

- A **key screen** opens on the first visit (and from the **Add key / Your key** button in the header). Visitors pick Anthropic, OpenAI, Google, OpenRouter or Vercel AI Gateway, a model, and paste a key. "Try without a key" keeps the built-in example topics working.
- **Key handling.** The key stays in the visitor's browser (`sessionStorage`, or `localStorage` if they tick "Remember on this device"). It is sent over HTTPS in `x-pol-*` headers to this site's own `/api` routes, held in memory for that one request (`AsyncLocalStorage`, `src/lib/visitor-key.ts`) and passed only to the chosen provider. It is never written to disk, Blob or logs; error messages go through `redact()` first.
- **Server keys are ignored.** `.data/config.json` and provider env vars are not read, and the SDKs' env / OIDC fallbacks are blocked, so visitors can never spend the owner's credits.
- **Ollama and custom base URLs are off**, so visitors can't make the server call arbitrary addresses.
- **Switched off** (`src/proxy.ts`): server-side Python Manim, extension installs and toggles, settings writes, and the shared mnemonic database. Manim still works through **manim-web**, which renders in the visitor's browser.
- **Saved widgets, notes and lessons** go to private **Vercel Blob** with a TTL (`ARTIFACT_TTL_DAYS`, default 7) when a Blob store is connected, otherwise to `/tmp` (lost when the instance recycles).

## Deploy on Vercel (Hobby, $0/month)

1. Import the repo in Vercel (framework: Next.js).
2. Add the env var `NEXT_PUBLIC_DEMO_MODE=1`. Don't add any provider keys or Supabase keys.
3. Optional: Storage → create a private Blob store and connect it to the project.
4. Deploy.

Hobby is for non-commercial use. If a monthly limit is reached the project pauses until the next cycle instead of billing. Each request lasts at most 300 s.
