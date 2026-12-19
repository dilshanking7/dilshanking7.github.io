# DK7 Portfolio RAG AI

This is a small retrieval-augmented generation (RAG) assistant for Dilshan's public portfolio. It reads the portfolio's public knowledge files, finds the most relevant passages, and asks Workers AI to answer only from those passages.

## How it works

1. The browser widget posts the user's message to:
   `https://dk7-portfolio-ai.dropping-ai.workers.dev/chat`
2. The Worker loads these public sources:
   - `portfolio-ai-kb.txt` — short, curated answers
   - `llms-full.txt` — full portfolio knowledge file
   - `llms.txt` — portfolio map / summary
   - `ai-profile.json` — structured profile
3. It splits the text into chunks and scores them with BM25 (keyword retrieval), then reranks by term coverage and heading match.
4. It sends the top chunks plus a strict system prompt to Workers AI:
   `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
5. The model must answer only from the context. If the context lacks the answer, it says so instead of inventing facts.

No API key is needed in the browser. Workers AI is bound directly to the Worker.

## Try it

Open the portfolio and use the `Ask DK7 AI` launcher, or call the API:

```bash
curl -X POST https://dk7-portfolio-ai.dropping-ai.workers.dev/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"Who is Dilshan Ansari?","history":[]}'
```

Example answer style: grounded, concise, with a link or "not in my portfolio yet" when the context does not contain the fact.

## Use it for another content set

The same pattern works for any public content:

1. Put the source text in a file (Markdown, TXT, JSON converted to text).
2. Add its URL to `KB_SOURCES` in `dk7-portfolio-ai/src/index.js`, or to `SOURCES` in `portfolio/assets/portfolio-rag.js` for the client-side version.
3. Add a clear system prompt: answer only from the context, say when it is not covered, and avoid inventing facts.
4. Redeploy the Worker:
   ```bash
   cd dk7-portfolio-ai
   npx wrangler deploy
   ```

For a larger corpus or better semantic matching, add embeddings and a vector store (for example Cloudflare Vectors, pgvector or Qdrant). This version deliberately uses lightweight BM25 so it is free, fast and easy to deploy.

## Limits

- It only knows what is in the public knowledge files. Private chats, credentials and private personal data are never added.
- BM25 is keyword-based, not semantic search; for ambiguous or very large corpora, embeddings improve recall.
- The model can still make mistakes. Important prices, links and project status should be checked on the live pages.
- The Worker has no per-user authentication. Do not put private or sensitive data in its knowledge base.