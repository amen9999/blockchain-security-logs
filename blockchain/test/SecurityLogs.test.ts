import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { AbiCoder, ZeroHash, keccak256 } from "ethers";
import { network } from "hardhat";

// Same formula as the contract, written again here to check it independently.
function hashLog(previousHash: string, log: any): string {
  return keccak256(
    AbiCoder.defaultAbiCoder().encode(
      ["bytes32", "address", "string", "string", "uint256", "bool"],
      [previousHash, log.user, log.actionType, log.details, log.timestamp, log.isSuspicious],
    ),
  );
}

describe("SecurityLogs", () => {
  let ethers: any;
  let contract: any;
  let alice: any;
  let bob: any;
  let nextTime: number;

  // Adds a log in a block mined exactly `seconds` after the previous one.
  async function addLog(actionType: string, seconds = 1, signer = alice) {
    nextTime += seconds;
    await ethers.provider.send("evm_setNextBlockTimestamp", [nextTime]);
    const tx = await contract.connect(signer).addLog(actionType, `${actionType} details`);
    return tx.wait();
  }

  async function flags(): Promise<boolean[]> {
    return (await contract.getAllLogs()).map((log: any) => log.isSuspicious);
  }

  beforeEach(async () => {
    ({ ethers } = await network.create());
    [alice, bob] = await ethers.getSigners();
    contract = await ethers.deployContract("SecurityLogs");
    nextTime = (await ethers.provider.getBlock("latest")).timestamp + 100;
  });

  describe("storage", () => {
    it("starts empty", async () => {
      assert.equal(await contract.getLogsCount(), 0n);
      assert.equal(await contract.lastLogHash(), ZeroHash);
    });

    it("stores the sender, the block time and the text of the event", async () => {
      await addLog("ACCESS");
      const [log] = await contract.getAllLogs();
      assert.equal(log.user, alice.address);
      assert.equal(log.actionType, "ACCESS");
      assert.equal(log.details, "ACCESS details");
      assert.equal(log.timestamp, BigInt(nextTime));
      assert.equal(log.isSuspicious, false);
    });

    it("returns the logs of one wallet only", async () => {
      await addLog("ACCESS", 1, alice);
      await addLog("DOWNLOAD", 1, bob);
      await addLog("LOGOUT", 1, alice);
      const actions = async (user: string) =>
        (await contract.getUserLogs(user)).map((log: any) => log.actionType);
      assert.deepEqual(await actions(alice.address), ["ACCESS", "LOGOUT"]);
      assert.deepEqual(await actions(bob.address), ["DOWNLOAD"]);
      assert.equal(await contract.getLogsCount(), 3n);
    });

    it("emits LogAdded with the stored values", async () => {
      const receipt = await addLog("DOWNLOAD");
      const event = contract.interface.parseLog(receipt.logs[0]);
      const [log] = await contract.getAllLogs();
      assert.equal(event.name, "LogAdded");
      assert.deepEqual(
        [...event.args],
        [log.user, log.actionType, log.timestamp, log.logHash, log.isSuspicious],
      );
    });
  });

  describe("hash chain", () => {
    it("can be recalculated from the stored logs", async () => {
      await addLog("LOGIN", 1, alice);
      await addLog("DOWNLOAD", 1, bob);
      await addLog("LOGOUT", 1, alice);
      let previousHash = ZeroHash;
      for (const log of await contract.getAllLogs()) {
        assert.equal(log.logHash, hashLog(previousHash, log));
        previousHash = log.logHash;
      }
      assert.equal(await contract.lastLogHash(), previousHash);
    });

    it("gives different hashes when text moves from one field to the other", async () => {
      const hashOf = async (actionType: string, details: string) => {
        const { ethers: fresh } = await network.create();
        const other = await fresh.deployContract("SecurityLogs");
        await fresh.provider.send("evm_setNextBlockTimestamp", [nextTime]);
        await (await other.addLog(actionType, details)).wait();
        return other.lastLogHash();
      };
      assert.equal(await hashOf("AB", "C"), await hashOf("AB", "C"));
      assert.notEqual(await hashOf("AB", "C"), await hashOf("A", "BC"));
    });
  });

  describe("login rule", () => {
    it("flags the third login and the next ones when each is less than 30 seconds apart", async () => {
      for (let i = 0; i < 4; i++) await addLog("LOGIN", 29);
      assert.deepEqual(await flags(), [false, false, true, true]);
    });

    it("starts counting again after 30 seconds without a login", async () => {
      await addLog("LOGIN", 1);
      await addLog("LOGIN", 1);
      await addLog("LOGIN", 30);
      await addLog("LOGIN", 1);
      await addLog("LOGIN", 1);
      assert.deepEqual(await flags(), [false, false, false, false, true]);
    });

    it("counts each wallet separately", async () => {
      await addLog("LOGIN", 1, alice);
      await addLog("LOGIN", 1, bob);
      await addLog("LOGIN", 1, alice);
      await addLog("LOGIN", 1, bob);
      assert.deepEqual(await flags(), [false, false, false, false]);
    });

    it("never flags other actions", async () => {
      for (let i = 0; i < 4; i++) await addLog("DOWNLOAD", 1);
      assert.deepEqual(await flags(), [false, false, false, false]);
    });
  });
});
