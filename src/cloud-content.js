/* ================= Cloud & DevOps on Azure: course content ================= */
const COURSE = {
  key: "cloud-course",
  title: "Cloud & DevOps on Azure",
  tagline: "How your software actually runs: Azure, containers, Infrastructure as Code, monitoring and cost",
  accent: ["#0369a1", "#dcf0fb", "#5ab8e8", "#0d2738"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Cloud & DevOps on Azure</title>',
  heroEyebrow: "From code to production",
  heroTitle: "Own your code all the way to production",
  heroText: "14 lessons on Azure fundamentals, choosing compute, data and networking, Docker, Docker Compose, Kubernetes concepts, Azure Container Apps, Bicep, CI/CD to Azure, monitoring with Application Insights, reliability and cost. The capstone containerises the AI starter project and deploys it with Infrastructure as Code.",
  cheers: ["Shipped, observed, affordable.", "One less 'works on my machine'.", "Infrastructure you can review in a PR.", "Production-ready thinking."],
  levels: [{ name: "Local Dev", xp: 0 }, { name: "Container Builder", xp: 130 }, { name: "Cloud User", xp: 300 }, { name: "Infra Coder", xp: 480 }, { name: "Operator", xp: 680 }, { name: "Platform Minded", xp: 900 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
/* ===================== UNIT 1 ===================== */
{ id: "u1", title: "Unit 1 · Azure foundations", name: "How the cloud is organised", blurb: "Core concepts, choosing compute, data services, networking and identity.", badge: "Cloud User",
  lessons: [
  { id: "cl1", title: "How Azure is organised", sub: "Subscriptions, resource groups, regions, identity", minutes: 13, goal: "Understand the building blocks every Azure conversation assumes.",
    blocks: [
      { t: "story", title: "Someone else's data centre, with rules", text: [
        "Azure is a huge set of services you rent by the hour or by usage. Everything you create is a <b>resource</b> (a database, an app, a storage account) inside a <b>resource group</b> (a folder you can deploy, secure and delete together) inside a <b>subscription</b> (the billing and access boundary). Resources live in a <b>region</b>; many regions have several <b>availability zones</b> (separate data centres).",
        "Who can do what is controlled by <b>Microsoft Entra ID</b> (identities) and <b>role-based access control (RBAC)</b>. Apps should use <b>managed identities</b> to reach other services, so there are no passwords to leak." ] },
      { t: "match", id: "cl1-m1", title: "Term → meaning", prompt: "Match each Azure term.", pairs: [["Subscription", "Billing and access boundary (e.g. 'Fleet-Prod')"], ["Resource group", "Folder of related resources with one lifecycle"], ["Region / availability zone", "Where it runs; zones are separate data centres in a region"], ["RBAC role assignment", "Who can do what on which scope"], ["Managed identity", "An identity for your app, so it can call other Azure services without stored secrets"]], explain: "These five appear in every design discussion and every Bicep file." },
      { t: "sort", id: "cl1-s1", title: "IaaS, PaaS or serverless?", prompt: "Sort each service by how much Azure manages for you.", buckets: ["You manage more (IaaS)", "Azure manages more (PaaS / serverless)"], short: ["IaaS", "PaaS"], items: [
        ["Virtual Machine with Node installed by you", 0, "You patch the OS, configure everything."],
        ["Azure App Service", 1, "Managed web hosting."],
        ["Azure Database for PostgreSQL Flexible Server", 1, "Managed database: backups, patching, HA options."],
        ["Azure Functions on a consumption plan", 1, "Serverless: pay per execution."],
        ["Azure Container Apps", 1, "Managed containers without running Kubernetes yourself."]],
        explain: "Prefer managed services unless you need control they don't give: less to patch, secure and wake up for." },
      { t: "quiz", id: "cl1-x1", q: "Your Node API needs to read secrets from Key Vault. Best way to authenticate?", options: ["Store a client secret in an environment variable", "Give the app a managed identity and grant it access to the vault", "Put the key in the repo", "Use the admin's account"], answer: 1, explain: "No secret to store, rotate or leak." },
      { t: "points", items: ["Subscription → resource group → resources, in regions/zones.", "Entra ID + RBAC: least privilege.", "Managed identities instead of stored secrets.", "Prefer managed (PaaS) services."] },
      { t: "task", id: "cl1-t", text: "Ask for read access to your company's Azure portal. List the subscriptions and resource groups your product uses." }
    ] },
  { id: "cl2", title: "Choosing compute", sub: "App Service, Container Apps, Functions, AKS, VMs", minutes: 14, goal: "Pick where code runs based on the workload, not fashion.",
    blocks: [
      { t: "story", title: "Five ways to run code", text: [
        "<b>App Service</b>: managed hosting for web apps and APIs; the fastest route for a typical web workload. <b>Container Apps</b>: run containers with autoscaling (including to zero), revisions and jobs, without managing Kubernetes. <b>Functions</b>: event-driven code billed per execution. <b>AKS</b>: full Kubernetes when you genuinely need its APIs and control. <b>VMs</b>: full control for legacy or special software.",
        "Microsoft's own guidance roughly says: App Service for web-centric apps, Container Apps for most new containerised services and background jobs, AKS when you need Kubernetes itself." ] },
      { t: "sort", id: "cl2-s1", title: "Which service fits?", prompt: "Sort each workload.", buckets: ["App Service / Container Apps / Functions", "AKS or VMs"], short: ["Managed", "AKS/VM"], items: [
        ["Angular front end + Node API for 2,000 office users", 0, "App Service or Container Apps."],
        ["Nightly job that summarises 400 vessels' defects", 0, "Container Apps job or Functions."],
        ["Process each uploaded certificate photo when it arrives", 0, "Functions or a Container Apps job triggered by a queue."],
        ["40 microservices, a platform team, custom operators and a service mesh", 1, "Needs Kubernetes features: AKS."],
        ["A vendor's Windows-only legacy service that needs registry tweaks", 1, "VM."]],
        explain: "Start with the most managed option that fits; move down only for a concrete reason." },
      { t: "scenario", id: "cl2-c1", title: "\"We should use Kubernetes\"", prompt: "A team of 6 runs one Angular app and three Node APIs. Someone proposes AKS \"because everyone uses Kubernetes\". Your advice?", choices: [
        ["Agree; Kubernetes is the standard", false, "You'd take on cluster upgrades, networking, security hardening and on-call for the platform."],
        ["Start with Container Apps (or App Service): containers, autoscaling and revisions without running a cluster; revisit AKS if you need Kubernetes APIs", true, "Match the platform's complexity to the team and the workload."],
        ["Use VMs", false, "More work, not less."]] },
      { t: "quiz", id: "cl2-x1", q: "Which compute option can scale an API to zero when nobody uses it?", options: ["A VM", "Azure Container Apps (consumption)", "AKS with fixed nodes", "A physical server"], answer: 1, explain: "Good for internal tools and dev environments." },
      { t: "points", items: ["App Service: web apps/APIs, simplest.", "Container Apps: containers + autoscaling + jobs, no cluster.", "Functions: event-driven, per execution.", "AKS: when you need Kubernetes itself.", "VMs: legacy or special needs."] },
      { t: "task", id: "cl2-t", text: "Find out where each of your product's services runs today, and why that option was chosen." }
    ] },
  { id: "cl3", title: "Data, storage and messaging", sub: "Managed databases, Blob storage, Redis, Service Bus", minutes: 13, goal: "Know the managed data services behind most Azure apps.",
    blocks: [
      { t: "story", title: "Let Azure run the hard parts", text: [
        "Running databases yourself means patching, backups, failover and 3 a.m. alerts. Managed services do that: <b>Azure Database for PostgreSQL Flexible Server</b> (and MySQL), <b>Azure Cosmos DB</b> (including a MongoDB-compatible API) or MongoDB Atlas on Azure, <b>Blob Storage</b> for files like certificate scans and reports, <b>Azure Cache for Redis</b>-style caching, and <b>Service Bus</b> for reliable queues and topics.",
        "You still own the data design, indexes, access control and cost: the DB Mastery and System Design courses apply unchanged." ] },
      { t: "match", id: "cl3-m1", title: "Need → service", prompt: "Match each need.", pairs: [["Relational data: vessels, defects, crew", "Azure Database for PostgreSQL Flexible Server"], ["Certificate scans, PDFs, photos", "Blob Storage"], ["Reliable ship-to-shore message processing with retries and dead-letter", "Service Bus"], ["Cache of vessel lists and sessions", "Managed Redis"], ["Documents for a MongoDB-based service", "Cosmos DB for MongoDB, or MongoDB Atlas on Azure"]], explain: "Managed services remove operations work, not design work." },
      { t: "quiz", id: "cl3-x1", q: "Where should a 5 MB certificate scan be stored?", options: ["In a database text column as base64", "In Blob Storage, with the database holding its path and metadata", "In the container's local disk", "In Redis"], answer: 1, explain: "Blobs for files; containers' disks are temporary." },
      { t: "points", items: ["Managed PostgreSQL/MySQL, Cosmos DB/Atlas for documents.", "Blob Storage for files; never the container's disk.", "Service Bus for durable messaging.", "Redis for caching.", "Design, indexes and access are still yours."] },
      { t: "task", id: "cl3-t", text: "Check your product's database backup retention and when a restore was last tested." }
    ] },
  { id: "cl4", title: "Networking and secrets", sub: "VNets, private endpoints, Key Vault, front doors", minutes: 13, goal: "Keep services private by default and secrets out of code.",
    blocks: [
      { t: "story", title: "Public only where it must be", text: [
        "By default many Azure services have public endpoints. Production designs usually put apps in a <b>virtual network</b>, reach databases and storage through <b>private endpoints</b>, and expose only the front door (an <b>Application Gateway</b> or <b>Front Door</b>, often with a web application firewall).",
        "Secrets (connection strings, API keys, certificates) live in <b>Key Vault</b>; apps read them with managed identities. Nothing secret goes in code, images, pipeline YAML or app settings in plain text." ] },
      { t: "sort", id: "cl4-s1", title: "Secure or risky?", prompt: "Sort these setups.", buckets: ["Secure", "Risky"], short: ["Secure", "Risky"], items: [
        ["PostgreSQL reachable only through a private endpoint", 0, "Not exposed to the internet."],
        ["Database firewall rule 0.0.0.0–255.255.255.255 'to make it work'", 1, "Open to the world."],
        ["Connection string baked into the Docker image", 1, "Anyone with the image has the secret."],
        ["App reads secrets from Key Vault with a managed identity", 0, "No stored credentials."],
        ["Public API behind Front Door / Application Gateway with a WAF", 0, "One controlled entry point."],
        ["Storage account with anonymous public read for crew documents", 1, "Personal data exposed."]],
        explain: "Private by default, one front door, secrets in Key Vault." },
      { t: "quiz", id: "cl4-x1", q: "Why not put the database password in the container image?", options: ["Images are slow", "Anyone who can pull the image can read it, and rotating it means rebuilding", "Docker forbids it", "It's fine"], answer: 1, explain: "Inject secrets at runtime from Key Vault." },
      { t: "points", items: ["VNets + private endpoints for data services.", "One public entry with a WAF.", "Key Vault + managed identity for secrets.", "Never secrets in images, code or YAML."] },
      { t: "task", id: "cl4-t", text: "Check whether your product's databases have public network access enabled." }
    ] }
  ] },
/* ===================== UNIT 2 ===================== */
{ id: "u2", title: "Unit 2 · Containers", name: "Package once, run anywhere", blurb: "Docker, Compose, Kubernetes concepts, Container Apps.", badge: "Container Builder",
  lessons: [
  { id: "cl5", title: "Docker fundamentals", sub: "Images, layers, multi-stage, non-root", minutes: 14, goal: "Write small, secure, reproducible Dockerfiles.",
    blocks: [
      { t: "story", title: "A shipping container for software", text: [
        "A container image packages your app with exactly the runtime and libraries it needs, so it runs the same on your laptop, in CI and in Azure. An image is built in <b>layers</b>; Docker reuses unchanged layers, so order matters: copy <code>package*.json</code> and install dependencies before copying source code.",
        "Good images are small (fewer vulnerabilities, faster deploys), run as a <b>non-root user</b>, contain no secrets, and are tagged with an immutable version (the git commit), not just <code>latest</code>." ] },
      { t: "code", title: "A good Node Dockerfile (multi-stage)", code: `# ---- build stage: dev dependencies, compile ----
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                                  # cached unless package files change
COPY . .
RUN npm run build --if-present

# ---- runtime stage: only what's needed to run ----
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app ./
USER node                                   # never run as root
EXPOSE 4330
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:4330/api/meta').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]`, lang: "dockerfile", note: "Pair it with a .dockerignore (node_modules, .env, .git, test data) so secrets and junk never enter the build context." },
      { t: "spot", id: "cl5-sp", title: "Review this Dockerfile", prompt: "Click every line that's a problem.", hint: "Cache order, secrets, root, tags.", lines: [
        ["FROM node:latest", true, "Unpinned base image: builds change silently. Pin a version (node:22-slim)."],
        ["COPY . .", true, "Copying everything before npm install breaks layer caching (every code change reinstalls dependencies) and may copy .env."],
        ["RUN npm install", true, "Use npm ci for reproducible installs from the lockfile."],
        ["ENV DB_PASSWORD=Sup3rS3cret", true, "Secret baked into the image. Inject at runtime from Key Vault."],
        ["EXPOSE 4330", false, ""],
        ["CMD [\"node\", \"src/server.js\"]", false, ""]] },
      { t: "quiz", id: "cl5-x1", q: "Best tag for an image you deploy to production?", options: ["latest", "The git commit SHA (plus a version if you like)", "prod", "today's date"], answer: 1, explain: "Immutable and traceable to exact code." },
      { t: "points", items: ["Pin base images; slim variants.", "Dependencies before source for caching; npm ci.", "Multi-stage builds keep runtime images small.", "Non-root user, no secrets, .dockerignore.", "Tag with the commit SHA."] },
      { t: "task", id: "cl5-t", text: "Look at one Dockerfile in your company. Check it against this list." }
    ] },
  { id: "cl6", title: "Docker Compose for local development", sub: "App + database + cache in one command", minutes: 11, goal: "Run a realistic local environment with one command.",
    blocks: [
      { t: "story", title: "New laptop to running app in 5 minutes", text: [
        "Docker Compose describes several containers that work together (your API, Postgres, Redis) in one YAML file. A new developer runs <code>docker compose up</code> and has the same versions as everyone else, with no local installs.",
        "Use it for local development and tests, not as your production orchestrator." ] },
      { t: "code", title: "compose.yaml for the AI starter", code: `services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: localdev          # local only; never reuse real passwords
      POSTGRES_DB: fleet_ai
    volumes: [ "pgdata:/var/lib/postgresql/data" ]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
  app:
    build: .
    environment:
      PGHOST: db
      PGUSER: postgres
      PGPASSWORD: localdev
      PGDATABASE: fleet_ai
    ports: [ "127.0.0.1:4330:4330" ]       # only reachable from your machine
    depends_on:
      db: { condition: service_healthy }
volumes:
  pgdata: {}`, lang: "yaml" },
      { t: "quiz", id: "cl6-x1", q: "Inside Compose, how does the app reach the database?", options: ["localhost:5432", "By the service name: host 'db'", "A public IP", "It can't"], answer: 1, explain: "Compose creates a network where service names resolve." },
      { t: "points", items: ["One file, one command, same versions for everyone.", "Service names are hostnames.", "Health checks + depends_on for start order.", "Bind ports to 127.0.0.1 locally."] },
      { t: "task", id: "cl6-t", text: "Run the AI starter with docker compose (see ai-starter/deploy/README.md)." }
    ] },
  { id: "cl7", title: "Kubernetes concepts", sub: "Pods, deployments, services, probes, autoscaling", minutes: 14, goal: "Understand Kubernetes well enough to use it, and to know when you don't need it.",
    blocks: [
      { t: "story", title: "A control loop for containers", text: [
        "Kubernetes keeps reality matching what you declared: \"3 copies of this API, each with 0.5 CPU, restarted if unhealthy, reachable at this address\". If a node dies, it reschedules the containers elsewhere. Container Apps runs on Kubernetes under the hood but hides it; AKS gives you the real thing.",
        "Even if you never run a cluster, these concepts appear everywhere: health probes, rolling updates, resource limits, autoscaling, config and secrets." ] },
      { t: "match", id: "cl7-m1", title: "Kubernetes object → purpose", prompt: "Match each concept.", pairs: [["Pod", "One or more containers scheduled together"], ["Deployment", "Keeps N pods running and does rolling updates"], ["Service", "Stable address that load-balances to pods"], ["Ingress", "HTTP routing from outside into services"], ["Liveness / readiness probe", "Restart stuck containers / only send traffic when ready"], ["Horizontal Pod Autoscaler", "Adds or removes pods based on load"]], explain: "Container Apps exposes the same ideas with less configuration." },
      { t: "code", title: "The essentials of a Deployment", code: `apiVersion: apps/v1
kind: Deployment
metadata: { name: fleet-api }
spec:
  replicas: 3
  selector: { matchLabels: { app: fleet-api } }
  template:
    metadata: { labels: { app: fleet-api } }
    spec:
      containers:
      - name: api
        image: myregistry.azurecr.io/fleet-api:3f9c2a1     # commit SHA tag
        resources:
          requests: { cpu: 250m, memory: 256Mi }
          limits:   { memory: 512Mi }
        readinessProbe: { httpGet: { path: /health/ready, port: 4330 } }
        livenessProbe:  { httpGet: { path: /health/live,  port: 4330 }, initialDelaySeconds: 10 }`, lang: "yaml" },
      { t: "quiz", id: "cl7-x1", q: "Why have a readiness probe separate from liveness?", options: ["Same thing", "Readiness stops traffic while the app warms up or a dependency is down; liveness restarts it only if it's truly stuck", "Kubernetes requires two", "For logging"], answer: 1, explain: "Restarting a healthy-but-busy app makes outages worse." },
      { t: "points", items: ["Declare desired state; Kubernetes keeps it true.", "Deployments, services, ingress, probes, autoscaling.", "Set resource requests/limits.", "Use Container Apps unless you need Kubernetes APIs."] },
      { t: "task", id: "cl7-t", text: "Add /health/live and /health/ready endpoints to one of your Node services." }
    ] },
  { id: "cl8", title: "Deploying to Azure Container Apps", sub: "Revisions, scaling, secrets, jobs", minutes: 13, goal: "Run containers in production without managing a cluster.",
    blocks: [
      { t: "story", title: "Containers with the boring parts done", text: [
        "Container Apps runs your image with HTTPS ingress, autoscaling rules (HTTP traffic, queue length, CPU, schedules), <b>revisions</b> (each deploy is a new immutable revision; you can split traffic between them for canaries), secrets referencing Key Vault, managed identities, and scheduled or event-driven <b>jobs</b>.",
        "Images come from a registry, usually <b>Azure Container Registry</b>, pulled with a managed identity." ] },
      { t: "order", id: "cl8-o1", title: "First deployment", prompt: "Order the steps.", steps: ["Build the image and tag it with the commit SHA", "Push it to Azure Container Registry", "Create the Container Apps environment (with Log Analytics)", "Create the container app with ingress, scale rules, secrets and managed identity", "Check logs and the health endpoint", "Next deploy creates a new revision; shift traffic gradually if needed"], hint: "Build → push → environment → app → verify → revisions.", explain: "The capstone does this with Bicep, so it's repeatable." },
      { t: "sort", id: "cl8-s1", title: "Good Container Apps setup?", prompt: "Sort these.", buckets: ["Good", "Problem"], short: ["Good", "Problem"], items: [
        ["Min replicas 1 for the customer-facing API, 0 for the internal admin tool", 0, "Avoid cold starts where users notice; save money elsewhere."],
        ["Database password as a plain environment variable value", 1, "Use a secret referencing Key Vault."],
        ["Queue-length scale rule for the sync worker", 0, "Scales with work."],
        ["Pulling images from ACR with the registry admin password", 1, "Use a managed identity with AcrPull."],
        ["10% traffic to the new revision, watch errors, then 100%", 0, "Canary release."]],
        explain: "Scale to the workload, secrets from Key Vault, identities not passwords." },
      { t: "quiz", id: "cl8-x1", q: "What's a Container Apps revision?", options: ["A git commit", "An immutable snapshot of the app's container and configuration; traffic can be split between revisions", "A backup", "A log file"], answer: 1, explain: "Enables canaries and quick rollback." },
      { t: "points", items: ["Revisions for safe rollouts and rollback.", "Scale rules: HTTP, queue, CPU, schedule; scale to zero where it fits.", "Secrets via Key Vault, identities for ACR and services.", "Jobs for scheduled/event work."] },
      { t: "task", id: "cl8-t", text: "Sketch the Container Apps setup for one of your services: ingress, min/max replicas, scale rule, secrets." }
    ] }
  ] },
/* ===================== UNIT 3 ===================== */
{ id: "u3", title: "Unit 3 · Automate and operate", name: "IaC, pipelines, monitoring, reliability", blurb: "Bicep, CI/CD to Azure, Application Insights, backups and DR.", badge: "Infra Coder",
  lessons: [
  { id: "cl9", title: "Infrastructure as Code with Bicep", sub: "Environments you can review and recreate", minutes: 15, goal: "Describe Azure resources in code so environments are repeatable and reviewable.",
    blocks: [
      { t: "story", title: "No more clicking in the portal", text: [
        "Infrastructure created by hand in the portal is undocumented, inconsistent between environments, and impossible to review. <b>Infrastructure as Code</b> describes resources in files, kept in git, changed through PRs and deployed by pipelines.",
        "<b>Bicep</b> is Azure's own IaC language (it compiles to ARM templates); <b>Terraform</b> is the popular multi-cloud alternative. Both are fine; the habit matters more than the tool. Run a preview (<code>what-if</code> / <code>plan</code>) before every change." ] },
      { t: "code", title: "A Bicep module (excerpt from the capstone)", code: `@description('Environment name, e.g. dev or prod')
param env string
param location string = resourceGroup().location
@description('Container image, e.g. myacr.azurecr.io/ai-starter:3f9c2a1')
param image string

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-fleet-\${env}'
  location: location
  properties: { sku: { name: 'PerGB2018' }, retentionInDays: 30 }
}

resource cae 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: 'cae-fleet-\${env}'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: { customerId: logs.properties.customerId, sharedKey: logs.listKeys().primarySharedKey }
    }
  }
}

output environmentId string = cae.id`, lang: "bicep", note: "Deploy with: az deployment group what-if … then az deployment group create … (see ai-starter/deploy)." },
      { t: "sort", id: "cl9-s1", title: "Good IaC habit?", prompt: "Sort these.", buckets: ["Good habit", "Bad habit"], short: ["Good", "Bad"], items: [
        ["Same Bicep files for dev and prod, with different parameter files", 0, "Environments stay consistent."],
        ["Fixing production by clicking in the portal, then forgetting to update the code", 1, "Drift: next deployment undoes or conflicts with it."],
        ["Running what-if in the PR pipeline and showing the result to reviewers", 0, "Reviewers see the real impact."],
        ["Secrets as plain parameters committed to git", 1, "Reference Key Vault or use secure parameters."],
        ["Small modules (network, database, app) reused across products", 0, "Less copy-paste."]],
        explain: "Code is the source of truth; preview before applying." },
      { t: "quiz", id: "cl9-x1", q: "What is configuration drift?", options: ["A slow network", "Real infrastructure no longer matching the code because of manual changes", "A Bicep error", "Log rotation"], answer: 1, explain: "Prevent it by making all changes through code." },
      { t: "points", items: ["IaC: infrastructure in git, through PRs and pipelines.", "Bicep (Azure-native) or Terraform (multi-cloud).", "Parameter files per environment.", "what-if / plan before every change; avoid drift."] },
      { t: "task", id: "cl9-t", text: "Find out whether your product's infrastructure is defined as code. If not, which resource would you start with?" }
    ] },
  { id: "cl10", title: "CI/CD to Azure", sub: "Build, push, deploy with workload identity", minutes: 13, goal: "Ship containers to Azure from Azure Pipelines securely.",
    blocks: [
      { t: "story", title: "From merge to running revision", text: [
        "The pipeline from the Git + Azure DevOps course gets three more steps: build the image, push it to the registry, and deploy (Bicep or <code>az containerapp update</code>). The pipeline authenticates to Azure through a <b>service connection</b>; prefer <b>workload identity federation</b> (no stored secret) over client secrets." ] },
      { t: "code", title: "Build, push and deploy a container", code: `stages:
- stage: Build
  jobs:
  - job: image
    steps:
    - task: AzureCLI@2
      inputs:
        azureSubscription: sc-fleet-prod          # service connection (workload identity federation)
        scriptType: bash
        scriptLocation: inlineScript
        inlineScript: |
          az acr build --registry myacr --image ai-starter:$(Build.SourceVersion) .
- stage: DeployProd
  dependsOn: Build
  jobs:
  - deployment: app
    environment: production                       # approvals live here
    strategy:
      runOnce:
        deploy:
          steps:
          - task: AzureCLI@2
            inputs:
              azureSubscription: sc-fleet-prod
              scriptType: bash
              scriptLocation: inlineScript
              inlineScript: |
                az deployment group create -g rg-fleet-prod -f deploy/main.bicep \\
                  -p env=prod image=myacr.azurecr.io/ai-starter:$(Build.SourceVersion)`, lang: "yaml" },
      { t: "quiz", id: "cl10-x1", q: "Why prefer workload identity federation for the service connection?", options: ["Faster builds", "No client secret is stored or needs rotating; Azure trusts the pipeline's identity token", "It's required", "Cheaper"], answer: 1, explain: "Fewer secrets to leak." },
      { t: "points", items: ["Build once, tag with the commit, push to ACR.", "Deploy with Bicep or az CLI from the pipeline.", "Environments + approvals for production.", "Workload identity federation for Azure access."] },
      { t: "task", id: "cl10-t", text: "Check how your pipelines authenticate to Azure: secret-based or workload identity?" }
    ] },
  { id: "cl11", title: "Monitoring with Azure Monitor", sub: "Application Insights, logs, KQL, alerts", minutes: 14, goal: "See what production is doing and get alerted before customers notice.",
    blocks: [
      { t: "story", title: "Your eyes in production", text: [
        "<b>Azure Monitor</b> collects metrics and logs; <b>Application Insights</b> adds request tracking, dependencies (SQL, HTTP), exceptions and distributed traces. With the Azure Monitor OpenTelemetry distro, the OpenTelemetry setup from the Node course sends data there.",
        "Logs are queried with <b>KQL</b>. Good alerts are on symptoms users feel (error rate, latency, failed jobs), not on every CPU spike." ] },
      { t: "code", title: "Wire up and query", code: `// Node: one line at startup with the Azure Monitor OpenTelemetry distro
import { useAzureMonitor } from '@azure/monitor-opentelemetry';
useAzureMonitor();   // reads APPLICATIONINSIGHTS_CONNECTION_STRING

// KQL: slowest endpoints in the last hour
requests
| where timestamp > ago(1h)
| summarize p95 = percentile(duration, 95), count() by name
| order by p95 desc

// KQL: failure rate per 5 minutes (a good alert signal)
requests
| where timestamp > ago(1d)
| summarize failed = countif(success == false), total = count() by bin(timestamp, 5m)
| extend rate = todouble(failed) / total`, lang: "js" },
      { t: "sort", id: "cl11-s1", title: "Good alert or noise?", prompt: "Sort these alert rules.", buckets: ["Good alert", "Noise"], short: ["Good", "Noise"], items: [
        ["Error rate above 2% for 10 minutes", 0, "Users are affected."],
        ["CPU above 70% for 1 minute", 1, "Normal under load; alert on user impact instead."],
        ["p95 latency of the vessel list above 2 s for 15 minutes", 0, "Symptom users feel."],
        ["Nightly sync job didn't finish by 06:00", 0, "Business-critical outcome."],
        ["Any single 404", 1, "Happens constantly; not actionable."]],
        explain: "Alert on symptoms and outcomes; every alert should need a human action." },
      { t: "quiz", id: "cl11-x1", q: "What makes an alert good?", options: ["It fires often", "It reflects user impact and requires a human action", "It's on every metric", "It emails everyone"], answer: 1, explain: "Otherwise people learn to ignore alerts." },
      { t: "points", items: ["Application Insights: requests, dependencies, exceptions, traces.", "OpenTelemetry → Azure Monitor.", "KQL for logs.", "Alert on symptoms (errors, latency, missed jobs), not noise."] },
      { t: "task", id: "cl11-t", text: "Write one KQL query for your product's slowest endpoints this week." }
    ] },
  { id: "cl12", title: "Reliability: backups, DR, SLOs", sub: "Plan for failure before it happens", minutes: 13, goal: "Know how your system survives failures, and prove it.",
    blocks: [
      { t: "story", title: "Everything fails eventually", text: [
        "Servers die, regions have outages, someone runs a bad migration. Reliability is planning for it: <b>RPO</b> (how much data you can lose) and <b>RTO</b> (how long you can be down) per system, backups that are actually restored in tests, availability zones for important services, and a disaster recovery plan for a region loss.",
        "An <b>SLO</b> (service level objective) like \"99.9% of requests succeed each month\" turns reliability into a number the team can manage." ] },
      { t: "match", id: "cl12-m1", title: "Term → meaning", prompt: "Match each term.", pairs: [["RPO", "Maximum acceptable data loss (e.g. 15 minutes)"], ["RTO", "Maximum acceptable downtime (e.g. 4 hours)"], ["SLO", "Target for reliability, e.g. 99.9% successful requests per month"], ["Error budget", "The allowed failure left before you prioritise reliability over features"], ["Zone redundancy", "Copies in separate data centres within a region"]], explain: "Numbers make reliability discussions concrete." },
      { t: "scenario", id: "cl12-c1", title: "The untested backup", prompt: "Backups have run nightly for two years. Nobody has ever restored one. What do you recommend?", choices: [
        ["Nothing, backups are running", false, "Untested backups often fail exactly when needed."],
        ["Schedule a restore test to a separate environment, time it against the RTO, and document the steps; repeat regularly", true, "A backup is only real once you've restored it."],
        ["Take more backups", false, "Doesn't prove anything."]] },
      { t: "quiz", id: "cl12-x1", q: "99.9% monthly availability allows roughly how much downtime per month?", options: ["4 minutes", "About 43 minutes", "7 hours", "1 day"], answer: 1, explain: "0.1% of ~43,200 minutes." },
      { t: "points", items: ["Set RPO/RTO per system.", "Test restores regularly.", "Zones for important services; a plan for region loss.", "SLOs and error budgets make reliability manageable."] },
      { t: "task", id: "cl12-t", text: "Ask what the RPO and RTO of your product are. If nobody knows, that's your finding." }
    ] }
  ] },
/* ===================== UNIT 4 ===================== */
{ id: "u4", title: "Unit 4 · Cost and capstone", name: "Affordable and shipped", blurb: "Cost management and deploying the AI starter.", badge: "Platform Minded",
  lessons: [
  { id: "cl13", title: "Cost management", sub: "Budgets, tags, right-sizing, FinOps", minutes: 12, goal: "Keep cloud costs visible and under control.",
    blocks: [
      { t: "story", title: "The bill is a feature", text: [
        "Cloud costs grow quietly: oversized databases, forgotten test environments, logs kept forever, dev apps running all weekend. Developers make most cost decisions, often without seeing the bill.",
        "Basics: <b>tags</b> (product, environment, owner) on every resource, <b>budgets with alerts</b>, right-sizing from real usage, scale to zero or stop non-production at night, log retention limits, and reservations or savings plans for steady production load." ] },
      { t: "sort", id: "cl13-s1", title: "Saves money or wastes it?", prompt: "Sort these.", buckets: ["Saves money", "Wastes money"], short: ["Saves", "Wastes"], items: [
        ["Dev environments scale to zero overnight and at weekends", 0, "No users, no cost."],
        ["Production database sized for a peak that happens twice a year", 1, "Right-size; scale up for known peaks."],
        ["Tags: product, env, owner on every resource", 0, "You can see who spends what."],
        ["Debug-level logs kept for 2 years", 1, "Log ingestion and retention cost real money."],
        ["Reserved capacity for steady, always-on production load", 0, "Discount for commitment."],
        ["A load-test environment left running after the test", 1, "Forgotten resources are classic waste."]],
        explain: "Visibility (tags, budgets) first; then right-size and switch off what's idle." },
      { t: "quiz", id: "cl13-x1", q: "First step to control costs?", options: ["Delete random resources", "Make costs visible: tags and budgets with alerts per product and environment", "Move clouds", "Stop logging"], answer: 1, explain: "You can't manage what you can't see." },
      { t: "points", items: ["Tag everything; budgets with alerts.", "Right-size from real usage.", "Scale to zero / stop non-prod when idle.", "Limit log retention.", "Reserve steady production load."] },
      { t: "task", id: "cl13-t", text: "Ask for your product's monthly Azure cost by environment. What surprised you?" }
    ] },
  { id: "cl14", title: "Capstone: containerise and deploy the AI starter", sub: "Docker, Compose, Bicep, pipeline", minutes: 30, goal: "Take a real app from your laptop to Azure with code-defined infrastructure.",
    blocks: [
      { t: "story", title: "Your deployment", text: ["The <code>ai-starter/deploy</code> folder has a Dockerfile, a compose file and a Bicep template for Azure Container Apps with PostgreSQL. Run it locally with Compose, then deploy to a sandbox subscription. Use the mock model or a sandbox API key, never production data." ] },
      { t: "order", id: "cl14-o1", title: "Deployment steps", prompt: "Order the steps.", steps: ["Run locally: docker compose up, then npm run setup inside the app container", "Create a resource group and an Azure Container Registry in a sandbox subscription", "Build and push the image with the commit SHA tag (az acr build)", "Run what-if on deploy/main.bicep, review it, then deploy", "Open the app URL; check logs in Log Analytics", "Delete the resource group when finished (cost!)"], hint: "Local → registry → preview → deploy → verify → clean up.", explain: "Cleaning up is part of the job in a sandbox." },
      { t: "task", id: "cl14-t1", text: "Run the AI starter with docker compose." },
      { t: "task", id: "cl14-t2", text: "Deploy it to a sandbox subscription with the Bicep template, then delete the resource group." },
      { t: "task", id: "cl14-t3", text: "Write a one-page note for your team: what you deployed, monthly cost estimate, and what you'd change for production." },
      { t: "quiz", id: "cl14-x1", q: "Why deploy with Bicep instead of portal clicks, even for a sandbox?", options: ["Bicep is faster to type", "It's repeatable, reviewable and deletable/recreatable exactly", "The portal is deprecated", "It's free"], answer: 1, explain: "Same habits as production." },
      { t: "points", items: ["Compose locally, Bicep to Azure, pipeline to automate.", "Preview with what-if; clean up sandboxes.", "Then take the Final exam tab."] }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Cloud & DevOps on Azure final exam", pass: 80, questions: [
  { topic: "Foundations", q: "Billing and access boundary in Azure:", options: ["Resource group", "Subscription", "Region", "Tag"], answer: 1, explain: "Subscriptions." },
  { topic: "Foundations", q: "How should an app reach Key Vault?", options: ["Client secret in env vars", "Managed identity with RBAC", "Admin password", "Public access"], answer: 1, explain: "No stored secret." },
  { topic: "Compute", q: "A typical Angular + Node web app for office users: simplest fit?", options: ["AKS", "App Service or Container Apps", "VMs", "Bare metal"], answer: 1, explain: "Managed first." },
  { topic: "Compute", q: "When is AKS justified?", options: ["Always", "When you need Kubernetes APIs/control and have people to run it", "For one small API", "For static sites"], answer: 1, explain: "Match complexity to need." },
  { topic: "Compute", q: "Nightly summarisation job: good fit?", options: ["A VM running 24/7", "Container Apps job or Functions", "AKS cluster", "A developer's laptop"], answer: 1, explain: "Pay for the work." },
  { topic: "Data", q: "Where do certificate scans go?", options: ["Database base64 column", "Blob Storage + metadata in the DB", "Container disk", "Redis"], answer: 1, explain: "Blobs for files." },
  { topic: "Data", q: "Durable ship-to-shore messages with retries and dead-lettering:", options: ["Blob Storage", "Service Bus", "Redis", "Key Vault"], answer: 1, explain: "Messaging." },
  { topic: "Network", q: "Databases in production should be reached via…", options: ["Public IP open to all", "Private endpoints in a VNet", "FTP", "The portal"], answer: 1, explain: "Private by default." },
  { topic: "Docker", q: "Why copy package*.json and run npm ci before copying source?", options: ["Style", "Layer caching: dependencies reinstall only when they change", "Required by Docker", "Security"], answer: 1, explain: "Faster builds." },
  { topic: "Docker", q: "Production image tag:", options: ["latest", "Git commit SHA", "prod", "v1 forever"], answer: 1, explain: "Immutable, traceable." },
  { topic: "Docker", q: "ENV DB_PASSWORD=… in a Dockerfile is…", options: ["Fine", "A leaked secret: inject at runtime", "Required", "Faster"], answer: 1, explain: "Never bake secrets." },
  { topic: "Compose", q: "Inside Compose, the app connects to Postgres at…", options: ["localhost", "The service name, e.g. db", "A public IP", "127.0.0.2"], answer: 1, explain: "Service DNS." },
  { topic: "Kubernetes", q: "Readiness probe purpose:", options: ["Restart the container", "Only send traffic when the app is ready", "Collect logs", "Scale nodes"], answer: 1, explain: "Liveness restarts; readiness gates traffic." },
  { topic: "Kubernetes", q: "A Deployment…", options: ["Stores secrets", "Keeps N pods running and does rolling updates", "Is a load balancer", "Is a VM"], answer: 1, explain: "Desired state." },
  { topic: "Container Apps", q: "A revision is…", options: ["A git commit", "An immutable app snapshot; traffic can be split for canaries", "A backup", "A log"], answer: 1, explain: "Safe rollouts." },
  { topic: "IaC", q: "Configuration drift means…", options: ["Slow deploys", "Real infrastructure differs from code due to manual changes", "Old images", "Wrong region"], answer: 1, explain: "Avoid portal fixes." },
  { topic: "IaC", q: "Before applying a Bicep change, run…", options: ["Nothing", "what-if (preview)", "A load test", "git rebase"], answer: 1, explain: "See the impact first." },
  { topic: "CI/CD", q: "Preferred pipeline authentication to Azure:", options: ["Client secret in YAML", "Workload identity federation service connection", "Personal account", "Shared admin key"], answer: 1, explain: "No stored secret." },
  { topic: "Monitoring", q: "Query language for Azure Monitor logs:", options: ["SQL only", "KQL", "GraphQL", "Regex"], answer: 1, explain: "Kusto Query Language." },
  { topic: "Monitoring", q: "Good alert:", options: ["CPU > 70% for 1 min", "Error rate > 2% for 10 min", "Any 404", "Every deploy"], answer: 1, explain: "User impact." },
  { topic: "Reliability", q: "RPO is…", options: ["Max downtime", "Max acceptable data loss", "Response time", "Requests per second"], answer: 1, explain: "Point in time you can lose up to." },
  { topic: "Reliability", q: "A backup is trustworthy once…", options: ["It runs nightly", "It has been restored successfully in a test", "It's encrypted", "It's large"], answer: 1, explain: "Test restores." },
  { topic: "Reliability", q: "99.9% monthly availability ≈", options: ["4 min downtime", "43 min downtime", "7 h downtime", "1 day downtime"], answer: 1, explain: "0.1% of a month." },
  { topic: "Cost", q: "First step to control cloud cost:", options: ["Delete things randomly", "Tags and budgets with alerts", "Change cloud", "Turn off monitoring"], answer: 1, explain: "Visibility." },
  { topic: "Cost", q: "Dev environments at night should…", options: ["Run at full size", "Scale to zero or stop", "Double in size", "Move regions"], answer: 1, explain: "No users, no cost." }
] };
