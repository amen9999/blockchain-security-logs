import { AbiCoder, ZeroHash, keccak256 } from 'ethers';

const FIELDS = ['bytes32', 'address', 'string', 'string', 'uint256', 'bool'];

// Same formula as addLog() in SecurityLogs.sol.
export function computeLogHash(previousHash, log) {
  return keccak256(
    AbiCoder.defaultAbiCoder().encode(FIELDS, [
      previousHash, log.user, log.actionType, log.details, log.timestamp, log.isSuspicious,
    ])
  );
}

// Recalculates the whole chain. After a changed or missing log, every later log fails too.
export function verifyLogs(logs) {
  let previousHash = ZeroHash;
  return logs.map((log) => {
    previousHash = computeLogHash(previousHash, log);
    return previousHash === log.logHash;
  });
}
