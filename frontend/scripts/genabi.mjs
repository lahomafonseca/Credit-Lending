// Script to generate ABI files from backend deployment
// Automatically reads deployment artifacts and generates TypeScript files

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const backendDeploymentsPath = join(__dirname, '../../backend/deployments');
const outputABIPath = join(__dirname, '../abi/CreditLendingABI.ts');
const outputAddressesPath = join(__dirname, '../abi/CreditLendingAddresses.ts');

// Chain ID to chain name mapping
const CHAIN_NAMES = {
  31337: 'hardhat',
  11155111: 'sepolia',
};

// Network name to chain ID mapping (reverse mapping)
const NETWORK_TO_CHAIN_ID = {
  'hardhat': 31337,
  'localhost': 31337,
  'sepolia': 11155111,
};

// Contract name to look for
const CONTRACT_NAME = 'CreditLending';

console.log('Generating ABI files from deployment artifacts...');

// Function to get all network directories
function getNetworkDirectories() {
  if (!existsSync(backendDeploymentsPath)) {
    console.log(`Deployments directory not found: ${backendDeploymentsPath}`);
    return [];
  }

  const entries = readdirSync(backendDeploymentsPath, { withFileTypes: true });
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
}

// Function to read deployment file for a network
function readDeployment(network) {
  const deploymentFile = join(backendDeploymentsPath, network, `${CONTRACT_NAME}.json`);
  
  if (!existsSync(deploymentFile)) {
    return null;
  }

  try {
    const content = readFileSync(deploymentFile, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.warn(`Failed to read deployment file for ${network}:`, error.message);
    return null;
  }
}

// Function to get chain ID from network name or deployment file
function getChainId(network, deployment) {
  // Try to get chainId from deployment metadata
  if (deployment?.metadata?.chainId) {
    return deployment.metadata.chainId;
  }
  
  // Try to get from network name to chain ID mapping
  if (NETWORK_TO_CHAIN_ID[network]) {
    return NETWORK_TO_CHAIN_ID[network];
  }
  
  // Try to get from reverse chain name mapping
  const chainId = Object.keys(CHAIN_NAMES).find(id => CHAIN_NAMES[id] === network);
  if (chainId) {
    return parseInt(chainId);
  }
  
  // Default: try to parse network name as chain ID
  const parsed = parseInt(network);
  if (!isNaN(parsed)) {
    return parsed;
  }
  
  return null;
}

// Collect all deployments
const networks = getNetworkDirectories();
const deployments = {};

for (const network of networks) {
  const deployment = readDeployment(network);
  if (deployment && deployment.address) {
    const chainId = getChainId(network, deployment);
    if (chainId) {
      deployments[chainId] = {
        address: deployment.address,
        chainId: chainId,
        chainName: CHAIN_NAMES[chainId] || network,
        network: network,
      };
      console.log(`Found deployment on ${network} (chainId: ${chainId}): ${deployment.address}`);
    } else {
      console.warn(`Could not determine chainId for network: ${network}, skipping...`);
    }
  } else {
    console.log(`No deployment found for ${CONTRACT_NAME} on ${network}, skipping...`);
  }
}

if (Object.keys(deployments).length === 0) {
  console.warn('No deployments found. Generating placeholder files.');
  
  const placeholderABI = `export const CreditLendingABI = {
  abi: [] as const,
};`;

  const placeholderAddresses = `export const CreditLendingAddresses: Record<string, { address: string; chainId: number; chainName?: string }> = {};`;

  writeFileSync(outputABIPath, placeholderABI);
  writeFileSync(outputAddressesPath, placeholderAddresses);
  
  console.log('Placeholder ABI files generated. Please deploy contracts first.');
  process.exit(0);
}

// Get ABI from the first available deployment
let contractABI = [];
const firstDeployment = Object.values(deployments)[0];
const firstNetwork = firstDeployment.network;
const firstDeploymentFile = join(backendDeploymentsPath, firstNetwork, `${CONTRACT_NAME}.json`);

if (existsSync(firstDeploymentFile)) {
  try {
    const deploymentData = JSON.parse(readFileSync(firstDeploymentFile, 'utf-8'));
    if (deploymentData.abi && Array.isArray(deploymentData.abi)) {
      contractABI = deploymentData.abi;
      console.log(`Using ABI from ${firstNetwork} deployment`);
    }
  } catch (error) {
    console.warn(`Failed to read ABI from ${firstNetwork}:`, error.message);
  }
}

// Generate ABI TypeScript file
const abiContent = `// Auto-generated from backend deployment artifacts
// Do not edit manually - run 'npm run genabi' to regenerate

export const CreditLendingABI = {
  abi: ${JSON.stringify(contractABI, null, 2)} as const,
};`;

// Generate addresses TypeScript file
const addressesEntries = Object.values(deployments)
  .sort((a, b) => a.chainId - b.chainId)
  .map(deployment => {
    const key = deployment.chainId.toString();
    return `  "${key}": {
    address: "${deployment.address}",
    chainId: ${deployment.chainId},
    chainName: "${deployment.chainName}",
  }`;
  })
  .join(',\n');

const addressesContent = `// Auto-generated from backend deployment artifacts
// Do not edit manually - run 'npm run genabi' to regenerate

export const CreditLendingAddresses: Record<string, { address: string; chainId: number; chainName?: string }> = {
${addressesEntries}
};
`;

// Write files
writeFileSync(outputABIPath, abiContent);
writeFileSync(outputAddressesPath, addressesContent);

console.log(`\n✅ Successfully generated ABI files:`);
console.log(`   - ${outputABIPath}`);
console.log(`   - ${outputAddressesPath}`);
console.log(`\n📋 Deployments found:`);
Object.values(deployments).forEach(deployment => {
  console.log(`   - Chain ${deployment.chainId} (${deployment.chainName}): ${deployment.address}`);
});
