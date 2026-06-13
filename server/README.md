# Multimodal RAG Server

Ingests content from **URLs, PDFs, and Images** → embeds into Pinecone → retrieves relevant chunks → answers questions via LLM.

---

## Quick Start

```bash
npm install
# Edit .env with your API keys (see below)
npm run level001   # Embed documents
npm run level002   # Ask a question
```

---

## Pipeline 1: Embeddings (`npm run level001`)

**File:** `src/level01/embeddings-pipeline.js`

Takes a file or URL, extracts text, chunks it, embeds it, and stores in Pinecone.

### Supported Inputs

| Type | How it works |
|------|-------------|
| **URL** | Scrapes web page text via `CheerioWebBaseLoader` |
| **PDF** (`.pdf`) | Extracts text page-by-page via `PDFLoader` |
| **Image** (`.png`, `.jpg`, `.jpeg`, `.webp`) | Sends image to OpenRouter LLM → gets text description → embeds that |

### Where to put files

Place PDFs/images in `server/data/` folder (already created).

### How to run

Edit the file path in `src/level01/embeddings-pipeline.js`:

```js
await processDocument("data/your-file.pdf");
```

Then:

```bash
npm run level001
```

### What happens step-by-step

```
Input → Extract Text → Filter invalid content → Split into chunks (2000 chars, 400 overlap)
→ Generate embeddings (Cohere embed-english-v3.0) → Store in Pinecone
```

---

## Pipeline 2: Retrieval (`npm run level002`)

**File:** `src/level01/retrieval-pipeline.js`

Takes a question, finds relevant chunks from Pinecone, and generates an answer using Groq LLM.

### How to run

Edit the query in `src/level01/retrieval-pipeline.js`:

```js
const query = "Your question here";
```

Then:

```bash
npm run level002
```

### What happens step-by-step

```
Query → LLM rewrites it into 1+ search queries → Vector search in Pinecone (top 3 per query)
→ Deduplicate chunks → Assemble context → LLM generates answer (grounded in context)
```

Answers are labeled: **From context:** / **General knowledge:**

---

## Project Structure

```
server/
├── .env
├── data/                          ← Put your PDFs & images here
├── src/
│   ├── db/pinecone.js             → Pinecone + Cohere embeddings
│   ├── services/imageToText.service.js → Image → text via OpenRouter
│   ├── utils/isValidEmbedding.js  → Filters CAPTCHA/empty pages
│   └── level01/
│       ├── embeddings-pipeline.js → Ingest & embed
│       └── retrieval-pipeline.js  → Retrieve & answer
```

---

## Models Used

| Model | Provider | Purpose |
|-------|----------|---------|
| `embed-english-v3.0` | **Cohere** | Generates vector embeddings for text chunks |
| `openai/gpt-oss-120b` | **Groq** | Query transformation & answer generation |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | **OpenRouter** | Image-to-text description |

---

## .env Configuration

```
PINECONE_DB_API_KEY=...
PINECONE_INDEX=...
COHERE_API_KEY=...
GROQ_API_KEY=...
OPENROUTER_API_KEY=...
```

| Key | Used for |
|-----|----------|
| `PINECONE_DB_API_KEY` + `PINECONE_INDEX` | Vector storage |
| `COHERE_API_KEY` | Generating embeddings |
| `GROQ_API_KEY` | Query transformation & answer generation |
| `OPENROUTER_API_KEY` | Image-to-text conversion |

---

## Scripts

| Command | What it does |
|---------|-------------|
| `npm run level001` | Embed a document into Pinecone |
| `npm run level002` | Ask a question and get an answer |
