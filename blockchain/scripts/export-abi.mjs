// Copies the contract ABI to the web app. Run it after changing the contract.
import { writeFile } from "node:fs/promises";
import hardhat from "hardhat";

const target = new URL("../../frontend/src/contracts/SecurityLogs.json", import.meta.url);
const { contractName, abi } = await hardhat.artifacts.readArtifact("SecurityLogs");

await writeFile(target, JSON.stringify({ contractName, abi }, null, 2) + "\n");
console.log("ABI written to frontend/src/contracts/SecurityLogs.json");
