# 0001 · Stack: Next.js + AI SDK, no agent framework

**Decision:** Next.js 16 + AI SDK 7 for model calls, tools and streaming. No LangChain / LangGraph / OpenAI Agents SDK.
**Why:** one TypeScript app, one deploy. AI SDK already gives tool loops (`stopWhen`), multi-provider support and streaming. A framework would add a second mental model for a single-agent tutor.
**Revisit when:** we need durable multi-hour workflows (then: Vercel Workflow) or several cooperating agents.
