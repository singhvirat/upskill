// AI starter on Azure Container Apps + PostgreSQL Flexible Server (sandbox / learning setup).
// Deploy into an EMPTY resource group in a SANDBOX subscription, then delete the group when done.
// Production would add: private networking, Key Vault references, zone redundancy, backups policy, alerts.

@description('Short environment name, e.g. dev')
param env string = 'dev'
param location string = resourceGroup().location
@description('Name of an existing Azure Container Registry in this resource group')
param acrName string
@description('Image to run, e.g. myacr.azurecr.io/ai-starter:<commit-sha>')
param image string
@description('Your public IP range allowed to open the app, e.g. 203.0.113.10/32 (the app has a FAKE login!)')
param allowedIpRange string
@description('PostgreSQL admin password (use a generated one)')
@secure()
param pgPassword string
param pgAdmin string = 'fleetadmin'

var suffix = uniqueString(resourceGroup().id)
var acrPullRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: acrName
}

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-aistarter-${env}'
  location: location
  properties: { sku: { name: 'PerGB2018' }, retentionInDays: 30 }
}

resource cae 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: 'cae-aistarter-${env}'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: { customerId: logs.properties.customerId, sharedKey: logs.listKeys().primarySharedKey }
    }
  }
}

// The app pulls its image with this identity: no registry passwords
resource uai 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-aistarter-${env}'
  location: location
}

resource acrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, uai.id, acrPullRoleId)
  scope: acr
  properties: { roleDefinitionId: acrPullRoleId, principalId: uai.properties.principalId, principalType: 'ServicePrincipal' }
}

resource pg 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: 'psql-aistarter-${env}-${suffix}'
  location: location
  sku: { name: 'Standard_B1ms', tier: 'Burstable' }
  properties: {
    version: '16'
    administratorLogin: pgAdmin
    administratorLoginPassword: pgPassword
    storage: { storageSizeGB: 32 }
    backup: { backupRetentionDays: 7, geoRedundantBackup: 'Disabled' }
    highAvailability: { mode: 'Disabled' }
  }
}

// Sandbox shortcut: allow Azure services. Production: private endpoint / VNet integration instead.
resource pgAllowAzure 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = {
  parent: pg
  name: 'AllowAzureServices'
  properties: { startIpAddress: '0.0.0.0', endIpAddress: '0.0.0.0' }
}

resource pgDb 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: pg
  name: 'fleet_ai'
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: 'ca-aistarter-${env}'
  location: location
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${uai.id}': {} } }
  properties: {
    managedEnvironmentId: cae.id
    configuration: {
      ingress: {
        external: true
        targetPort: 4330
        ipSecurityRestrictions: [ { name: 'allow-my-ip', ipAddressRange: allowedIpRange, action: 'Allow' } ]
      }
      registries: [ { server: acr.properties.loginServer, identity: uai.id } ]
      secrets: [ { name: 'pg-password', value: pgPassword } ]
    }
    template: {
      containers: [
        {
          name: 'app'
          image: image
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'PGHOST', value: pg.properties.fullyQualifiedDomainName }
            { name: 'PGUSER', value: pgAdmin }
            { name: 'PGPASSWORD', secretRef: 'pg-password' }
            { name: 'PGDATABASE', value: 'fleet_ai' }
            { name: 'PGSSLMODE', value: 'require' }
            { name: 'RUN_SETUP_ON_START', value: 'true' }
          ]
        }
      ]
      scale: { minReplicas: 0, maxReplicas: 1 }
    }
  }
  dependsOn: [ acrPull, pgDb, pgAllowAzure ]
}

output url string = 'https://${app.properties.configuration.ingress.fqdn}'
