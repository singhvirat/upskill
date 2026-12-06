/* ================= Tech Lead Track: course content ================= */
const COURSE = {
  key: "lead-course",
  title: "Tech Lead Track",
  tagline: "From strong developer to the person the team relies on",
  accent: ["#8a5a00", "#f7ecd4", "#e0b155", "#2e2410"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Tech Lead Track</title>',
  heroEyebrow: "Lead without the drama",
  heroTitle: "Make the whole team better",
  heroText: "14 lessons on the parts of senior and lead work nobody teaches: estimating, breaking work down, design docs, reviews and standards, tech debt, mentoring, feedback, delegation, talking to the business, incidents, interviewing and leading with AI. Mostly real-life scenarios.",
  cheers: ["That's lead thinking.", "Your team just got a little calmer.", "Clear beats clever.", "Multiply, don't just add."],
  levels: [{ name: "Strong Dev", xp: 0 }, { name: "Go-to Person", xp: 150 }, { name: "Senior", xp: 330 }, { name: "Acting Lead", xp: 540 }, { name: "Tech Lead", xp: 780 }, { name: "Team Multiplier", xp: 1000 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
{ id: "u1", title: "Unit 1 · The shift", name: "Think like a lead", blurb: "What changes, how to estimate, how to break work down.", badge: "Lead Mindset",
  lessons: [
  { id: "tl1", title: "What actually changes", sub: "From your output to the team's output", minutes: 11, goal: "Understand how a lead's job differs from a senior developer's.",
    blocks: [
      { t: "story", title: "The multiplier", text: [
        "As a developer, your value is what <i>you</i> ship. As a lead, your value is what the <i>team</i> ships: a lead who writes half as much code but unblocks four people and prevents one bad design is worth far more.",
        "The job becomes: set direction, make decisions (and write them down), remove blockers, keep quality up, grow people, and translate between the team and the business. Writing code still matters, but you take fewer critical-path tasks so you don't become the bottleneck." ] },
      { t: "sort", id: "tl1-s1", title: "Lead behaviour or trap?", prompt: "Sort these.", buckets: ["Good lead behaviour", "Common trap"], short: ["Good", "Trap"], items: [
        ["Taking the hardest story yourself every sprint, then being too busy to review", 1, "You become the bottleneck and nobody else grows."],
        ["Pairing with a junior on the hard story instead", 0, "Gets it done and builds capability."],
        ["Writing a one-page decision record after an architecture discussion", 0, "Decisions stop being re-argued."],
        ["Rewriting a teammate's PR yourself because it's faster", 1, "Fast today, slower forever. Give feedback."],
        ["Saying \"I don't know, let me find out\" in a meeting", 0, "Credibility comes from honesty, not from knowing everything."],
        ["Answering every Slack question within a minute", 1, "You never get focus time and the team never learns to find answers."]],
        explain: "Optimise for the team's throughput and growth, not your own." },
      { t: "quiz", id: "tl1-x1", q: "Best sign that you're doing the lead job well?", options: ["You write the most code", "The team ships well and keeps improving even when you're on leave", "You attend the most meetings", "Everyone asks you everything"], answer: 1, explain: "If everything stops without you, you've built a dependency, not a team." },
      { t: "points", items: ["Your output = the team's output.", "Stay off the critical path; pair, review, unblock.", "Write decisions down.", "Honesty beats knowing everything."] },
      { t: "task", id: "tl1-t", text: "List what only you can do on your team today. Pick one and plan how to teach it to someone." }
    ] },
  { id: "tl2", title: "Estimating without lying", sub: "Ranges, risk, and saying no", minutes: 13, goal: "Give estimates that are honest and useful.",
    blocks: [
      { t: "story", title: "The single number trap", text: [
        "\"How long will this take?\" \"Two weeks.\" That number becomes a promise, even though you said it in 10 seconds with half the information. Good estimates are <b>ranges with assumptions</b>: \"2–4 weeks, assuming the class society API is available; I'll know more after a 2-day spike.\"",
        "Estimate in small pieces, include the hidden work (testing, reviews, deployment, mobile store review), and update the estimate as soon as you learn something. Bad news early is a gift; bad news late is a crisis." ] },
      { t: "scenario", id: "tl2-c1", title: "The fixed date", prompt: "Sales promised a customer the new crew-certificate module \"by end of next month\". Your team's honest estimate is 8–10 weeks. What do you do?", choices: [
        ["Agree and ask the team to work weekends", false, "Burnout, bugs, and next time sales promises even less realistic dates."],
        ["Say it's impossible and refuse", false, "True but unhelpful. You've given them nothing to work with."],
        ["Offer options: a smaller first release by the date (e.g. view + expiry alerts), the full module in 8–10 weeks, or more people with the trade-offs; ask which matters most to the customer", true, "Scope, time and people are the levers. Give the business real choices."]] },
      { t: "match", id: "tl2-m1", title: "Hidden work people forget", prompt: "Match each piece of forgotten work to why it matters.", pairs: [["Code review and fixes", "Often 20–30% of the elapsed time"], ["Testing and bug fixing", "Rarely zero, especially across web and mobile"], ["App store review and staged rollout", "Days before all users have it"], ["Data migration", "Old data rarely fits the new model cleanly"], ["Unknowns in third-party APIs", "The biggest source of surprises"]], explain: "Make hidden work visible in the estimate." },
      { t: "quiz", id: "tl2-x1", q: "Best way to estimate something you've never done?", options: ["Guess high", "Time-box a short spike to remove the biggest unknown, then estimate", "Refuse", "Copy last project's number"], answer: 1, explain: "Buy information cheaply before committing." },
      { t: "points", items: ["Ranges with assumptions, not single numbers.", "Include hidden work.", "Spikes for unknowns.", "Offer scope/time/people options; share bad news early."] },
      { t: "task", id: "tl2-t", text: "Next estimate you give: say it as a range with the two biggest assumptions." }
    ] },
  { id: "tl3", title: "Breaking work down", sub: "From epic to small, shippable slices", minutes: 12, goal: "Split big features into thin vertical slices.",
    blocks: [
      { t: "story", title: "Thin slices of cake", text: [
        "Splitting by layer (\"backend first, then frontend, then mobile\") means nothing is usable until the end. Splitting into <b>vertical slices</b> means each piece goes through every layer and delivers something a user can try: \"view certificates (web)\", then \"expiry badge\", then \"expiry alerts email\", then \"mobile view\".",
        "Small slices give feedback early, reduce merge pain, and make progress visible. A good story fits in a few days and has clear acceptance criteria." ] },
      { t: "order", id: "tl3-o1", title: "Slice the certificate module", prompt: "Order these slices so each one delivers value and builds on the last.", steps: ["List certificates for one vessel (read-only, web)", "Show expiry status badges (valid / expiring / expired)", "Upload a new certificate with its document", "Daily email alert for certificates expiring in 30 days", "Mobile app: view certificates offline", "Fleet-wide expiry dashboard for superintendents"], hint: "Start with the simplest useful thing.", explain: "Users can try slice 1 within days; every slice adds visible value." },
      { t: "sort", id: "tl3-s1", title: "Good story or too big/vague?", prompt: "Sort these.", buckets: ["Good story", "Needs splitting or clarifying"], short: ["Good", "Split"], items: [
        ["\"Build the certificate backend\"", 1, "A layer, not a slice. Nobody can use it alone."],
        ["\"As a superintendent I see certificates expiring in 30 days, sorted by date\" with acceptance criteria", 0, "Clear, testable, small."],
        ["\"Improve performance\"", 1, "Which screen? From what to what?"],
        ["\"Vessel list loads in under 1 s for 500 vessels (p95)\"", 0, "Measurable."],
        ["\"Certificates module (all features)\"", 1, "That's an epic."]],
        explain: "Small, vertical, testable." },
      { t: "quiz", id: "tl3-x1", q: "Why vertical slices over horizontal layers?", options: ["Fewer meetings", "Each slice is usable and testable end to end, so feedback and risk discovery come early", "Less code", "Easier estimates only"], answer: 1, explain: "Integration problems show up in week 1, not week 8." },
      { t: "points", items: ["Slice vertically through all layers.", "Stories: a few days, clear acceptance criteria.", "Order slices by value and risk."] },
      { t: "task", id: "tl3-t", text: "Take the next epic on your board and split it into 4–6 vertical slices." }
    ] }
  ] },
{ id: "u2", title: "Unit 2 · Technical leadership", name: "Decisions and quality", blurb: "Design docs, review culture, tech debt.", badge: "Technical Lead",
  lessons: [
  { id: "tl14", title: "Writing requirements and user stories", sub: "Clear enough to build, test and estimate", minutes: 13, goal: "Write stories and acceptance criteria that remove ambiguity.",
    blocks: [
      { t: "story", title: "Most bugs start as vague sentences", text: [
        "\"Show expiring certificates\" sounds clear until someone asks: expiring within how many days? Which certificate types? For which users? What happens with no expiry date? A good story answers the questions a developer, tester and AI tool would otherwise guess.",
        "A useful format: <b>As a</b> &lt;role&gt; <b>I want</b> &lt;capability&gt; <b>so that</b> &lt;value&gt;, plus <b>acceptance criteria</b> in Given/When/Then form, plus what's explicitly <b>out of scope</b>. Good criteria double as test cases and as instructions for AI coding tools." ] },
      { t: "code", title: "A story worth building", code: `Story #4610: Expiring crew certificates on the vessel page

As a crew manager
I want to see crew certificates expiring in the next 60 days on the vessel page
so that I can arrange renewals before the next crew change.

Acceptance criteria
- Given a vessel with crew on board,
  when I open its page,
  then I see certificates expiring within 60 days, soonest first, with crew name, rank, type and date.
- Given a certificate already expired,
  then it appears at the top in red with "Expired".
- Given a certificate with no expiry date (e.g. some endorsements),
  then it is not listed.
- Given I manage only Blue Anchor vessels,
  then I never see other companies' crew.
- Works offline on the mobile app with last-synced data, labelled with the sync time.

Out of scope: sending reminder emails (story #4611), editing certificates.
Definition of done: tests for each criterion, API documented, reviewed, deployed to staging.`, lang: "markdown" },
      { t: "sort", id: "tl14-s1", title: "Clear or ambiguous?", prompt: "Sort these acceptance criteria.", buckets: ["Clear", "Ambiguous"], short: ["Clear", "Ambiguous"], items: [
        ["\"The page should be fast\"", 1, "How fast, for how much data? E.g. 'loads in under 1 s for 500 vessels (p95)'."],
        ["\"Given no certificates expire within 60 days, then show 'Nothing expiring' \"", 0, "Testable and specific."],
        ["\"Handle errors properly\"", 1, "Which errors, what should the user see?"],
        ["\"Dates are shown in the user's time zone, stored in UTC\"", 0, "Removes a classic ambiguity."],
        ["\"Works like the old system\"", 1, "Nobody remembers exactly how the old system worked."]],
        explain: "If a tester can't write a test from it, it's not a criterion yet." },
      { t: "quiz", id: "tl14-x1", q: "Why write 'out of scope' explicitly?", options: ["Bureaucracy", "It prevents scope creep and wrong assumptions by developers, testers and AI tools", "It's required by Azure Boards", "To make stories longer"], answer: 1, explain: "Saying what you won't do is as useful as what you will." },
      { t: "points", items: ["As a / I want / so that.", "Given/When/Then acceptance criteria, testable and specific.", "Cover empty, error, permission, offline and time-zone cases.", "State what's out of scope; define done.", "Good stories are good prompts for AI tools."] },
      { t: "task", id: "tl14-t", text: "Rewrite one story from your current sprint with Given/When/Then criteria and an out-of-scope line." }
    ] },
  { id: "tl4", title: "Design docs and decision records", sub: "Think on paper, decide once", minutes: 13, goal: "Write short design docs and ADRs that lead to good decisions.",
    blocks: [
      { t: "story", title: "Arguing in documents is cheaper than in code", text: [
        "A 2-page design doc written before a big change finds problems when they cost minutes to fix, not weeks. It also lets quieter teammates contribute and gives new joiners the \"why\".",
        "An <b>ADR</b> (Architecture Decision Record) is even shorter: one decision, its context, the options considered, and the consequences. Keep ADRs in the repo. Six months later, nobody has to guess why you picked Service Bus over Redis streams." ] },
      { t: "code", title: "An ADR template", code: `# ADR-012: Use Azure Service Bus for ship-to-shore sync events

Date: 2026-12-04  ·  Status: Accepted  ·  Deciders: Aarav, Priya, Ahmed

## Context
Vessels upload noon reports and defect reports over unreliable links.
We need durable, ordered-per-vessel processing with retries and dead-lettering.

## Options considered
1. Azure Service Bus (sessions for per-vessel ordering)  <- chosen
2. Redis Streams (already used for cache; we'd own durability and DLQ)
3. Direct writes to the API (no buffering; failures lost)

## Decision
Service Bus with sessions keyed by vessel id.

## Consequences
+ Managed retries, DLQ, ordering per vessel
- New Azure cost (~estimate) and local dev needs an emulator
- Team needs a short training on sessions`, lang: "markdown" },
      { t: "sort", id: "tl4-s1", title: "Needs a design doc?", prompt: "Sort these changes.", buckets: ["Write a doc / ADR", "Just do it"], short: ["Doc", "Do it"], items: [
        ["Choosing a message broker for sync", 0, "Hard to reverse, affects many teams."],
        ["Renaming a private helper function", 1, "Trivial and reversible."],
        ["Changing how multi-tenancy works in the database", 0, "Security and data impact."],
        ["Adding a new field to a form", 1, "Normal story work."],
        ["Introducing a new framework or library across the codebase", 0, "Long-term cost and learning curve."]],
        explain: "Write when a decision is expensive to reverse or affects others." },
      { t: "quiz", id: "tl4-x1", q: "Most important section of a design doc?", options: ["The diagram", "The options considered and why you rejected them", "The author list", "The appendix"], answer: 1, explain: "Showing alternatives proves the decision was thought through, and saves re-arguing it." },
      { t: "points", items: ["Docs for decisions that are expensive to reverse.", "Context, options, decision, consequences.", "ADRs in the repo.", "Use Claude to challenge the draft: \"what did I miss?\""] },
      { t: "task", id: "tl4-t", text: "Write an ADR for one decision your team made recently but never wrote down." }
    ] },
  { id: "tl5", title: "Review culture and standards", sub: "Fast, kind, consistent", minutes: 12, goal: "Create a review culture that's fast and raises quality.",
    blocks: [
      { t: "story", title: "Reviews are a team sport", text: [
        "Slow reviews are one of the biggest drags on delivery: a PR waiting two days means context switching, bigger merges and frustration. Set an expectation (e.g. first response within half a working day) and make small PRs the norm.",
        "Automate the boring parts (format, lint, tests) so humans review what matters: correctness, design, security, readability. Write team standards down once, instead of repeating the same comments." ] },
      { t: "scenario", id: "tl5-c1", title: "The harsh reviewer", prompt: "A strong senior developer leaves comments like \"This is wrong. Did you even test it?\" Juniors now avoid asking him to review. What do you do?", choices: [
        ["Ignore it; he's technically right", false, "The team learns less and hides work from the best reviewer."],
        ["Talk to him privately: acknowledge his expertise, describe the effect with specific examples, agree on a style (explain why, suggest, label must-fix vs nit)", true, "Specific, private, about impact. Most people don't realise how they come across."],
        ["Remove him from reviews", false, "Loses his expertise and doesn't fix anything."]] },
      { t: "match", id: "tl5-m1", title: "Comment label → meaning", prompt: "Match each common review label.", pairs: [["must-fix / blocking", "Needs changing before merge"], ["nit", "Tiny, optional preference"], ["question", "I don't understand; please explain"], ["suggestion", "Consider this, your call"], ["praise", "This is good, keep doing it"]], explain: "Labels remove guessing about severity." },
      { t: "quiz", id: "tl5-x1", q: "Best way to stop repeating the same review comments?", options: ["Comment louder", "Automate with lint rules or write it once in team standards", "Stop reviewing", "Reject PRs"], answer: 1, explain: "Machines enforce style; docs explain conventions." },
      { t: "points", items: ["Agree on review response times.", "Automate style; humans review substance.", "Label severity; explain why; praise good work.", "Feedback about reviewers: private and specific."] },
      { t: "task", id: "tl5-t", text: "Measure the average time to first review on your team's last 20 PRs." }
    ] },
  { id: "tl6", title: "Managing tech debt", sub: "Pay it down without stopping features", minutes: 12, goal: "Make tech debt visible and get time to fix it.",
    blocks: [
      { t: "story", title: "Interest payments", text: [
        "Tech debt is like a loan: sometimes worth taking to ship faster, but the interest (slower changes, more bugs) compounds. The business can't see it, so it never gets prioritised unless you translate it into their language: time, risk and money.",
        "Keep a debt list with impact, reserve a steady share of capacity (many teams use 15–20%), and fix debt where you're already working (the \"boy scout\" rule)." ] },
      { t: "scenario", id: "tl6-c1", title: "Asking for time", prompt: "The sync module is fragile: every change takes 3× longer and causes production bugs. How do you ask the product owner for time?", choices: [
        ["\"The code is ugly, we need a refactor sprint\"", false, "Sounds like a preference. No business case."],
        ["\"Sync changes take ~3× longer and caused 4 production incidents this quarter. Two weeks of focused cleanup would cut that; here's the plan and how we'll measure it\"", true, "Time, risk and evidence, with a measurable outcome."],
        ["Quietly refactor inside feature stories without telling anyone", false, "Estimates become unreliable and trust drops."]] },
      { t: "sort", id: "tl6-s1", title: "Fix now or log it?", prompt: "Sort these.", buckets: ["Fix now", "Log and schedule"], short: ["Now", "Later"], items: [
        ["A security vulnerability in an auth library", 0, "Risk is too high to wait."],
        ["Confusing variable names in the file you're editing", 0, "Boy scout rule: cheap and local."],
        ["Migrating the whole app to a new state library", 1, "Big. Plan it."],
        ["Flaky test that fails 1 in 5 runs and blocks merges", 0, "It's costing the whole team every day."],
        ["An old module nobody has touched in two years", 1, "Low interest: leave it unless you need to change it."]],
        explain: "Prioritise debt by the interest it charges, not by ugliness." },
      { t: "quiz", id: "tl6-x1", q: "Which debt deserves attention first?", options: ["The ugliest code", "Code that's changed often and causes slowdowns or incidents", "The oldest code", "Code written by others"], answer: 1, explain: "High change frequency × high pain = high interest." },
      { t: "points", items: ["Translate debt into time, risk and money.", "Keep a visible debt list; reserve steady capacity.", "Boy scout rule for small fixes.", "Prioritise by interest, not by taste."] },
      { t: "task", id: "tl6-t", text: "Start a tech debt list with 5 items, each with its cost in time or incidents." }
    ] }
  ] },
{ id: "u3", title: "Unit 3 · People", name: "Grow and align people", blurb: "Mentoring, feedback, delegation, meetings, stakeholders.", badge: "People Lead",
  lessons: [
  { id: "tl7", title: "Mentoring and feedback", sub: "Helping people grow", minutes: 13, goal: "Give feedback that lands, and mentor without taking over.",
    blocks: [
      { t: "story", title: "Ask before you tell", text: [
        "Good mentors ask questions first (\"what have you tried? what do you think is happening?\") so people learn to solve problems, not just get answers. Then they share how they'd think about it.",
        "For feedback, a simple structure works: <b>Situation, Behaviour, Impact</b>, then a request or question. Specific, about behaviour not personality, soon after it happens, and in private for criticism." ] },
      { t: "sort", id: "tl7-s1", title: "Good feedback or not?", prompt: "Sort these.", buckets: ["Good feedback", "Poor feedback"], short: ["Good", "Poor"], items: [
        ["\"In yesterday's demo (S), you explained the sync conflict rules with a diagram (B); the customer understood straight away (I). Can you do that for the release notes too?\"", 0, "Specific and actionable praise."],
        ["\"You're careless.\"", 1, "Labels the person, gives nothing to act on."],
        ["\"In the last two PRs (S), tests were missing for the error paths (B), and one bug reached staging (I). What would help you remember?\"", 0, "Specific, about behaviour, invites a conversation."],
        ["Saving all feedback for the yearly review", 1, "Too late to be useful, and a nasty surprise."],
        ["Criticising someone's code in the team channel", 1, "Criticism in private; praise can be public."]],
        explain: "Specific, timely, behavioural, private for criticism." },
      { t: "scenario", id: "tl7-c1", title: "The stuck junior", prompt: "A junior has been stuck on a bug for a day and hasn't asked for help. What's best?", choices: [
        ["Take the ticket and fix it yourself", false, "Fast, but they learn nothing and feel worse."],
        ["Sit with them: ask what they've tried, guide with questions, debug together; afterwards agree that being stuck for 1–2 hours means ask", true, "Solves it, teaches debugging, and sets a healthy norm."],
        ["Wait; they need to struggle", false, "A day of silent struggle is waste, not learning."]] },
      { t: "quiz", id: "tl7-x1", q: "SBI stands for…", options: ["Start, Build, Improve", "Situation, Behaviour, Impact", "Sprint, Backlog, Iteration", "Speak, Breathe, Ignore"], answer: 1, explain: "A simple way to keep feedback specific." },
      { t: "points", items: ["Mentor with questions first.", "Feedback: Situation, Behaviour, Impact, then a request.", "Often, specific, private for criticism.", "Set a \"stuck for 1–2 hours → ask\" norm."] },
      { t: "task", id: "tl7-t", text: "Give one piece of specific positive feedback this week using SBI." }
    ] },
  { id: "tl8", title: "Delegation", sub: "Give away work, keep the outcome", minutes: 11, goal: "Delegate in a way that grows people and still gets results.",
    blocks: [
      { t: "story", title: "Hand over the problem, not the steps", text: [
        "Delegating only easy tasks keeps the team junior. Delegating hard things with no support sets people up to fail. Match the level of support to the person: step-by-step for someone new, the goal and constraints for someone experienced.",
        "Be clear on the <b>outcome</b>, the <b>constraints</b> (deadline, budget, must-use), <b>decision rights</b> (what they can decide alone) and <b>check-in points</b>. Then resist taking it back at the first wobble." ] },
      { t: "match", id: "tl8-m1", title: "Person → how to delegate", prompt: "Match each.", pairs: [["New joiner, first story", "Clear steps, pair on the first part, frequent check-ins"], ["Mid-level dev, new area", "Goal + constraints, a short design chat before coding"], ["Senior dev", "The problem and the outcome; they decide how"], ["Someone who missed the last deadline", "Smaller milestones with earlier check-ins"]], explain: "Same task, different support." },
      { t: "quiz", id: "tl8-x1", q: "The delegated design isn't how you'd do it, but it works and meets the constraints. You…", options: ["Rewrite it your way", "Let it go, maybe share your idea as an optional suggestion", "Reject it", "Escalate"], answer: 1, explain: "\"Different\" isn't \"wrong\". Ownership grows when decisions stick." },
      { t: "points", items: ["Delegate outcomes, not steps (adjust to experience).", "Clear constraints, decision rights and check-ins.", "Don't take it back at the first wobble."] },
      { t: "task", id: "tl8-t", text: "Delegate one thing you usually do yourself, with outcome, constraints and a check-in date." }
    ] },
  { id: "tl9", title: "Meetings that work", sub: "Stand-ups, refinement, retros", minutes: 11, goal: "Run team rituals that are short and useful.",
    blocks: [
      { t: "story", title: "Every meeting needs a job", text: [
        "Bad meetings drain a team: status updates that could be a message, refinement where nobody read the story, retros where nothing changes. Each meeting needs a purpose, the right people, and an outcome.",
        "Stand-up: focus on the board and blockers, not a round of reports. Refinement: stories prepared beforehand. Retro: pick one or two actions with owners, and check them at the next retro." ] },
      { t: "sort", id: "tl9-s1", title: "Useful or waste?", prompt: "Sort these meeting habits.", buckets: ["Useful", "Waste"], short: ["Useful", "Waste"], items: [
        ["Stand-up walks the board right to left: what's closest to done?", 0, "Focuses on finishing, surfaces blockers."],
        ["Each person reads out yesterday's tasks for 3 minutes", 1, "Status theatre. Put it on the board."],
        ["Retro ends with 1–2 actions, each with an owner", 0, "Change actually happens."],
        ["Retro produces 15 action items nobody owns", 1, "Nothing changes."],
        ["Technical deep-dive in stand-up with 8 people listening", 1, "Take it offline with the 2 people involved."],
        ["Meeting with no agenda gets declined or turned into a message", 0, "Protects focus time."]],
        explain: "Short, purposeful, with outcomes." },
      { t: "quiz", id: "tl9-x1", q: "Retro actions keep being forgotten. Fix?", options: ["Longer retros", "Fewer actions, each with an owner, reviewed at the start of the next retro", "Cancel retros", "More action items"], answer: 1, explain: "Close the loop." },
      { t: "points", items: ["Every meeting has a purpose and an outcome.", "Stand-up: board + blockers.", "Retros: 1–2 owned actions, followed up.", "Protect focus time."] },
      { t: "task", id: "tl9-t", text: "Suggest one change to your next stand-up or retro and see if it helps." }
    ] },
  { id: "tl10", title: "Talking to the business", sub: "Stakeholders, trade-offs, saying no", minutes: 12, goal: "Explain technical issues in business terms and manage expectations.",
    blocks: [
      { t: "story", title: "Translate, don't lecture", text: [
        "Product owners, sales and customers don't care about Kafka vs Service Bus. They care about: when, how much, how risky, and what they get. Lead with the outcome, then the trade-offs, then (only if asked) the technical detail.",
        "Saying no is part of the job. Better: \"yes, if…\" (\"yes, if we move the reporting feature to next month\"). Always offer options." ] },
      { t: "match", id: "tl10-m1", title: "Tech-speak → business-speak", prompt: "Match each technical statement to how you'd say it to the business.", pairs: [["\"We have N+1 queries in the vessel API\"", "The fleet screen takes 8 s for big customers; a 3-day fix gets it under 1 s"], ["\"No integration tests on sync\"", "Sync changes carry a high risk of bugs at sea; we'd like 1 week to add safety checks"], ["\"We must upgrade Angular two majors\"", "We're losing security fixes; staying put raises risk each month"], ["\"Our deploys are manual\"", "Each release costs half a day and sometimes fails; automation saves ~4 days a month"]], explain: "Time, money, risk, customer impact." },
      { t: "scenario", id: "tl10-c1", title: "The 'small' request", prompt: "A product owner asks, the day before release: \"Can you just add export to Excel? It's small.\" It isn't (permissions, big data, mobile). Your answer?", choices: [
        ["\"Sure\" and work late", false, "Risky release, and \"small\" requests keep coming."],
        ["\"No\"", false, "Closes the conversation without understanding the need."],
        ["Ask what problem the export solves, explain what it really involves, and offer options: a CSV of the current page now, or the proper export next sprint", true, "Understand the need, show the real cost, give choices."]] },
      { t: "quiz", id: "tl10-x1", q: "Structure for explaining a technical problem to a manager?", options: ["Start with the architecture", "Impact first, then options with trade-offs, then a recommendation", "Only details", "Send the stack trace"], answer: 1, explain: "Bottom line first." },
      { t: "points", items: ["Impact first: time, money, risk, customers.", "\"Yes, if…\" instead of a flat no.", "Always offer options and a recommendation.", "Ask what problem a request solves."] },
      { t: "task", id: "tl10-t", text: "Rewrite one current technical concern of yours as a 3-sentence business message." }
    ] }
  ] },
{ id: "u4", title: "Unit 4 · Delivery and growth", name: "Lead through hard moments", blurb: "Incidents, interviews, leading with AI, capstone.", badge: "Team Multiplier",
  lessons: [
  { id: "tl11", title: "Leading an incident", sub: "Calm, roles, blameless postmortems", minutes: 12, goal: "Coordinate an incident and learn from it without blame.",
    blocks: [
      { t: "story", title: "The calm person in the room", text: [
        "When production breaks, the most useful person isn't always the best debugger. It's the one who organises: an <b>incident lead</b> who coordinates, someone who investigates, someone who communicates with users and management. Restore service first (rollback, flag off), find the root cause after.",
        "Then a <b>blameless postmortem</b>: what happened, why the system allowed it, and what changes make it less likely or less harmful. People who fear blame hide information, and then the same incident happens again." ] },
      { t: "order", id: "tl11-o1", title: "Incident flow", prompt: "Put these in order.", steps: ["Acknowledge and declare an incident; open a channel", "Assign roles: lead, investigator, communicator", "Assess impact (who, how many, since when)", "Mitigate: roll back, turn off the flag, scale up", "Communicate status at regular intervals", "Confirm recovery; close the incident", "Blameless postmortem within a few days, with owned actions"], hint: "Organise, contain, communicate, then learn.", explain: "Mitigation before root cause; learning after." },
      { t: "sort", id: "tl11-s1", title: "Blameless or blaming?", prompt: "Sort these postmortem statements.", buckets: ["Blameless", "Blaming"], short: ["Blameless", "Blaming"], items: [
        ["\"Ravi deployed a broken migration.\"", 1, "Names a person, teaches nothing."],
        ["\"The migration ran without a staging step because the pipeline allowed skipping it.\"", 0, "Finds the system gap."],
        ["\"Alerts fired 40 minutes after errors started; we'll add an error-rate alert.\"", 0, "Concrete improvement."],
        ["\"People need to be more careful.\"", 1, "Not an action."]],
        explain: "Ask \"how did the system let this happen?\", not \"who did it?\"" },
      { t: "quiz", id: "tl11-x1", q: "First priority during an incident?", options: ["Find the root cause", "Restore service for users (mitigate)", "Write the postmortem", "Find who caused it"], answer: 1, explain: "Stop the bleeding first." },
      { t: "points", items: ["Roles: lead, investigator, communicator.", "Mitigate first, root cause later.", "Regular status updates.", "Blameless postmortems with owned actions."] },
      { t: "task", id: "tl11-t", text: "Write a one-page incident checklist for your team (roles, channel, rollback steps)." }
    ] },
  { id: "tl12", title: "Interviewing and leading with AI", sub: "Hiring well, using AI well", minutes: 13, goal: "Run fair technical interviews and set healthy AI practices for the team.",
    blocks: [
      { t: "story", title: "Two lead jobs that are changing fast", text: [
        "<b>Interviewing:</b> use a structured process (same questions, a scoring rubric, written notes before discussing) so decisions are fair and comparable. Prefer realistic tasks (debug this, review this PR, design this small feature) over puzzles. In the AI era, test judgment: can they spot what's wrong in AI-generated code?",
        "<b>Leading with AI:</b> AI assistants make the team faster, but only with guard rails. Agree on what goes into prompts (no secrets, no customer personal data), keep human review for every change, keep a shared CLAUDE.md / prompt library, and make sure juniors still learn the fundamentals." ] },
      { t: "sort", id: "tl12-s1", title: "Good practice or risk?", prompt: "Sort these.", buckets: ["Good practice", "Risk"], short: ["Good", "Risk"], items: [
        ["Interview task: review a PR with 4 planted bugs (some AI-generated)", 0, "Tests real judgment."],
        ["Deciding on a candidate based on \"gut feeling\" in a hallway chat", 1, "Inconsistent and biased."],
        ["Scoring rubric written before the interviews", 0, "Fair comparisons."],
        ["Team shares a CLAUDE.md with conventions and commands", 0, "Consistent AI output across the team."],
        ["Pasting production customer data into an AI tool to debug", 1, "Data protection risk. Use synthetic or masked data."],
        ["Merging AI-generated code without review because \"the AI tested it\"", 1, "Same review standard for all code."]],
        explain: "Structure for interviews; guard rails for AI." },
      { t: "scenario", id: "tl12-c1", title: "The junior who only prompts", prompt: "A junior ships quickly with AI but can't explain their own PRs and struggles when the AI is wrong. What do you do?", choices: [
        ["Ban AI for juniors", false, "They'll fall behind on a tool everyone uses."],
        ["Keep AI, but require them to explain each PR in their own words, do some tasks without AI as practice, and pair on debugging", true, "Use the tool, but build the understanding that lets them judge it."],
        ["Nothing: output is output", false, "They'll hit a ceiling, and risky code will slip through."]] },
      { t: "quiz", id: "tl12-x1", q: "Most predictive interview format for a developer role?", options: ["Brain teasers", "A realistic work-sample task with a structured rubric", "Unstructured chat", "Trivia about syntax"], answer: 1, explain: "Close to the real job, scored consistently." },
      { t: "points", items: ["Structured interviews: same questions, rubric, notes first.", "Realistic tasks; test judgment of AI output.", "AI guard rails: no secrets/personal data, human review, shared conventions.", "Make sure juniors still learn fundamentals."] },
      { t: "task", id: "tl12-t", text: "Draft a team AI usage guideline: 5 rules on one page." }
    ] },
  { id: "tl13", title: "Capstone: your 90-day lead plan", sub: "Put it into practice", minutes: 20, goal: "Write and start a 90-day plan for acting as a lead.",
    blocks: [
      { t: "story", title: "Your plan", text: ["Whether or not you have the title yet, you can start doing the job. Write a 90-day plan: what you'll learn, what you'll improve for the team, and how you'll know it worked. Share it with your manager; it's also a strong case for growth." ] },
      { t: "order", id: "tl13-o1", title: "A 90-day plan shape", prompt: "Order the phases.", steps: ["Days 1–30: listen and learn: 1:1s with each teammate, map pain points, measure review time and deploy frequency", "Write down the top 3 problems with evidence; agree priorities with your manager", "Days 31–60: fix one process problem (e.g. review speed) and one technical one (e.g. flaky tests)", "Start writing ADRs and a team standards page", "Days 61–90: delegate one area fully; mentor one person with a growth goal", "Review the numbers again and share results"], hint: "Listen, decide, improve, multiply.", explain: "Evidence first earns the trust to change things." },
      { t: "task", id: "tl13-t1", text: "Write your 90-day plan (one page). Ask Claude to challenge it." },
      { t: "task", id: "tl13-t2", text: "Share it with your manager and agree how you'll measure success." },
      { t: "task", id: "tl13-t3", text: "Do the first step this week: schedule 1:1s or measure one metric." },
      { t: "quiz", id: "tl13-x1", q: "Why start with listening rather than changing things?", options: ["Politeness only", "You find the real problems and earn the trust needed to change them", "To delay work", "It's required by HR"], answer: 1, explain: "Changes without context and trust get resisted." },
      { t: "points", items: ["Listen → prioritise with evidence → improve → delegate and mentor.", "Measure before and after.", "Then take the Final exam tab."] }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Tech Lead Track final exam", pass: 80, questions: [
  { topic: "Role", q: "A lead's value is mainly…", options: ["Personal lines of code", "The team's output and growth", "Number of meetings", "Knowing everything"], answer: 1, explain: "Multiplier, not adder." },
  { topic: "Role", q: "You keep taking the hardest stories and reviews pile up. Better?", options: ["Work weekends", "Pair on hard stories and keep time for reviews and unblocking", "Stop reviewing", "Hire more"], answer: 1, explain: "Stay off the critical path." },
  { topic: "Estimation", q: "A good estimate looks like…", options: ["\"Two weeks\"", "\"2–4 weeks, assuming X; we'll know more after a 2-day spike\"", "\"It depends\"", "\"Soon\""], answer: 1, explain: "Range + assumptions." },
  { topic: "Estimation", q: "A promised date is unrealistic. Best response?", options: ["Accept and crunch", "Offer options: smaller scope by the date, full scope later, or more people with trade-offs", "Refuse", "Stay silent"], answer: 1, explain: "Scope, time, people." },
  { topic: "Breakdown", q: "Vertical slices mean…", options: ["Backend first, then frontend", "Each story goes through all layers and delivers something usable", "Splitting by developer", "One big release"], answer: 1, explain: "Early feedback." },
  { topic: "Design docs", q: "When is a design doc worth it?", options: ["Every change", "Decisions expensive to reverse or affecting others", "Never", "Only for UI"], answer: 1, explain: "Cheap thinking before costly code." },
  { topic: "Design docs", q: "Most valuable part of an ADR?", options: ["Date", "Options considered and why", "Author", "Formatting"], answer: 1, explain: "Stops re-arguing." },
  { topic: "Reviews", q: "Stop repeating the same style comments by…", options: ["Commenting louder", "Automating with lint/format and documenting standards", "Rejecting PRs", "Skipping review"], answer: 1, explain: "Machines enforce style." },
  { topic: "Reviews", q: "A reviewer is harsh and juniors avoid him. You…", options: ["Ignore it", "Give private, specific feedback about the impact and agree on a style", "Remove him", "Publicly criticise him"], answer: 1, explain: "Private and specific." },
  { topic: "Tech debt", q: "Best way to get time for tech debt?", options: ["\"The code is ugly\"", "Show its cost in time, incidents or money, with a plan and a measure", "Hide refactors in stories", "Wait"], answer: 1, explain: "Business language." },
  { topic: "Tech debt", q: "Which debt first?", options: ["Ugliest code", "Code changed often that causes slowdowns or incidents", "Oldest code", "Random"], answer: 1, explain: "Highest interest." },
  { topic: "Feedback", q: "SBI stands for…", options: ["Situation, Behaviour, Impact", "Sprint, Backlog, Issue", "Start, Build, Iterate", "Speak, Be, Inspire"], answer: 0, explain: "Keeps feedback specific." },
  { topic: "Mentoring", q: "A junior has been stuck all day. Best?", options: ["Fix it yourself", "Debug together with questions; set a 'stuck 1–2 h → ask' norm", "Let them struggle", "Reassign the ticket"], answer: 1, explain: "Teach and set a norm." },
  { topic: "Delegation", q: "Delegating to a senior developer means giving…", options: ["Step-by-step instructions", "The problem, outcome and constraints; they choose how", "Nothing", "Only easy tasks"], answer: 1, explain: "Match support to experience." },
  { topic: "Meetings", q: "Retro actions keep getting forgotten. Fix?", options: ["More actions", "1–2 actions with owners, checked next retro", "Longer retros", "Cancel retros"], answer: 1, explain: "Close the loop." },
  { topic: "Stakeholders", q: "Explaining a technical problem to a manager, start with…", options: ["Architecture", "Impact on time, money, risk or customers", "Code snippets", "Jargon"], answer: 1, explain: "Bottom line first." },
  { topic: "Stakeholders", q: "A 'small' last-minute request isn't small. You…", options: ["Say yes and crunch", "Ask the real need, explain cost, offer options", "Say no flatly", "Ignore it"], answer: 1, explain: "Understand and offer choices." },
  { topic: "Incidents", q: "First priority in an incident?", options: ["Root cause", "Restore service (mitigate)", "Postmortem", "Blame"], answer: 1, explain: "Stop the bleeding." },
  { topic: "Incidents", q: "A blameless postmortem asks…", options: ["Who did it?", "How did the system allow this, and what will we change?", "Who to fire?", "Nothing"], answer: 1, explain: "Fix systems." },
  { topic: "Hiring", q: "Most predictive interview?", options: ["Brain teasers", "Realistic work sample + structured rubric", "Unstructured chat", "Syntax trivia"], answer: 1, explain: "Close to the real job." },
  { topic: "AI", q: "Healthy team AI rule?", options: ["Paste customer data to debug faster", "Same human review for AI-generated code; no secrets or personal data in prompts", "Merge AI code without review", "Ban AI"], answer: 1, explain: "Guard rails." },
  { topic: "AI", q: "A junior can't explain their AI-written PRs. You…", options: ["Ban AI", "Require explanations, some no-AI practice, and pair on debugging", "Ignore", "Fire them"], answer: 1, explain: "Build understanding." },
  { topic: "Plan", q: "First 30 days as a new lead should focus on…", options: ["Rewriting the architecture", "Listening, 1:1s, measuring and finding the real problems", "Changing every process", "Hiring"], answer: 1, explain: "Evidence and trust first." },
  { topic: "Role", q: "\"I don't know, I'll find out\" from a lead is…", options: ["Weak", "Honest and builds trust", "Unprofessional", "Forbidden"], answer: 1, explain: "Credibility through honesty." },
  { topic: "Metrics", q: "Use team delivery metrics to…", options: ["Rank individuals", "Find bottlenecks and check whether changes helped", "Set bonuses", "Nothing"], answer: 1, explain: "Improve the system." },
  { topic: "Requirements", q: "Which acceptance criterion is testable?", options: ["The page should be fast", "Given no certificates expire in 60 days, then show 'Nothing expiring'", "Handle errors properly", "Works like the old system"], answer: 1, explain: "Specific and checkable." }
] };
