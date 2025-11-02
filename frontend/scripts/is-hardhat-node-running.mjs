// Check if hardhat node is running
import { JsonRpcProvider } from 'ethers';

const rpcUrl = 'http://localhost:8545';

async function checkHardhatNode() {
  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const blockNumber = await provider.getBlockNumber();
    console.log(`Hardhat node is running at block ${blockNumber}`);
    process.exit(0);
  } catch (error) {
    console.error('Hardhat node is not running:', error.message);
    process.exit(1);
  }
}

checkHardhatNode();

