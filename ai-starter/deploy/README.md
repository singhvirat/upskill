# Deploying the AI starter (Cloud & DevOps course capstone)

Two ways to run the app in containers: locally with Docker Compose, and on Azure Container Apps with Bicep.
Use the **mock model** or a **sandbox** API key, and only the fake data in this project.

## 1 · Locally with Docker Compose

From the `ai-starter` folder (Docker Desktop running):

```bash
docker compose up --build
# open http://localhost:4330  (first start loads the fake data automatically)
docker compose down           # stop; add -v to also delete the database volume
```

The app container talks to Postgres at host `db` (the service name). Ports are bound to 127.0.0.1 only.

## 2 · On Azure (sandbox subscription)

You need the Azure CLI (`brew install azure-cli`) and `az login`. Replace the names in `< >`.

```bash
RG=rg-aistarter-dev
ACR=<globally-unique-registry-name>
az group create -n $RG -l westeurope
az acr create -g $RG -n $ACR --sku Basic

# Build the image in Azure (no local Docker needed) and tag it with the commit
TAG=$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M)
az acr build -r $ACR -t ai-starter:$TAG .

# Preview, then deploy (your IP: curl -s https://api.ipify.org)
az deployment group what-if -g $RG -f deploy/main.bicep \
  -p acrName=$ACR image=$ACR.azurecr.io/ai-starter:$TAG allowedIpRange=<your.ip>/32 pgPassword='<generated password>'
az deployment group create -g $RG -f deploy/main.bicep \
  -p acrName=$ACR image=$ACR.azurecr.io/ai-starter:$TAG allowedIpRange=<your.ip>/32 pgPassword='<generated password>' \
  --query properties.outputs.url.value -o tsv

# Logs
az containerapp logs show -g $RG -n ca-aistarter-dev --follow

# Clean up when finished (stops all costs)
az group delete -n $RG --yes
```

### What the template creates

- Log Analytics workspace and a Container Apps environment
- A user-assigned managed identity with `AcrPull` on your registry (no registry password)
- PostgreSQL Flexible Server (Burstable B1ms, 32 GB) with the `fleet_ai` database
- The container app: HTTPS ingress **restricted to your IP** (the app has a fake login), scale 0–1, password as a Container Apps secret

### What you'd change for production

- Private networking (VNet integration + private endpoint for PostgreSQL) instead of the "allow Azure services" firewall rule
- Secrets from Key Vault (Container Apps Key Vault references) instead of a deployment parameter
- Real authentication (Entra ID) instead of the fake company switcher
- Zone redundancy, backup retention and alerts that match your RPO/RTO
- A pipeline (see the Cloud & DevOps course, "CI/CD to Azure") instead of running these commands by hand

The Bicep file compiles with Bicep CLI 0.49 but hasn't been test-deployed yet, so read the `what-if` output carefully before you run it.
