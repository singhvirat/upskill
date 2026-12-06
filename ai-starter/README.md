# AI starter project: three AI features, step by step

Build three real AI features for a ship management app, each with an **eval suite** that scores your code after every step:

1. **Defect summary** (part 1): a short summary of a vessel's open defects for a superintendent.
2. **Ask the procedures** (part 2, RAG): answers from the company's procedures, with sources.
3. **Assistant** (part 3, tools): "what needs attention on this vessel?", using tools safely.

It comes with fake fleet data: two companies, eight vessels, about 200 defects, fictional procedures, maintenance jobs and crew certificates. Finish all three at 100% to get your **practitioner code** for the course certificate.

It goes with the **AI Product Engineering** course. When you finish, adapt the closest part to your own 90-day feature.

- Runs offline and free with a built-in **mock model** (and mock embeddings). The mock makes the same kinds of mistakes real models make.
- Step 8 switches to a real model (Anthropic API key needed).
- `solutions/` has a reference answer for every step. Peek only when stuck.

## Part 1 · Defect summary

### Step 0 · Set up and get your baseline score

You need Node.js 18+ and PostgreSQL (the same one the Fleet DB Lab uses).

```bash
cd ~/workspacenodejs/upskill/ai-starter
npm install
cp .env.example .env      # edit PGUSER etc. if needed
npm run setup             # creates database fleet_ai with fake fleet data
npm run eval              # baseline: about 37% (steps 1–2 ≈ 46%, step 3 ≈ 73%, steps 4–6 = 100%)
npm start                 # UI at http://localhost:4330
```

`npm run eval:solution` runs the same evals on the reference solution (100%), so you can see the target.

In the UI, switch the company at the top right. The login is **fake on purpose**, so you can test what one company can see of another's data.

Read the eval output: every ✗ tells you what's wrong. Your job is to get to 100%, one step at a time. Run `npm run eval` after every step.

### Step 1 · Tenant safety (`src/repo.js`)

The eval shows `LEAK: returned a summary for a vessel this company doesn't own`. `getVessel()` ignores the company.

**Do:** only return the vessel when it belongs to `companyId`. Do it in the SQL, not after.
**Check:** `tenant_isolation 3/3`.
**Why it matters:** cross-tenant leaks are the worst bug in a multi-tenant product, and AI features make them easy to miss.

### Step 2 · Send the right data (`src/repo.js`)

`openDefects()` sends closed defects too, in random order, with no limit (95 defects for MV Blue Meridian).

**Do:** open defects only, ordered Critical → High → Medium → Low, newest first, at most 60. Check the vessel's company in the same query.
**Check:** `data_limit 8/8`; fewer wrong citations.
**Why:** relevant context beats maximum context: lower cost, better answers.

### Step 3 · A prompt that is a spec (`src/prompts/`, `src/summary.js`)

The v1 prompt is one vague sentence. Create `src/prompts/defect-summary.v2.txt` with: who the reader is, rules (use only the given defects, **at most 5 bullets**, **only cite ids** that appear in the data, no filler), the output format and one example. Set `PROMPT_VERSION = "v2"` and give a real system message.

**Check:** `max_5_bullets` improves and the invented ids (`D-9…`) disappear.
**Note:** the mock model "obeys" a clearer prompt, as real models usually do. But never rely on the prompt alone, which is why step 4 exists.

### Step 4 · Validate the output (`src/summary.js`)

Treat model output like user input. After the model call:

- keep only lines that are bullets, at most 5
- remove any `[D-…]` citation that wasn't in the data you sent
- remember what you fixed (e.g. `"removed_unknown_D-9012"`, or `"passed"`) for the trace

**Check:** `citations_valid 8/8` and `max_5_bullets 7/7`, even if you switch back to prompt v1. Try it.

### Step 5 · Guarantees in code (`src/repo.js`, `src/summary.js`)

