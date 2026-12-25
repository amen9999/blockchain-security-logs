import { writeFile } from "node:fs/promises";
import hardhat from "hardhat";

async function main() {
  const { network, artifacts } = hardhat;
  const { ethers } = await import("ethers");
  
  const artifact = await artifacts.readArtifact("SecurityLogs");
  
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const signer = await provider.getSigner();
  
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  
  const address = await contract.getAddress();
  console.log("SecurityLogs deployed to:", address);

  // Tells the web app which contract to use.
  await writeFile(
    new URL("../../frontend/.env.local", import.meta.url),
    `VITE_CONTRACT_ADDRESS=${address}\n`,
  );
  console.log("Address saved in frontend/.env.local");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
