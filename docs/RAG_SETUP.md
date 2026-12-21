# RAG Setup Guide (FoodApp Backend)

This guide covers manual setup for AI suggestions and semantic plan search.

## Prerequisites

- Backend running on port **3000**
- MongoDB Atlas cluster (vector search requires Atlas M10+ or free tier with vector search enabled)
- [Ollama](https://ollama.com/) installed locally

---

## 1. Install Ollama models

```bash
ollama pull nomic-embed-text
ollama pull llama3.1
ollama serve
```

Verify: open `http://127.0.0.1:11434/api/tags` — both models should appear.

Optional settings in local `.env` or the API host environment:

```
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_EMBED_MODEL=nomic-embed-text
OLLAMA_CHAT_MODEL=llama3.1
```

---

## 2. Create MongoDB Vector Index (Atlas UI)

1. Open **MongoDB Atlas** → your cluster → **Search** (or Atlas Search / Vector Search)
2. Create a **Vector Search** index on database used by `DB_LINK`
3. Settings:

| Field | Value |
|-------|-------|
| Collection | `rag_documents` |
| Index name | `rag_embedding_index` |
| Field path | `embedding` |
| Dimensions | **768** (nomic-embed-text) |
| Similarity | **cosine** |

Example index definition (JSON):

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    }
  ]
}
```

If your index name differs, set:

```
VECTOR_INDEX_NAME=your_index_name
```

---

## 3. Prepare a demo administrator

Use a disposable local database with synthetic plans. Set the API's private admin seeding variables as described in [the deployment guide](DEPLOY.md). Keep account details out of issue reports.

## 4. Index the demo catalog

Sign in with the local admin account. Open the client's `/admin/rag` route and use its reindex action. The API route is `POST /api/v1/suggest/reindex`. It requires an administrator session and the CSRF header for the write. Review the target database before reindexing. Embeddings are stored in `rag_documents`.

---

## 5. Verify health

```bash
curl http://localhost:3000/api/v1/suggest/health
```

Or from the API repository root:

```bash
npm run check-rag
```

Expected when ready:

```json
{
  "ollama": { "reachable": true, "embedModelAvailable": true, "chatModelAvailable": true },
  "vectorIndexReady": true,
  "docCount": 10,
  "ragReady": true
}
```

---

## 6. API endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/v1/suggest/health` | No login required | Diagnostics |
| POST | `/api/v1/suggest/query` | CSRF check applies | RAG chat suggestions |
| POST | `/api/v1/suggest/reindex` | Admin | Rebuild embeddings |
| GET | `/api/v1/plan/semantic-search?q=...` | No login required | Plan-only vector search |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `501` vector search | Create Atlas vector index (step 2) |
| `503` Ollama | Run `ollama serve` and pull models |
| `403` on reindex | Confirm the administrator session and CSRF header |
| Empty semantic results | Run reindex after index is created |
| `docCount: 0` | Admin reindex required |

Server logs `[RAG] Not fully ready` on startup if something is missing — non-blocking.
