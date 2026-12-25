# Blockchain Security Logger

A small web app that records security events, such as logins and file downloads, on an Ethereum smart contract. The contract has no function to edit or delete a log, and it flags repeated logins on its own.

It runs on a local test blockchain, so it needs no real funds.

![Solidity](https://img.shields.io/badge/Solidity-0.8.28-363636?logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-3-F0D040)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![ethers](https://img.shields.io/badge/ethers-6-2535A0?logo=ethers&logoColor=white)

## Architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.svg">
  <img alt="The React app hashes an event, MetaMask signs the transaction, and the SecurityLogs contract applies the login rule and stores the log. The app then reads the logs back." src="docs/images/architecture-light.svg">
</picture>

1. A button in the app simulates an event: login, resource access, logout or download. The app computes its keccak256 hash.
2. MetaMask asks the user to sign the transaction.
3. The contract records who sent it and the block time.
4. For a login, it applies the detection rule below.
5. It stores the log and emits a `LogAdded` event.
6. The app reads all the logs and shows them in a table.

**Detection rule:** a login is flagged as suspicious from the third one in a row by the same wallet, when each comes less than 30 seconds after the previous one.

![Six logs in the app, with the third login in a row flagged as suspicious](docs/images/app.png)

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

It prints the contract address. The first deployment on a fresh node always gives `0x5FbDB2315678afecb367f032d93F642f64180aa3`, which the app uses by default.

**3. Set up MetaMask:**

- Add a network with the RPC URL `http://127.0.0.1:8545`, the chain ID `31337` and the currency `ETH`.
- Import one of the test accounts printed by `npm run node`, using its private key. These keys are public, so never send real funds to them.

**4. Start the app:**

```bash
cd blockchain-security-logs/frontend
npm ci
npm start
```

Open <http://localhost:3000>, connect MetaMask, and click **Simulate Login** three times within 30 seconds of each other to see a suspicious log.

If the contract has another address, put `REACT_APP_CONTRACT_ADDRESS=0x...` in `frontend/.env.local` before starting the app. After restarting the node, deploy again and clear the account's activity data in MetaMask.

## Smart contract

| Function | What it does |
|---|---|
| `addLog(actionType, details, logHash)` | Applies the login rule, then stores the log |
| `getAllLogs()` | Returns every log |
| `getUserLogs(address)` | Returns the logs of one wallet |
| `getLogsCount()` | Returns the number of logs |

## Project structure

```text
blockchain/
├── contracts/SecurityLogs.sol         the smart contract
├── scripts/deploy.mjs                 deployment script used above
├── ignition/modules/SecurityLogs.ts   same deployment with Hardhat Ignition
└── hardhat.config.ts
frontend/
└── src/
    ├── App.js                         wallet connection, actions and log table
    ├── App.test.js                    interface tests (npm test)
    └── contracts/SecurityLogs.json    contract ABI, copied from the Hardhat build
docs/images/                           diagram and screenshot
```

## Limitations

- The events are simulated with buttons. No real system sends logs yet.
- Anyone can call `addLog`, and the contract doesn't check that the hash matches the event.
- Logs are public on the chain, so real personal data should not be stored in them.
- The contract has no automated tests. Only the interface has some.
