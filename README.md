# Blockchain Security Logger

[![CI](https://github.com/amen9999/blockchain-security-logs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/amen9999/blockchain-security-logs/actions/workflows/ci.yml)

A small web app that records security events, such as logins and file downloads, on an Ethereum smart contract. Each log is linked to the previous one by its hash, so anyone can check that a copy of the logs is complete and unchanged. The contract also flags repeated logins on its own.

It runs on a local test blockchain, so it needs no real funds.

![Solidity](https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-3-F0D040)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![ethers](https://img.shields.io/badge/ethers-6-2535A0?logo=ethers&logoColor=white)

## Architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.svg">
  <img alt="The React app simulates an event, MetaMask signs the transaction, and the SecurityLogs contract applies the login rule and stores the log with its hash. The app then reads the logs back and recalculates every hash." src="docs/images/architecture-light.svg">
</picture>

1. A button in the app simulates an event: login, resource access, logout or download.
2. MetaMask asks the user to sign the transaction.
3. The contract records who sent it and the block time.
4. For a login, it applies the detection rule below.
5. It calculates the log's hash, stores the log and emits a `LogAdded` event.
6. The app reads all the logs, recalculates every hash and shows the result in a table.

**Detection rule:** a login is flagged as suspicious from the third one in a row by the same wallet, when each comes less than 30 seconds after the previous one.

## How the hashes work

The contract calculates each hash from the values it stores and from the hash of the previous log:

```text
logHash = keccak256(abi.encode(previousHash, user, actionType, details, timestamp, isSuspicious))
```

The first log uses a previous hash of zero. If a log is changed or removed in a copy, its hash and all the hashes after it stop matching.

To check an exported copy, recalculate the chain from the first log and compare the last hash with `lastLogHash()` on the contract. This proves that the copy matches what the contract recorded, not that the event itself really happened.

![Six logs in the app, with every hash verified and the third login in a row flagged as suspicious](docs/images/app.png)

## Run it locally

You need Node.js 22.13 or later and the [MetaMask](https://metamask.io) browser extension.

**1. Start the local blockchain**, and leave it running:

```bash
git clone --depth 1 https://github.com/amen9999/blockchain-security-logs.git
cd blockchain-security-logs/blockchain
npm ci
npm run node
```

**2. Deploy the contract**, in a second terminal:

```bash
cd blockchain-security-logs/blockchain
npm run deploy
```

It prints the contract address and saves it in `frontend/.env.local`, where the app reads it.

**3. Set up MetaMask:**

- Add a network with the RPC URL `http://127.0.0.1:8545`, the chain ID `31337` and the currency `ETH`.
- Import one of the test accounts printed by `npm run node`, using its private key. These keys are public, so never send real funds to them.

**4. Start the app:**

```bash
cd blockchain-security-logs/frontend
npm ci
npm run dev
```

Open <http://localhost:3000>, connect MetaMask, and click **Simulate Login** three times within 30 seconds of each other to see a suspicious log.

**If something goes wrong:**

- **You restarted the node:** deploy again, then clear the account's activity data in MetaMask.
- **MetaMask says the request is deceptive:** local test addresses are the same on every computer, so MetaMask can confuse them with addresses reported on real networks. Check that you are on the local network, then run `npm run deploy` again to get a new address.

## Smart contract

| Function | What it does |
|---|---|
| `addLog(actionType, details)` | Applies the login rule, calculates the hash and stores the log |
| `getAllLogs()` | Returns every log |
| `getUserLogs(address)` | Returns the logs of one wallet |
| `getLogsCount()` | Returns the number of logs |
| `lastLogHash()` | Returns the hash of the newest log |

The contract has no function to edit or delete a log.

## Tests

```bash
npm test
```

Run it in `blockchain/` for the contract (storage, hash chain and login rule) or in `frontend/` for the app (hash check and interface). GitHub Actions runs both on every push, builds the app and checks that its copy of the ABI matches the contract.

After changing the contract, run `npm run export-abi` in `blockchain/` to update that copy.

## Project structure

```text
blockchain/
├── contracts/SecurityLogs.sol         the smart contract
├── test/SecurityLogs.test.ts          contract tests
├── scripts/deploy.mjs                 deploys and gives the address to the app
├── scripts/export-abi.mjs             copies the ABI to the web app
├── ignition/modules/SecurityLogs.ts   same deployment with Hardhat Ignition
└── hardhat.config.ts
frontend/
└── src/
    ├── App.jsx                        wallet connection, actions and log table
    ├── logChain.js                    recalculates and checks the hashes
    └── contracts/SecurityLogs.json    contract ABI, copied from the Hardhat build
.github/workflows/ci.yml               automatic checks
docs/images/                           diagram and screenshot
```

## Limitations

- The events are simulated with buttons. No real system sends logs yet.
- Anyone can call `addLog`, and the contract can't check that an event really happened.
- Logs are public on the chain, so real personal data should not be stored in them.
- The contract only runs on a local test blockchain, and it has not been audited.

## License

[MIT](LICENSE)