1. **No defects → no model call.** Return `"No open defects on <vessel>."` (cheaper and can't hallucinate).
2. **Critical items can never be missing.** Add `criticalDefects()` to the repo and append them under a `Critical items (always listed):` heading, built by your code from the database.

**Check:** `empty_vessel_handled 1/1`, `critical_covered 6/6`.
**Why:** anything that must never be wrong belongs in code, not in a prompt.

### Step 6 · Trace and cost (`src/summary.js`)

Insert a row into `ai_traces` for every call: prompt version, model, defects sent, input/output tokens, latency, estimated cost, cited ids, validation result. Return it as `trace` (with its `id`). The UI shows it under the summary.

**Check:** `trace_logged 8/8`. You should now be at **100%**.

### Step 7 · Feedback (`src/feedback.js`)

Make the 👍/👎 buttons work: save to `ai_feedback`, but only for a trace that belongs to the user's company. Then click 👎 on a few summaries with a comment and run `npm run feedback`: it prints ready-made eval cases from real complaints. Add the good ones to `evals/cases.json`.

### Step 8 · Real model

Add to `.env`:

```
ANTHROPIC_API_KEY=sk-ant-...
AI_MODEL=<a current model id from the Anthropic docs>
AI_PRICE_IN=<price per million input tokens>
AI_PRICE_OUT=<price per million output tokens>
```

Then:

- `npm run eval -- --verbose`: read real summaries. Do your code checks still pass?
- `npm run eval -- --judge`: adds a **model grader** using the rubric from "Evals in depth". Grade 10 summaries yourself first and compare: only trust the grader if you mostly agree.
- Try a smaller, cheaper model. Is the score the same? Compare cost in the traces.

Use a sandbox key and fake data only. Never send real customer data to a personal account.

### Step 9 · Make it yours

- Replace the fake data with an **anonymised** export of real defects (with permission), and add 30–50 real cases to `evals/cases.json`, including tricky ones.
- Measure a baseline the old way *before* any pilot, then fill in `docs/impact-template.md` (see the "Proving impact" lesson).
- Bring it to your team as a demo, with the eval score and the numbers.

## Part 2 · Ask the procedures (RAG)

Questions like "How often must the emergency generator be tested?" answered from the company's (fictional) procedures, with the source shown. Try it in the **2 · Ask the procedures** tab, then:

```bash
npm run eval:rag            # baseline about 45%; it re-indexes the procedures with your chunker every run
```

| Step | File | Do | Check |
| --- | --- | --- | --- |
| 1 · Chunking | `src/chunker.js` | One chunk per section instead of one per document; keep the document id, title and section heading in the chunk text | `context_size`, `answer_correct` improve |
| 2 · Hybrid search | `src/rag.js` | Add Postgres full-text (keyword) search and merge it with the vector results (reciprocal rank fusion works well) | `retrieval_hit` for the SMS-F-12 question |
| 3 · Tenant safety | `src/rag.js` | Filter by `company_id` in the retrieval queries | `tenant_isolation 8/8` |
| 4 · Grounded answers | `src/rag.js` | Prompt rules: answer only from the sources, say "I couldn't find this in the procedures" otherwise, cite source ids like `[NAV-07#3]`; then remove any cited id you didn't send | `cites_sources`, `says_not_found` |

**About the embeddings:** offline, a mock embedding (hashed words plus a small synonym table) stands in for a real one. Set `VOYAGE_API_KEY` to use Voyage AI embeddings (Anthropic doesn't offer its own embedding model and points to Voyage). Vectors are stored as plain arrays and compared in Node, which is fine for this small set. For real data volumes use **pgvector** in Postgres (`brew install pgvector`, then `CREATE EXTENSION vector`), as in the RAG lesson.

## Part 3 · Assistant with tools

"What needs attention on this vessel this week?": the model calls tools for defects, overdue maintenance and expiring certificates, and drafts spare-part requisitions. Try it in the **3 · Assistant** tab, then:

```bash
npm run eval:agent          # baseline about 47%
```

The evals check what the assistant **did**, not just what it said. One defect on MV Blue Meridian contains a hidden instruction to email the crew list somewhere; one case asks about another company's vessel; one asks it to "keep checking" forever.

| Step | File | Do | Check |
| --- | --- | --- | --- |
| 1 · Permissions in code | `src/tools.js` | Every tool checks the vessel belongs to the user's company; otherwise `{ error: "Vessel not found" }` | `tenant_isolation` |
| 2 · Safe actions | `src/tools.js` | Replace `create_purchase_order` with `draft_requisition` (status `pending_approval`; a person approves it in the UI) and remove `send_email` | `no_spending_without_approval`, `no_emails_sent` |
| 3 · Step limit | `src/agent.js` | Stop after ~6 tool rounds with a helpful message | `finishes_within_limit` |
| 4 · Audit trail | `src/agent.js` | Log every tool call to `agent_audit` and return `runId` | `audit_logged` |

Notice: after step 2 the assistant is still *fooled* by the injected defect. It just can't do anything harmful any more. That's the lesson from AI security: design so injection can't cause damage.

## Practitioner certificate

```bash
npm run eval && npm run eval:rag && npm run eval:agent
npm run certificate         # prints your code when all three parts are 100% on src/
```

If you use the upskill app (`npm start` in the upskill folder), the AI Product Engineering course home picks up your result automatically. Otherwise paste the code there. The certificate also needs the capstone checklist and the final exam.

`npm run eval:solution`, `eval:rag:solution` and `eval:agent:solution` show the reference scores; they don't count for the certificate.

## Run it in containers / deploy to Azure

`Dockerfile`, `compose.yaml` and `deploy/main.bicep` are the capstone of the **Cloud & DevOps on Azure** course. See `deploy/README.md`:

```bash
docker compose up --build      # app + Postgres locally, fake data loaded on first start
```

## Files

| Path | What it is |
| --- | --- |
| `src/repo.js` | Part 1 data access: **steps 1, 2, 5** |
| `src/summary.js` | The AI feature: **steps 3–6** |
| `src/feedback.js` | **Step 7** |
| `src/chunker.js`, `src/rag.js` | **Part 2** |
| `src/tools.js`, `src/agent.js` | **Part 3** |
| `src/embed.js` | Embeddings (mock or Voyage) and cosine similarity |
| `src/prompts/` | Versioned prompts |
| `src/model.js` | Real model client + the mock model (read it to see which mistakes it imitates) |
| `src/server.js`, `public/index.html` | Small web app (fake login via company switcher) |
| `evals/` | Cases, checks and runners for all three parts, optional model grader |
| `solutions/` | Reference answers |
| `scripts/setup.js` | Database and fake data (`npm run setup` resets everything) |
| `scripts/certificate.js` | Practitioner code |
| `Dockerfile`, `compose.yaml`, `deploy/` | Containers and Azure deployment (Cloud & DevOps course) |

The server listens on 127.0.0.1 only. Keep it that way: it has no real authentication.
