# Upskill courses

> **Live site (no cloning or setup needed):** **https://singhvirat.github.io/upskill/**  
> Open it directly in your browser to take all interactive courses, run SQL/MongoDB playgrounds, earn XP, use spaced-repetition reviews, and export your progress report. Everything saves locally in your browser.  
> *(Cloning this repo is only needed if you want to run the 1M-row **Fleet DB Lab** against local PostgreSQL/MongoDB or work through the **AI Starter** project.)*

Interactive, self-paced engineering courses plus a hands-on database lab and AI starter project: a four-course learning path, four core-stack courses for the tools you use every day, a Tech Lead Track, AI Product Engineering, Programming Fundamentals, and Cloud & DevOps on Azure.

## Where to start

1. Open **[https://singhvirat.github.io/upskill/](https://singhvirat.github.io/upskill/)** (or run the local app below). **Today** shows your next lesson, or use **Find any topic or lesson** to search across all courses.
2. Follow **the path** for the foundations: Claude Code Academy → DB Mastery → Secure Dev Academy → System Design Studio.
3. Alongside it, pick from **Beyond the path** as your work needs it. Suggested next: AI Product Engineering (with the `ai-starter` project as your 90-day project) and Programming Fundamentals. Use the stack courses (Git, Angular, Node, Mobile) and Cloud & DevOps when a task calls for them.
4. Aim for about 30% learning and 70% visible work: build, measure, and log your wins in the progress report.

## Run locally (optional — needed for Fleet DB Lab & AI Starter)

```bash
git clone https://github.com/singhvirat/upskill.git
cd upskill
npm install      # first time only
npm start        # opens http://localhost:4321
```

Or double-click **`start.command`** in Finder: it installs on the first run and starts the app. (If macOS blocks it the first time, right-click it → Open.)

The home page is a small dashboard: **Today** (your next lesson), **the path** (the four core courses in order: Claude Code → DB → Secure Dev → System Design; click a step to see its details), **All courses** in one grid with filters, and a sidebar with your streak, numbers, review cards due and the progress report. **Settings & habits** (top right) holds the weekly goal, the calendar reminder and study tips. Stop the app with `Ctrl+C` in the Terminal window. Want a different port? `LAB_PORT=4322 npm start`.

| Course | In the app | Or open the file directly |
| --- | --- | --- |
| DB Mastery (SQL + MongoDB, 19 lessons + final exam) | http://localhost:4321/db-mastery/ | `db-mastery/index.html` |
| Claude Code Academy (21 lessons + final exam) | http://localhost:4321/claude-code-academy/ | `claude-code-academy/index.html` |
| System Design Studio (19 lessons + 10 practice problems + final exam) | http://localhost:4321/system-design/ | `system-design/index.html` |
| Secure Dev Academy (18 lessons + 10 find-and-fix challenges + final exam) | http://localhost:4321/secure-dev/ | `secure-dev/index.html` |
| Git + Azure DevOps (16 lessons + final exam) | http://localhost:4321/git-azure-devops/ | `git-azure-devops/index.html` |
| Angular in Depth (16 lessons + final exam) | http://localhost:4321/angular-depth/ | `angular-depth/index.html` |
| Node.js Backend (16 lessons + final exam) | http://localhost:4321/node-backend/ | `node-backend/index.html` |
| Android + iOS Advanced (16 lessons + final exam) | http://localhost:4321/mobile-advanced/ | `mobile-advanced/index.html` |
| Tech Lead Track (14 lessons + final exam) | http://localhost:4321/tech-lead/ | `tech-lead/index.html` |
| AI Product Engineering (24 lessons + final exam) | http://localhost:4321/ai-product/ | `ai-product/index.html` |
| Maritime Domain Primer (11 lessons + final exam) | http://localhost:4321/maritime-primer/ | `maritime-primer/index.html` |
| Programming Fundamentals (14 lessons + final exam) | http://localhost:4321/fundamentals/ | `fundamentals/index.html` |
| Cloud & DevOps on Azure (14 lessons + final exam) | http://localhost:4321/cloud-azure/ | `cloud-azure/index.html` |
| Fleet DB Lab | http://localhost:4321/lab/ | needs the app |

**Moving your progress into the app:** the browser keeps progress separately for files opened directly and for the app. Open each course the old way, click **Download backup** on its home page, then open it in the app and **Restore from file**.

## In every course

- **Review tab:** questions you got wrong come back until you know them (spaced repetition: 1, 3, 7, 16, then 35 days).
- **Back up your progress:** on each course's home page. Download a backup file now and then and keep it in this folder; restore it after switching browsers or clearing data.
- **Final exam** in every course: 20–32 questions, pass mark 80%, with a printable certificate. Answer positions are shuffled, so there's no pattern to guess.
- **Simulators and games** in many lessons (spot-the-bug reviews, sorting, ordering, scenarios, cost and retrieval simulators, a prompt-injection lab). Solving them earns XP.

## Home page extras

- **Streak and weekly goal:** any lesson, quiz, review or exam counts as a study day. Change the goal in Settings & habits.
- **Progress report** (sidebar button, or http://localhost:4321/report/): every course, exam scores, practical tasks and study days, plus the "where you stand" ladder. Add what you applied at work, then **Print or save as PDF**.
- **Daily reminder:** in Settings & habits, pick a time and download a repeating weekday calendar event (.ics).

## Share the courses with your team (free hosting)

```bash
npm run build:team     # creates team-site/
```

`team-site/` contains only static pages: no server, no Fleet DB Lab, no database code. That makes it safe to put on a free static host. Each colleague's progress stays in their own browser. The DB Mastery playgrounds work there; the lab experiments in Unit 5 still need the local app.

- **Azure Static Web Apps (Free plan):** in the Azure portal create a Static Web App, choose "Other" as the source, then upload with the SWA CLI: `npx @azure/static-web-apps-cli deploy ./team-site --env production --deployment-token <token from the portal>`. The site is public by default; limiting sign-in to your company's Entra ID tenant needs the Standard plan.
- **GitHub Pages / Netlify / Cloudflare Pages:** publish the `team-site` folder as is. Links are relative, so it works at the root or in a sub-folder.

Never host the full app (`app.js` + `lab/`): the lab runs any SQL or MongoDB code it receives.

## AI starter project (`ai-starter/`)

A small Node + Postgres app with fake fleet data where you build three AI features step by step, each with evals that score your code:

| Part | Feature | Start → done |
| --- | --- | --- |
| 1 | Defect summary for a superintendent | ~37% → 100% |
| 2 | Ask the procedures (RAG with sources) | ~45% → 100% |
| 3 | Assistant with tools (permissions, approvals, prompt-injection test) | ~47% → 100% |

It runs offline with a mock model and mock embeddings; add an Anthropic API key (and optionally a Voyage key) for the real thing. When all three parts are at 100%, `npm run certificate` gives you the code for the **AI Product Practitioner** certificate in the AI Product Engineering course (detected automatically when you use the app).

```bash
cd ai-starter
npm install
cp .env.example .env      # set PGUSER etc. if needed
npm run setup             # creates the fleet_ai database with fake data
npm run eval              # part 1;  npm run eval:rag  ·  npm run eval:agent
npm start                 # UI at http://localhost:4330
```

It also contains a `Dockerfile`, `compose.yaml` and `deploy/main.bicep` for the Cloud & DevOps capstone (`docker compose up --build`, or deploy to Azure Container Apps). Full instructions: `ai-starter/README.md` and `ai-starter/deploy/README.md`.

## Progress

Your XP, quiz answers, notes and study log are saved in your browser's local storage, separately for each course. Keep using the same browser, and use the backup button to keep a copy.

## Fleet DB Lab

Runs SQL and MongoDB queries against **your own** PostgreSQL and MongoDB, with 1M rows and real EXPLAIN plans. Used in DB Mastery Unit 5. It's part of the app; it just needs the databases running and loaded once:

```bash
brew services start postgresql@16
brew services start mongodb-community
createdb fleet          # once
npm run seed:pg         # 1M voyages, about 30-60 s
npm run seed:mongo      # MongoDB copy, 1-3 minutes
```

- SQL runs inside a transaction that is rolled back unless you tick "Keep changes".
- MongoDB writes are real; run `npm run seed:mongo` again to reset.
- Different Postgres user, port or Mongo URL? Set `PGUSER`, `PGPORT`, `PGHOST`, `MONGO_URL` (see `lab/config.js`).
- The app only listens on 127.0.0.1, so it isn't reachable from your network. It serves only the course pages and the lab, not your source files.

## Internet

- Fonts load from Google Fonts. Without internet the pages fall back to system fonts.
- The SQL playground uses `vendor/alasql.min.js` (alasql 4.21.0, MIT license, included), so it works offline. If that file is missing it loads from cdn.jsdelivr.net instead.

## What's in this folder

| Path | What it is |
| --- | --- |
| `index.html` | Home page (dashboard) |
| `<course>/index.html` | One folder per course, built from `src/` (don't edit these directly) |
| `report/` | Progress report page |
| `src/` | Course sources and the shared engine |
| `lab/` | Fleet DB Lab (local only) |
| `ai-starter/` | Hands-on AI project (own `package.json` and README) |
| `scripts/build-team.js` | Builds the static `team-site/` for sharing |
| `vendor/` | alasql (SQL engine for the DB playground) |
| `app.js`, `start.command` | The local app and its launcher |
| `*.tgz` | Leftover archives from copying `ai-starter`; safe to delete |

## Editing the courses

The sources are in `src/`:

- `engine.js`: shared course engine (lessons, quizzes, games, XP, review, exam, backup)
- `style.css`: shared styles
- `db-content.js`: DB lessons, SQL/Mongo playgrounds, deep-dive material, exam
- `mongo.js`: the mini MongoDB engine used by the playground (reads and writes)
- `claude-content.js`: Claude Code lessons, widgets and exam
- `sd-content.js`: System Design lessons (incl. offline sync, API versioning, multi-tenancy), simulators, practice problems and exam
- `sec-content.js`: Security lessons (incl. SSO/OAuth, crypto, privacy, headers, CI testing, AI security), hacking labs, find-and-fix challenges and exam
- `git-content.js`, `ng-content.js`, `node-content.js`, `mob-content.js`: the four core-stack courses
- `lead-content.js`: Tech Lead Track
- `ai-content.js`: AI Product Engineering
- `mar-content.js`: Maritime Domain Primer
- `fund-content.js`: Programming Fundamentals
- `cloud-content.js`: Cloud & DevOps on Azure

After changing anything in `src/`, rebuild all pages (then refresh the browser):

```bash
npm run build
```

A course gets a Final exam tab when its content file sets `COURSE.exam = { title, pass, questions: [...] }`.
