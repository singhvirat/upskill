/* ================= Git + Azure DevOps: course content ================= */
const COURSE = {
  key: "git-course",
  title: "Git + Azure DevOps",
  tagline: "Branches, pull requests and pipelines without fear",
  accent: ["#c2410c", "#fbe9dd", "#f0975e", "#36210f"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Git + Azure DevOps</title>',
  heroEyebrow: "The tools you touch every day",
  heroTitle: "Never fear git again",
  heroText: "16 lessons on how Git really works, undoing anything, great pull requests, branch policies, and Azure Pipelines for web, Node and mobile apps. Finish with a real release from story to production.",
  cheers: ["Clean history, happy team.", "One less \"how do I undo this?\" moment.", "Your PRs just got easier to review.", "Pipelines: green."],
  levels: [{ name: "Committer", xp: 0 }, { name: "Brancher", xp: 120 }, { name: "Rebaser", xp: 280 }, { name: "Reviewer", xp: 450 }, { name: "Pipeline Builder", xp: 650 }, { name: "Release Captain", xp: 850 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
{ id: "u1", title: "Unit 1 · Git without fear", name: "Understand and undo", blurb: "How Git really works, branching strategies, merge vs rebase, undoing anything.", badge: "Git Confident",
  lessons: [
  { id: "git1", title: "How Git really works", sub: "Snapshots, commits, branches, HEAD", minutes: 12, goal: "Picture what Git does, so commands stop feeling like magic.",
    blocks: [
      { t: "story", title: "A photo album, not a diary", text: [
        "Git doesn't store \"changes\". Every commit is a <b>snapshot</b> of your whole project, like a photo, with a note (the message) and a pointer to the photo before it (its parent).",
        "A <b>branch</b> is just a sticky note on one photo. When you commit, Git takes a new photo and moves your sticky note forward. <b>HEAD</b> is \"the sticky note you're holding right now\".",
        "Once you see branches as cheap sticky notes, creating, switching and deleting them stops being scary." ] },
      { t: "code", title: "The three places your changes live", code: `working folder  --git add-->  staging area  --git commit-->  repository (history)

git status              # what changed, what's staged
git add -p              # stage piece by piece (review your own diff!)
git commit -m "Add flag filter to vessel list (#4521)"
git log --oneline --graph --all   # see the photo album`, lang: "bash" },
      { t: "match", id: "git1-m1", title: "Git words → plain meaning", prompt: "Match each term.", pairs: [["Commit", "A snapshot of the project with a message and a parent"], ["Branch", "A movable label pointing at a commit"], ["HEAD", "The commit/branch you currently have checked out"], ["Staging area", "The changes you've chosen for the next commit"], ["Remote (origin)", "The shared copy of the repo, e.g. Azure Repos"]], explain: "Everything else in Git is built from these five ideas." },
      { t: "quiz", id: "git1-x1", q: "You create a new branch. What does Git actually do?", options: ["Copies all the files", "Creates a small label pointing at the current commit", "Uploads to the server", "Makes a zip backup"], answer: 1, explain: "That's why branches are instant and free. Use lots of short-lived ones." },
      { t: "quiz", id: "git1-x2", q: "Why use <code>git add -p</code> instead of <code>git add .</code>?", options: ["It's faster", "You review each change before staging it, and keep debug code or unrelated edits out of the commit", "It pushes too", "It's required by Azure"], answer: 1, explain: "Your first code review is your own." },
      { t: "points", items: ["Commits are snapshots; branches are labels; HEAD is where you are.", "Working folder → staging → history.", "Review your own diff with git add -p."] },
      { t: "task", id: "git1-t", text: "Run <code>git log --oneline --graph --all</code> in your main repo and find where your current branch split from main." }
    ] },
  { id: "git2", title: "Branching strategies", sub: "Trunk-based vs GitFlow", minutes: 11, goal: "Choose a branching model that keeps merges small and releases calm.",
    blocks: [
      { t: "story", title: "Short trips, not long voyages", text: [
        "A branch that lives for 3 days merges easily. A branch that lives for 3 months turns into a week of merge conflicts and surprises.",
        "<b>Trunk-based development</b> keeps everyone close to <code>main</code>: short-lived feature branches (hours to a few days), merged through PRs, with unfinished work hidden behind feature flags. <b>GitFlow</b> uses long-lived develop and release branches. It suits slow, scheduled releases but adds merge overhead." ] },
      { t: "sort", id: "git2-s1", title: "Helps or hurts?", prompt: "Sort these habits.", buckets: ["Keeps merges easy", "Causes merge pain"], short: ["Easy", "Pain"], items: [
        ["One branch per user story, merged within days", 0, "Small and short-lived."],
        ["A \"big refactor\" branch open for 2 months", 1, "Everyone else's changes pile up against it."],
        ["Merging main into your branch (or rebasing) daily", 0, "You resolve small conflicts early."],
        ["Unfinished feature merged behind a feature flag", 0, "Code integrates continuously; users don't see it yet."],
        ["Two developers editing the same file on separate long branches", 1, "Conflicts grow every day."],
        ["Branch names like <code>feature/4521-flag-filter</code>", 0, "Traceable to the work item, easy to clean up."]],
        explain: "Short-lived branches are the single biggest factor in painless merging." },
      { t: "code", title: "A daily rhythm", code: `git switch main && git pull
git switch -c feature/4521-flag-filter
# ...work, small commits...
git fetch origin
git rebase origin/main        # or: git merge origin/main
git push -u origin feature/4521-flag-filter   # then open a PR`, lang: "bash" },
      { t: "quiz", id: "git2-x1", q: "Your feature isn't finished but the team merges to main daily. What lets you merge safely?", options: ["Don't merge until done", "A feature flag that keeps it switched off", "Comment out the code", "A separate repo"], answer: 1, explain: "Deploying code and releasing a feature become separate decisions." },
      { t: "points", items: ["Short-lived branches, merged through PRs.", "Sync with main daily.", "Feature flags for unfinished work.", "Name branches after work items."] },
      { t: "task", id: "git2-t", text: "Check your team's open branches in Azure Repos. How many are older than two weeks? Ask whether they can be merged or deleted." }
    ] },
  { id: "git3", title: "Merge, rebase and squash", sub: "Three ways to combine work", minutes: 13, goal: "Know what each does to history, and when to use it.",
    blocks: [
      { t: "story", title: "Three ways to tell a story", text: [
        "<b>Merge</b> keeps the real story: \"these two lines of work happened in parallel, then joined\". It adds a merge commit.",
        "<b>Rebase</b> rewrites your commits as if you'd started from the latest main, producing a straight line. Clean, but it creates new commits, so never rebase commits others are already using.",
        "<b>Squash</b> turns all of a PR's commits into one tidy commit on main. Popular for PRs, because main reads like a list of finished stories." ] },
      { t: "code", title: "Tidy up before the PR", code: `git fetch origin
git rebase origin/main            # replay my commits on the latest main
# conflict? fix the files, then:
git add <files> && git rebase --continue
# changed your mind?
git rebase --abort

# Fix a commit you made earlier, then fold it in automatically
git commit --fixup <commit-id>
git rebase -i --autosquash origin/main

# after rebasing an already-pushed branch (your own branch only!):
git push --force-with-lease`, lang: "bash", note: "<code>--force-with-lease</code> refuses to overwrite work someone else pushed meanwhile. Never force-push to main." },
      { t: "scenario", id: "git3-c1", title: "The shared branch", prompt: "You and a colleague both push to <code>feature/4600-cert-alerts</code>. You want a cleaner history. Should you rebase it and force-push?", choices: [
        ["Yes: rebase and force-push", false, "Your colleague's local branch now points at commits that no longer exist. Their next push or pull becomes a mess."],
        ["No: on a shared branch, merge main in instead, and let the PR squash at the end", true, "Golden rule: rebase only commits nobody else has. Squash-on-merge still gives main a clean history."],
        ["Delete the branch and start again", false, "That loses work."]] },
      { t: "match", id: "git3-m1", title: "Azure DevOps PR merge types", prompt: "Azure Repos offers several ways to complete a PR. Match each to its result.", pairs: [["Merge (no fast-forward)", "Keeps all commits plus a merge commit"], ["Squash commit", "One commit on main for the whole PR"], ["Rebase and fast-forward", "Your commits replayed on main, straight line, no merge commit"], ["Semi-linear merge", "Rebase first, then add a merge commit"]], explain: "Teams usually pick one by branch policy. Squash is the most common for feature PRs." },
      { t: "quiz", id: "git3-x1", q: "What does <code>--force-with-lease</code> protect you from?", options: ["Merge conflicts", "Overwriting commits someone else pushed since you last fetched", "Large files", "Wrong commit messages"], answer: 1, explain: "Plain --force would silently delete their work." },
      { t: "points", items: ["Merge keeps history; rebase straightens it; squash summarises it.", "Never rebase shared commits.", "--force-with-lease, never --force, and never on main."] },
      { t: "task", id: "git3-t", text: "Find out which merge type your team's branch policy uses for main, and why." }
    ] },
  { id: "git4", title: "Undo anything", sub: "restore, revert, reset, reflog, bisect", minutes: 14, goal: "Recover from any Git mistake calmly.",
    blocks: [
      { t: "story", title: "Git almost never loses anything", text: [
        "Most Git panic comes from thinking work is gone. It almost never is. Every commit you've made, even after a bad reset, is still in the <b>reflog</b> for weeks.",
        "The trick is picking the right undo: is the mistake uncommitted, committed but not pushed, or already pushed and shared?" ] },
      { t: "table", title: "Pick the right undo", head: ["Situation", "Command", "Safe on shared history?"], rows: [
        ["Throw away uncommitted changes to a file", "<code>git restore &lt;file&gt;</code>", "n/a (local only)"],
        ["Unstage a file", "<code>git restore --staged &lt;file&gt;</code>", "n/a"],
        ["Fix the last commit's message or add a forgotten file (not pushed)", "<code>git commit --amend</code>", "No: only before pushing"],
        ["Undo a commit that's already pushed/shared", "<code>git revert &lt;commit&gt;</code>", "Yes: adds a new \"undo\" commit"],
        ["Move my branch back, keeping changes (not pushed)", "<code>git reset --soft HEAD~1</code>", "No"],
        ["Find a commit I \"lost\" after reset/rebase", "<code>git reflog</code>, then <code>git switch -c rescue &lt;id&gt;</code>", "Yes"],
        ["Park unfinished work to switch branches", "<code>git stash</code> … <code>git stash pop</code>", "n/a"]] },
      { t: "scenario", id: "git4-c1", title: "The bad commit on main", prompt: "A commit merged to main yesterday broke the vessel list. Others have pulled since. How do you undo it?", choices: [
        ["git reset --hard to before it, then force-push main", false, "That rewrites shared history and breaks everyone's clones. Branch policies should block it anyway."],
        ["git revert the commit (in a PR), which adds a new commit that undoes it", true, "History stays honest and nobody's clone breaks. Fix forward properly afterwards."],
        ["Delete the repo and re-clone", false, "Doesn't undo anything on the server."]] },
      { t: "code", title: "Find the commit that broke it: git bisect", code: `git bisect start
git bisect bad                 # current version is broken
git bisect good v2.3.0         # this release was fine
# Git checks out a commit halfway; test it, then:
git bisect good    # or: git bisect bad
# ...repeat; Git finds the first bad commit in ~log2(N) steps
git bisect reset

# Automate it with a test script:
git bisect run npm test -- vessel-list`, lang: "bash", note: "1,000 commits take about 10 steps. Pair it with Claude: \"explain what this commit changed and why it broke X\"." },
      { t: "quiz", id: "git4-x1", q: "You ran <code>git reset --hard</code> and your last two commits vanished. How do you get them back?", options: ["They're gone", "git reflog shows where HEAD was; branch or reset back to that commit", "Ask Azure support", "git stash pop"], answer: 1, explain: "The reflog remembers every place HEAD has been, for weeks." },
      { t: "points", items: ["Shared history: revert. Local history: amend/reset.", "Lost commits live in the reflog.", "bisect finds the breaking commit fast."] },
      { t: "task", id: "git4-t", text: "Practise safely: in a throwaway clone, reset away a commit, then rescue it with git reflog." }
    ] }
  ] },
{ id: "u2", title: "Unit 2 · Azure Repos", name: "Pull requests that help", blurb: "Great PRs, reviews, branch policies.", badge: "Review Pro",
  lessons: [
  { id: "git5", title: "Pull requests people love to review", sub: "Small, clear, linked", minutes: 12, goal: "Write PRs that get reviewed fast and merged safely.",
    blocks: [
      { t: "story", title: "The 2,000-line PR", text: [
        "A 50-line PR gets careful comments within the hour. A 2,000-line PR gets \"LGTM\" two days later, because nobody can really review it. Bugs slip through big PRs.",
        "Great PRs are <b>small</b> (one story or less), <b>explained</b> (what, why, how to test), <b>linked</b> to the work item, and <b>green</b> before anyone is asked to look." ] },
      { t: "code", title: "A PR description template", code: `## What
Adds a flag filter to the vessel list (web only).

## Why
US 4521: office staff need to see only Panama-flagged vessels for port-state checks.

## How to test
1. Open /vessels, choose "PA" in the Flag dropdown
2. Refresh: the filter stays (URL ?flag=PA)
3. Choose "All": filter resets

## Notes for reviewers
- New endpoint GET /api/v2/vessels/flags (additive, mobile unaffected)
- Screenshots attached

Work item: #4521`, lang: "markdown", note: "Save it as <code>.azuredevops/pull_request_template.md</code> in the repo and Azure Repos pre-fills every new PR with it." },
      { t: "sort", id: "git5-s1", title: "Good PR or problem PR?", prompt: "Sort these.", buckets: ["Good PR habit", "Problem"], short: ["Good", "Problem"], items: [
        ["PR touches one story, ~200 lines", 0, "Reviewable in one sitting."],
        ["\"Misc fixes\" with no description", 1, "Reviewers must reverse-engineer intent."],
        ["Formatting changes to 40 files mixed into a feature PR", 1, "Hides the real change. Separate formatting PRs."],
        ["Draft PR opened early to get feedback on the approach", 0, "Cheap course correction."],
        ["Linked work item and screenshots for UI changes", 0, "Context in one place."],
        ["Asking for review while the build is red", 1, "Fix CI first; respect reviewers' time."]],
        explain: "Aim for PRs a colleague can review well in 15–30 minutes." },
      { t: "quiz", id: "git5-x1", q: "How do you link an Azure Boards work item to a PR?", options: ["You can't", "Mention it as #4521 in the description or commit message, or add it in the PR's Work items section", "Put it in the branch name only", "Email the reviewer"], answer: 1, explain: "Linked work items show up in the PR and can be auto-completed when it merges." },
      { t: "points", items: ["Small, explained, linked, green.", "Use a PR template.", "Draft PRs for early feedback."] },
      { t: "task", id: "git5-t", text: "Add a pull_request_template.md to one repo (with your team's agreement)." }
    ] },
  { id: "git6", title: "Branch policies and reviews", sub: "Guard rails for main", minutes: 12, goal: "Protect main with policies, and review code well.",
    blocks: [
      { t: "story", title: "The gate before the harbour", text: [
        "Ships don't enter port without a pilot and permission. Branch policies are the same for <code>main</code>: nothing gets in without passing checks and at least one other person's approval.",
        "In Azure Repos they're set per branch: minimum reviewers, a build that must pass, linked work items, all comments resolved, and which merge types are allowed." ] },
      { t: "match", id: "git6-m1", title: "Policy → what it prevents", prompt: "Match each branch policy.", pairs: [["Require a minimum number of reviewers", "Unreviewed code reaching main"], ["Build validation", "Merging code that doesn't build or fails tests"], ["Check for linked work items", "Changes nobody can trace to a requirement"], ["Check for comment resolution", "Merging while review questions are still open"], ["Limit merge types", "An inconsistent, messy main history"]], explain: "Together they make \"main is always releasable\" realistic." },
      { t: "spot", id: "git6-sp", title: "Review this diff", prompt: "A teammate's PR adds an endpoint. Click every line a good reviewer should comment on.", hint: "Look for secrets, missing checks, leftovers, and breaking changes.", lines: [
        ["+ router.get('/vessels/:id/certificates', async (req, res) => {", false, ""],
        ["+   const apiKey = 'sk_live_51Hx...';", true, "A secret committed to the repo. Move it to a secret store and rotate it."],
        ["+   const certs = await certRepo.findByVessel(req.params.id);", true, "No check that the user may see this vessel (tenant/permission)."],
        ["+   console.log('certs', certs);", true, "Debug logging left in, possibly with personal data."],
        ["+   res.json(certs);", false, ""],
        ["+ });", false, ""],
        ["- export interface CertificateDto { expiresOn: string; }", false, ""],
        ["+ export interface CertificateDto { expiryDate: string; }", true, "Renames a field that old mobile apps read: a breaking change."]] },
      { t: "quiz", id: "git6-x1", q: "What's the most useful kind of review comment?", options: ["\"This is wrong\"", "Specific and kind, with the reason and a suggestion, and marked as must-fix or optional", "Rewriting the code yourself without asking", "Approving without reading"], answer: 1, explain: "Clear severity helps the author prioritise; reasons help them learn." },
      { t: "points", items: ["Protect main: reviewers, build validation, work items, comment resolution, merge type.", "Review for correctness, security, breaking changes, then style.", "Be specific and kind; label must-fix vs optional."] },
      { t: "task", id: "git6-t", text: "Open your repo's Branch policies for main and list which are on. Suggest one that's missing." }
    ] }
  ] },
{ id: "u3", title: "Unit 3 · Azure Pipelines", name: "Automate build and release", blurb: "YAML pipelines, secrets, environments, mobile and web builds.", badge: "Pipeline Builder",
  lessons: [
  { id: "git7", title: "YAML pipelines from scratch", sub: "Triggers, stages, jobs, steps", minutes: 14, goal: "Read and write an Azure Pipelines YAML file.",
    blocks: [
      { t: "story", title: "A recipe the robot follows", text: [
        "A pipeline is a recipe in a YAML file inside your repo: when to run (<b>trigger</b>), on which machine (<b>pool/agent</b>), and what to do (<b>stages → jobs → steps</b>).",
        "Because it lives in the repo, pipeline changes go through PRs like code, and every branch can have its own version." ] },
      { t: "code", title: "A real Node + Angular pipeline", code: `trigger:
  branches: { include: [ main ] }

pool:
  vmImage: ubuntu-latest

variables:
  npm_config_cache: $(Pipeline.Workspace)/.npm

stages:
- stage: Build
  jobs:
  - job: test_and_build
    steps:
    - task: NodeTool@0
      inputs: { versionSpec: '22.x' }
    - task: Cache@2
      inputs:
        key: 'npm | "$(Agent.OS)" | package-lock.json'
        path: $(npm_config_cache)
    - script: npm ci
    - script: npm run lint && npm test -- --watch=false
      displayName: Lint and test
    - script: npm run build -- --configuration production
      displayName: Build Angular
    - publish: dist/
      artifact: web`, lang: "yaml", note: "PR builds in Azure Repos come from the <b>Build validation</b> branch policy, not a <code>pr:</code> section (that's for GitHub/Bitbucket repos)." },
      { t: "order", id: "git7-o1", title: "Pipeline building blocks, biggest to smallest", prompt: "Order these from largest to smallest.", steps: ["Pipeline (the whole YAML file)", "Stage (e.g. Build, Deploy to Staging)", "Job (runs on one agent)", "Step (a script or task)"], hint: "A stage holds jobs; a job holds steps.", explain: "Jobs in a stage can run in parallel on different agents; steps in a job run in order on one agent." },
      { t: "quiz", id: "git7-x1", q: "Why use <code>npm ci</code> instead of <code>npm install</code> in pipelines?", options: ["It's shorter", "It installs exactly what package-lock.json says and fails if it doesn't match: reproducible builds", "It skips tests", "It's required by Azure"], answer: 1, explain: "The same inputs give the same build, every time." },
      { t: "quiz", id: "git7-x2", q: "What does the Cache@2 step do here?", options: ["Caches the build output for users", "Reuses the npm download cache between runs, keyed on package-lock.json", "Stores secrets", "Speeds up git clone"], answer: 1, explain: "Faster builds; the key changes when dependencies change." },
      { t: "points", items: ["Pipeline → stages → jobs → steps.", "npm ci + caching for fast, reproducible builds.", "Azure Repos PR builds come from branch policies."] },
      { t: "task", id: "git7-t", text: "Open your team's main pipeline YAML and label its stages, jobs and steps." }
    ] },
  { id: "git8", title: "Secrets, environments and approvals", sub: "Deploy safely", minutes: 13, goal: "Keep secrets out of YAML and gate deployments.",
    blocks: [
      { t: "story", title: "Keys in the safe, not on the noticeboard", text: [
        "Pipeline YAML is in git, so everyone with repo access can read it. Secrets (API keys, connection strings, signing certificates) must live elsewhere: <b>secret variables</b>, <b>variable groups</b> (optionally linked to <b>Azure Key Vault</b>), and <b>secure files</b> for certificates.",
        "Deployments go to <b>environments</b> (Staging, Production) that can require approvals and checks, so nothing reaches production without the right person saying yes." ] },
      { t: "code", title: "Secrets and a gated production deploy", code: `variables:
- group: fleet-api-prod          # variable group, can be linked to Key Vault

stages:
- stage: DeployProd
  dependsOn: Build
  jobs:
  - deployment: api
    environment: production      # approvals & checks are configured on the environment
    strategy:
      runOnce:
        deploy:
          steps:
          - script: ./deploy.sh
            env:
              DB_PASSWORD: $(DbPassword)   # secrets must be mapped into env explicitly`, lang: "yaml", note: "Secret variables are masked in logs and aren't passed to scripts unless you map them, a deliberate safety feature." },
      { t: "sort", id: "git8-s1", title: "Safe or risky pipeline setup?", prompt: "Sort these.", buckets: ["Safe", "Risky"], short: ["Safe", "Risky"], items: [
        ["Connection string written in the YAML file", 1, "Anyone with repo access can read it, forever, in history."],
        ["Variable group linked to Azure Key Vault", 0, "Secrets stay in the vault; rotation happens in one place."],
        ["Production environment requires approval from a lead", 0, "A human gate for the riskiest step."],
        ["<code>echo $(DbPassword)</code> \"to debug\"", 1, "Secrets can still leak in transformed form. Never print them."],
        ["Android keystore uploaded as a Secure File", 0, "That's what secure files are for."],
        ["One service connection with owner rights on the whole subscription", 1, "Least privilege: scope it to the resources it deploys."]],
        explain: "Treat the pipeline as part of your attack surface." },
      { t: "quiz", id: "git8-x1", q: "Where do you configure \"a lead must approve before production\"?", options: ["In the commit message", "On the production environment's approvals and checks", "In package.json", "In the PR template"], answer: 1, explain: "Approvals belong to the environment, so every pipeline that deploys there inherits them." },
      { t: "points", items: ["Secrets: secret variables, variable groups + Key Vault, secure files.", "Environments with approvals and checks gate deployments.", "Least privilege for service connections."] },
      { t: "task", id: "git8-t", text: "Check your pipelines for any secret written directly in YAML. If you find one, report it and rotate it." }
    ] },
  { id: "git9", title: "Pipelines for mobile and web", sub: "Android, iOS, Angular, Node", minutes: 14, goal: "Build and sign mobile apps in CI, and reuse pipeline pieces with templates.",
    blocks: [
      { t: "story", title: "Different ships, same harbour", text: [
        "Web, Node, Android and iOS builds look different, but they follow the same pattern: install tools, restore dependencies, test, build, sign, publish an artifact.",
        "iOS builds need a <b>macOS</b> agent; Android builds run on Linux. Signing keys live in <b>secure files</b>. <b>Templates</b> let several repos share the same, reviewed steps." ] },
      { t: "code", title: "Android and iOS jobs (starting point)", code: `jobs:
- job: android
  pool: { vmImage: ubuntu-latest }
  steps:
  - task: DownloadSecureFile@1
    name: keystore
    inputs: { secureFile: fleet-release.jks }
  - script: ./gradlew testDebugUnitTest bundleRelease
    env:
      KEYSTORE_PATH: $(keystore.secureFilePath)
      KEYSTORE_PASSWORD: $(KeystorePassword)
  - publish: app/build/outputs/bundle/release
    artifact: android

- job: ios
  pool: { vmImage: macos-latest }
  steps:
  - script: xcodebuild test -scheme FleetApp -destination 'platform=iOS Simulator,name=iPhone 16'
    displayName: iOS tests
  # signing: install the certificate and provisioning profile from secure files
  # (InstallAppleCertificate@2 / InstallAppleProvisioningProfile@1), then archive and export`, lang: "yaml", note: "Adjust scheme, simulator name and signing to your project; the simulator list on hosted macOS agents changes over time." },
      { t: "code", title: "Share steps across repos with a template", code: `# templates/node-ci.yml (in a shared repo)
parameters:
- name: nodeVersion
  default: '22.x'
steps:
- task: NodeTool@0
  inputs: { versionSpec: \${{ parameters.nodeVersion }} }
- script: npm ci && npm test

# in each service's azure-pipelines.yml
resources:
  repositories:
  - repository: templates
    type: git
    name: Platform/pipeline-templates
steps:
- template: node-ci.yml@templates`, lang: "yaml" },
      { t: "match", id: "git9-m1", title: "Which piece does the job?", prompt: "Match each need.", pairs: [["Build an iOS app", "A macOS agent"], ["Store the Android release keystore", "Secure files"], ["Same CI steps in 12 repos", "A YAML template from a shared repo"], ["Pass the built app to a later stage", "Publish a pipeline artifact"], ["Run Android, iOS and web builds at the same time", "Separate jobs in one stage"]], explain: "Same building blocks, different targets." },
      { t: "quiz", id: "git9-x1", q: "Why put shared CI steps in a template instead of copying YAML?", options: ["Templates run faster", "One reviewed source of truth: fix or improve it once, every pipeline gets it", "Required by Azure", "Copying is not allowed"], answer: 1, explain: "Copy-paste pipelines drift apart and hide old mistakes." },
      { t: "points", items: ["Same pattern for every platform: tools → deps → test → build → sign → artifact.", "iOS needs macOS agents; signing material in secure files.", "Templates keep many pipelines consistent."] },
      { t: "task", id: "git9-t", text: "Find out how your mobile apps are built and signed today. Is any step still done by hand on someone's laptop?" }
    ] }
  ] },
{ id: "u4", title: "Unit 4 · Capstone", name: "Ship it end to end", blurb: "One story from branch to production.", badge: "Release Captain",
  lessons: [
  { id: "git10", title: "Capstone: from story to production", sub: "Everything, together", minutes: 20, goal: "Prove the whole flow on a real story.",
    blocks: [
      { t: "story", title: "Your release", text: ["Take one real user story through the full flow: branch, small commits, PR with template and linked work item, policies passing, review, squash merge, pipeline to staging, approval, production, and a tag. Then write down what slowed you down." ] },
      { t: "order", id: "git10-o1", title: "The full flow", prompt: "Put the release flow in order.", steps: ["Create feature/<id>-name from the latest main", "Small commits; rebase on main daily", "Open a PR with template, linked work item, screenshots", "Build validation passes; reviewers approve; comments resolved", "Squash-merge to main", "Pipeline deploys to staging; smoke test", "Approval on the production environment; deploy", "Tag the release and close the work item"], hint: "Code → review → merge → deploy in stages.", explain: "That's continuous delivery with human gates where they matter." },
      { t: "task", id: "git10-t1", text: "Do the full flow on a real story at work." },
      { t: "task", id: "git10-t2", text: "Add one improvement to your team's setup: a PR template, a branch policy, a pipeline cache, or a shared template." },
      { t: "task", id: "git10-t3", text: "Write three lines in your notes: what slowed the release, and how to fix it next time." },
      { t: "quiz", id: "git10-x1", q: "After the release, a bug is found in production. With this flow, what's the safest quick fix?", options: ["Edit files on the server", "Revert the PR (or fix forward) through a new PR and the same pipeline", "Force-push main", "Disable the pipeline"], answer: 1, explain: "Every change, even an urgent one, goes through the same checked path." },
      { t: "points", items: ["Small PRs, protected main, automated pipelines, human gates for production.", "Then continue to Unit 5 (advanced), or take the Final exam tab."] }
    ] }
  ] },
{ id: "u5", title: "Unit 5 · Advanced", name: "Team-scale Git and DevOps", blurb: "Repo strategy, hooks, releases, multi-stage pipelines, quality gates and metrics.", badge: "DevOps Lead",
  lessons: [
  { id: "git11", title: "Monorepo or many repos?", sub: "Repo strategy, sparse checkout, LFS", minutes: 13, goal: "Choose a repo layout for a team with web, API and mobile apps.",
    blocks: [
      { t: "story", title: "One big house or a street of houses", text: [
        "A <b>monorepo</b> keeps the Angular app, Node APIs and shared libraries in one repo: one PR can change the API and its client together, and shared code is easy to reuse. The cost: bigger clones, and pipelines must be smart about building only what changed.",
        "<b>Many repos</b> (polyrepo) give each service its own history, permissions and pipeline. The cost: cross-repo changes need several PRs, and shared code travels as versioned packages." ] },
      { t: "sort", id: "git11-s1", title: "Which fits better?", prompt: "Sort each situation.", buckets: ["Monorepo helps", "Separate repos help"], short: ["Mono", "Poly"], items: [
        ["API and Angular client change together in most stories", 0, "One atomic PR instead of coordinated ones."],
        ["A vendor team must only see one service", 1, "Repo-level permissions are simpler."],
        ["Shared TypeScript DTOs used by web and API", 0, "No publish-and-bump dance."],
        ["Android and iOS apps with totally different toolchains and release teams", 1, "Little shared code, independent release cycles."],
        ["You want one place for lint rules and CI templates", 0, "Consistency is easier."]],
        explain: "Both work. What matters is matching how your code actually changes together." },
      { t: "code", title: "Make big repos fast", code: `# Clone without downloading every historical file version
git clone --filter=blob:none https://dev.azure.com/fleetops/Fleet/_git/platform

# Only check out the folders you work on
git sparse-checkout set apps/web libs/shared

# Large binaries (designs, test videos) in Git LFS, not normal git
git lfs track "*.psd" "*.mp4"

# Pipelines: build only what changed (Azure Pipelines path filters)
trigger:
  branches: { include: [ main ] }
  paths: { include: [ apps/api/*, libs/shared/* ] }`, lang: "bash" },
      { t: "quiz", id: "git11-x1", q: "In a monorepo, how do you stop every commit from rebuilding everything?", options: ["You can't", "Path filters / affected-project detection (e.g. Nx) so only changed projects build", "Disable CI", "Use bigger agents"], answer: 1, explain: "Build and test only what a change affects." },
      { t: "points", items: ["Monorepo when code changes together; polyrepo for independence and permissions.", "Partial clone + sparse checkout for big repos.", "Git LFS for large binaries.", "Path filters so pipelines build only what changed."] },
      { t: "task", id: "git11-t", text: "Look at your last 10 stories: how many needed PRs in more than one repo?" }
    ] },
  { id: "git12", title: "Hooks and commit conventions", sub: "Catch problems before the PR", minutes: 11, goal: "Automate checks on every commit and make history readable.",
    blocks: [
      { t: "story", title: "The checklist at the door", text: [
        "Git hooks run scripts at moments like commit or push. A <b>pre-commit</b> hook can format and lint only the changed files in seconds, so reviewers never comment on spacing again. A <b>commit-msg</b> hook can enforce a message style.",
        "<b>Conventional Commits</b> (<code>feat:</code>, <code>fix:</code>, <code>chore:</code>) make history scannable and let tools generate changelogs and version numbers. Hooks are a convenience; CI must still run the same checks, because hooks can be skipped." ] },
      { t: "code", title: "husky + lint-staged + commitlint", code: `// package.json
"scripts": { "prepare": "husky" },
"lint-staged": {
  "*.{ts,js}": ["eslint --fix", "prettier --write"],
  "*.{json,md,yml}": ["prettier --write"]
}

# .husky/pre-commit
npx lint-staged

# .husky/commit-msg
npx --no -- commitlint --edit "$1"

# good messages
feat(vessels): add flag filter to vessel list (#4521)
fix(sync): retry noon report upload after timeout
chore(deps): bump pg to 8.13`, lang: "js" },
      { t: "match", id: "git12-m1", title: "Prefix → meaning", prompt: "Match each Conventional Commit type.", pairs: [["feat", "A new feature users can see"], ["fix", "A bug fix"], ["refactor", "Code change that doesn't change behaviour"], ["chore", "Tooling, deps, housekeeping"], ["feat!: or BREAKING CHANGE:", "A change that breaks existing clients"]], explain: "Tools like semantic-release turn these into version bumps and changelogs." },
      { t: "quiz", id: "git12-x1", q: "Why must CI run lint and tests even if pre-commit hooks do?", options: ["It doesn't need to", "Hooks are local and can be skipped (--no-verify) or not installed", "CI is faster", "Hooks only work on Linux"], answer: 1, explain: "Hooks give fast feedback; CI is the guarantee." },
      { t: "points", items: ["pre-commit: lint/format only staged files.", "Conventional Commits for readable history and changelogs.", "CI repeats every check."] },
      { t: "task", id: "git12-t", text: "Propose lint-staged for one repo and time how long the hook takes." }
    ] },
  { id: "git13", title: "Releases, tags and hotfixes", sub: "Versions you can trust", minutes: 13, goal: "Release, tag and hotfix without chaos, especially for mobile apps.",
    blocks: [
      { t: "story", title: "Web ships daily, apps ship in versions", text: [
        "The Angular app and APIs can deploy from main many times a day. Mobile apps go through store review and live on phones for months, so you need <b>versions</b>: a tag for every release, release notes, and a way to fix an old version without shipping half-finished work from main.",
        "Common pattern: release from main with a <b>tag</b>; if a fix is urgent, create a short-lived <b>release branch from the tag</b>, cherry-pick the fix (which is also merged to main), and tag again." ] },
      { t: "code", title: "Tag, then hotfix an older release", code: `# Release 3.4.0 from main
git tag -a v3.4.0 -m "Fleet app 3.4.0"
git push origin v3.4.0

# Urgent bug in 3.4.0 while main already has 3.5 work
git switch -c release/3.4 v3.4.0
git cherry-pick <fix-commit-from-main>
git tag -a v3.4.1 -m "Hotfix: noon report crash"
git push origin release/3.4 v3.4.1

# Semantic versioning: MAJOR.MINOR.PATCH
#   breaking change -> MAJOR, new feature -> MINOR, fix -> PATCH`, lang: "bash" },
      { t: "order", id: "git13-o1", title: "Hotfix order", prompt: "Put the hotfix steps in order.", steps: ["Fix the bug on a branch from main and merge it via PR", "Create release/3.4 from tag v3.4.0", "Cherry-pick the fix commit", "Pipeline builds and tests the release branch", "Tag v3.4.1 and ship it", "Delete the release branch when no longer needed"], hint: "Fix lands on main first, so it's never lost.", explain: "Fixing main first means the bug can't come back in the next release." },
      { t: "quiz", id: "git13-x1", q: "Why fix on main first, then cherry-pick to the release branch?", options: ["Habit", "So the fix can't be forgotten and reappear in the next release", "Cherry-pick only works that way", "Faster builds"], answer: 1, explain: "Fixes that live only on a release branch get lost." },
      { t: "points", items: ["Tag every release; semantic versions.", "Hotfix from the tag on a short-lived release branch.", "Fix main first, cherry-pick to the release."] },
      { t: "task", id: "git13-t", text: "Check whether your mobile releases are tagged. Could you rebuild last month's version exactly?" }
    ] },
  { id: "git14", title: "Multi-stage pipelines and deployment strategies", sub: "Dev → staging → prod, safely", minutes: 14, goal: "Promote one build through environments and deploy without downtime.",
    blocks: [
      { t: "story", title: "Build once, deploy many", text: [
        "Build the artifact <b>once</b>, then promote the same artifact through Dev, Staging and Production. Rebuilding per environment means production runs something you never tested.",
        "Deployment strategies reduce risk: <b>blue-green</b> (switch traffic between two identical environments), <b>canary</b> (send a few percent of traffic to the new version first), and <b>deployment slots</b> in Azure App Service (deploy to a staging slot, warm it up, swap)." ] },
      { t: "code", title: "Promote one artifact through stages", code: `stages:
- stage: Build
  jobs:
  - job: build
    steps:
    - script: npm ci && npm test && npm run build
    - publish: dist
      artifact: api

- stage: Staging
  dependsOn: Build
  jobs:
  - deployment: deploy
    environment: staging
    strategy: { runOnce: { deploy: { steps: [ { script: ./deploy.sh staging } ] } } }

- stage: Production
  dependsOn: Staging
  condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
  jobs:
  - deployment: deploy
    environment: production        # approvals + checks live here
    strategy: { runOnce: { deploy: { steps: [ { script: ./deploy.sh production --slot staging && ./swap.sh } ] } } }`, lang: "yaml" },
      { t: "match", id: "git14-m1", title: "Strategy → what it gives you", prompt: "Match each strategy.", pairs: [["Blue-green", "Instant switch and instant rollback between two environments"], ["Canary", "New version tried on a small share of traffic first"], ["App Service slot swap", "Warm up the new version, then swap with no cold start"], ["Feature flag", "Code deployed but feature off until you choose"]], explain: "Combine them: canary for risk, flags for release control." },
      { t: "quiz", id: "git14-x1", q: "Why build once and promote, instead of building per environment?", options: ["Saves storage", "Production runs exactly the artifact you tested in staging", "Required by YAML", "Faster tests"], answer: 1, explain: "Rebuilds can pick up different dependencies or settings." },
      { t: "points", items: ["Build once; promote the artifact.", "Stages per environment, approvals on production.", "Blue-green, canary, slots for safe deploys.", "Database migrations must be backward compatible for zero-downtime deploys."] },
      { t: "task", id: "git14-t", text: "Check whether your pipeline rebuilds per environment. If yes, sketch the build-once version." }
    ] },
  { id: "git15", title: "Quality gates", sub: "Tests, coverage, scanning in the pipeline", minutes: 12, goal: "Make the pipeline block bad changes automatically.",
    blocks: [
      { t: "story", title: "Robots guarding the gate", text: [
        "A good PR pipeline checks more than \"it compiles\": unit and integration tests, lint, type checks, dependency vulnerability scans, secret scanning, and code analysis. Results show up on the PR, and failures block the merge through the build validation policy.",
        "Keep it fast (aim for under ~10 minutes) by running jobs in parallel and caching, or developers start working around it." ] },
      { t: "code", title: "Parallel quality jobs", code: `stages:
- stage: Verify
  jobs:
  - job: test
    steps:
    - script: npm ci && npm test -- --coverage
    - task: PublishTestResults@2
      inputs: { testResultsFiles: '**/junit.xml' }
    - task: PublishCodeCoverageResults@2
      inputs: { summaryFileLocation: 'coverage/cobertura-coverage.xml' }
  - job: lint_types
    steps:
    - script: npm ci && npm run lint && npx tsc --noEmit
  - job: security
    steps:
    - script: npm ci && npm audit --audit-level=high
    # plus your org's scanners, e.g. GitHub Advanced Security for Azure DevOps, SonarQube`, lang: "yaml" },
      { t: "sort", id: "git15-s1", title: "Useful gate or friction?", prompt: "Sort these pipeline rules.", buckets: ["Useful gate", "Mostly friction"], short: ["Useful", "Friction"], items: [
        ["Tests must pass before merge", 0, "The basic guarantee."],
        ["High-severity vulnerable dependency blocks merge", 0, "Catches known exploits early."],
        ["Secrets detected in the diff block merge", 0, "Cheaper than rotating a leaked key."],
        ["100% coverage required on every file", 1, "Leads to pointless tests. Look at coverage on changed code instead."],
        ["A 45-minute pipeline for every PR", 1, "People batch changes and skip it. Parallelise and cache."]],
        explain: "Gates should catch real problems quickly." },
      { t: "quiz", id: "git15-x1", q: "A sensible coverage rule?", options: ["100% everywhere", "Watch coverage of new/changed code and don't let it drop", "No tests needed", "Coverage only on Fridays"], answer: 1, explain: "Focus on the code you're changing." },
      { t: "points", items: ["Tests, lint, types, dependency and secret scanning on every PR.", "Publish results so they show in the PR.", "Fast pipelines through parallel jobs and caching."] },
      { t: "task", id: "git15-t", text: "Time your PR pipeline. What's the slowest job and could it run in parallel?" }
    ] },
  { id: "git16", title: "Measuring delivery: DORA metrics", sub: "Is the team actually getting better?", minutes: 11, goal: "Track four numbers that show delivery speed and stability.",
    blocks: [
      { t: "story", title: "Four numbers", text: [
        "The DORA research found four metrics that separate high-performing teams: <b>deployment frequency</b>, <b>lead time for changes</b> (commit to production), <b>change failure rate</b>, and <b>time to restore</b> service.",
        "Speed and stability go together: teams that deploy small changes often also fail less and recover faster. Use the numbers to improve the system, never to rank individuals." ] },
      { t: "match", id: "git16-m1", title: "Metric → how to improve it", prompt: "Match each metric to a typical improvement.", pairs: [["Deployment frequency", "Smaller PRs and automated deploys"], ["Lead time for changes", "Faster reviews and pipelines"], ["Change failure rate", "Better tests, canaries and feature flags"], ["Time to restore", "Good monitoring, easy rollback and runbooks"]], explain: "Each metric points at a different part of the process." },
      { t: "scenario", id: "git16-c1", title: "The leaderboard idea", prompt: "A manager wants a dashboard ranking developers by commits and PRs merged. Your advice?", choices: [
        ["Great idea, it motivates people", false, "People will split PRs artificially and avoid hard work. Gaming starts immediately."],
        ["Track team-level DORA metrics and use them to find bottlenecks, not to rank people", true, "Measure the system. Individual activity counts measure the wrong thing."],
        ["Don't measure anything", false, "Then you can't tell whether changes help."]] },
      { t: "quiz", id: "git16-x1", q: "Where can much of this data come from in Azure DevOps?", options: ["Manual spreadsheets only", "Pipeline runs, environment deployments, PRs and work items", "Email", "It's impossible"], answer: 1, explain: "Deployments to environments and linked work items give most of what you need." },
      { t: "points", items: ["Deploy frequency, lead time, change failure rate, time to restore.", "Speed and stability improve together.", "Team-level, for improvement; never for ranking people."] },
      { t: "task", id: "git16-t", text: "Estimate your team's four numbers for last month. Which one would you improve first?" }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Git + Azure DevOps final exam", pass: 80, questions: [
  { topic: "Basics", q: "What is a Git branch?", options: ["A copy of all files", "A movable label pointing at a commit", "A server folder", "A backup"], answer: 1, explain: "That's why branches are cheap." },
  { topic: "Basics", q: "Which command stages changes piece by piece so you can review them?", options: ["git add .", "git add -p", "git commit -a", "git push"], answer: 1, explain: "Review your own diff first." },
  { topic: "Branching", q: "Biggest single factor for painless merges?", options: ["Fast laptops", "Short-lived branches synced with main often", "GitFlow", "Long commit messages"], answer: 1, explain: "Small, frequent integration." },
  { topic: "Branching", q: "How do you merge unfinished work to main without users seeing it?", options: ["You can't", "A feature flag", "Comment it out", "A separate repo"], answer: 1, explain: "Deploy and release become separate." },
  { topic: "Rebase", q: "When must you NOT rebase?", options: ["On your own local branch", "On commits others have already pulled", "Before a PR", "After git fetch"], answer: 1, explain: "Rewriting shared history breaks their clones." },
  { topic: "Rebase", q: "Safest way to push a rebased branch you own?", options: ["git push --force", "git push --force-with-lease", "git push --delete", "Delete and recreate it"], answer: 1, explain: "It refuses to overwrite others' new commits." },
  { topic: "Merge types", q: "Which PR merge type puts one commit on main for the whole PR?", options: ["Merge (no fast-forward)", "Squash commit", "Rebase and fast-forward", "Semi-linear"], answer: 1, explain: "Main reads like a list of finished stories." },
  { topic: "Undo", q: "A bad commit is on main and others have pulled. Undo it with…", options: ["git reset --hard + force push", "git revert (via a PR)", "git stash", "git checkout ."], answer: 1, explain: "Revert adds an undo commit without rewriting history." },
  { topic: "Undo", q: "You lost commits after a hard reset. Where do you find them?", options: ["They're gone", "git reflog", "git stash list", "Azure backups"], answer: 1, explain: "The reflog records where HEAD has been." },
  { topic: "Undo", q: "Fastest way to find which of 800 commits broke a feature?", options: ["Read them all", "git bisect", "git blame on every file", "Revert them one by one"], answer: 1, explain: "Binary search: about 10 steps." },
  { topic: "PRs", q: "Which PR is easiest to review well?", options: ["2,000 lines across 3 stories", "~200 lines, one story, clear description and test steps", "No description, many formatting changes", "Opened while the build is red"], answer: 1, explain: "Small, explained, green." },
  { topic: "PRs", q: "Where does Azure Repos look for a default PR description template?", options: [".github/", ".azuredevops/pull_request_template.md (or the repo root/docs)", "package.json", "azure-pipelines.yml"], answer: 1, explain: "Every new PR is pre-filled from it." },
  { topic: "Policies", q: "Which branch policy blocks merging code that fails tests?", options: ["Minimum reviewers", "Build validation", "Comment resolution", "Linked work items"], answer: 1, explain: "The PR's build must pass." },
  { topic: "Reviews", q: "A PR renames a DTO field the mobile apps read. Review comment?", options: ["Nice rename", "Must-fix: breaking change for old app versions; add a new field instead", "Optional style note", "Approve"], answer: 1, explain: "Additive changes only for long-lived clients." },
  { topic: "Pipelines", q: "Order from largest to smallest?", options: ["Step → job → stage → pipeline", "Pipeline → stage → job → step", "Job → stage → step → pipeline", "Stage → pipeline → job → step"], answer: 1, explain: "Stages hold jobs; jobs hold steps." },
  { topic: "Pipelines", q: "Why npm ci in CI?", options: ["Prettier output", "Exact, reproducible installs from package-lock.json", "It skips tests", "It's the only option"], answer: 1, explain: "Same inputs, same build." },
  { topic: "Pipelines", q: "In Azure Repos, how are PR builds triggered?", options: ["A pr: section in YAML", "The Build validation branch policy", "A cron schedule", "Manually only"], answer: 1, explain: "pr: triggers are for GitHub/Bitbucket repos." },
  { topic: "Secrets", q: "Where should a production DB password for a pipeline live?", options: ["In the YAML", "A secret variable or a variable group linked to Key Vault", "In the README", "In a commit message"], answer: 1, explain: "Never in git." },
  { topic: "Environments", q: "Where do you require a lead's approval before production deploys?", options: ["PR template", "On the production environment's approvals and checks", "In the branch name", "In package.json"], answer: 1, explain: "Every pipeline deploying there inherits the gate." },
  { topic: "Mobile CI", q: "What does an iOS build need in Azure Pipelines?", options: ["A Windows agent", "A macOS agent, plus signing certificate and profile from secure files", "No agent", "Only Docker"], answer: 1, explain: "Xcode runs on macOS." },
  { topic: "Repos", q: "Make a huge repo fast to clone and work in?", options: ["Delete history", "Partial clone (--filter=blob:none) + sparse checkout", "Zip it", "Use FTP"], answer: 1, explain: "Download and check out only what you need." },
  { topic: "Hooks", q: "Why repeat hook checks in CI?", options: ["No reason", "Hooks are local and can be skipped", "CI is cheaper", "Hooks can't lint"], answer: 1, explain: "CI is the guarantee." },
  { topic: "Releases", q: "Hotfixing 3.4.0 while main has unreleased 3.5 work?", options: ["Release main as 3.4.1", "Branch from tag v3.4.0, cherry-pick the fix (merged to main first), tag v3.4.1", "Edit the tag", "Force-push main back"], answer: 1, explain: "Ship only the fix." },
  { topic: "Deploys", q: "\"Build once, promote\" means…", options: ["One build per environment", "The same tested artifact goes to staging and production", "Only build on Fridays", "No staging"], answer: 1, explain: "Production runs what you tested." },
  { topic: "Metrics", q: "DORA metrics should be used to…", options: ["Rank developers", "Find and fix bottlenecks in the team's delivery system", "Set bonuses", "Replace reviews"], answer: 1, explain: "Measure the system, not people." }
] };
