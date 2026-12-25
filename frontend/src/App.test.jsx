import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import logs from './__fixtures__/logs.json';
import App from './App';

const contract = vi.hoisted(() => ({ getAllLogs: vi.fn(), addLog: vi.fn() }));

// The wallet and the contract are replaced. The hash functions stay real.
vi.mock('ethers', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    ethers: {
      ...actual.ethers,
      BrowserProvider: class { getSigner() { return {}; } },
      Contract: class { constructor() { return contract; } },
    },
  };
});

beforeEach(() => {
  contract.getAllLogs.mockResolvedValue(logs);
  contract.addLog.mockResolvedValue({ wait: async () => {} });
  window.ethereum = { on: vi.fn(), request: vi.fn(async () => [logs[0].user]) };
});

afterEach(() => {
  delete window.ethereum;
  vi.clearAllMocks();
});

const connect = () => userEvent.click(screen.getByRole('button', { name: 'Connect MetaMask' }));

test('tells the user when MetaMask is not installed', async () => {
  delete window.ethereum;
  render(<App />);
  await connect();
  expect(screen.getByText('MetaMask not found!')).toBeInTheDocument();
});

test('shows the logs with their hash check and the suspicious login', async () => {
  render(<App />);
  await connect();
  expect(await screen.findByText('Security Logs (4)')).toBeInTheDocument();
  expect(screen.getAllByText('VERIFIED')).toHaveLength(4);
  const rows = screen.getAllByRole('row').slice(1);
  expect(within(rows[2]).getByText('SUSPICIOUS')).toBeInTheDocument();
  expect(screen.getAllByText('SUSPICIOUS')).toHaveLength(1);
});

test('shows a mismatch when a log does not match its hash', async () => {
  contract.getAllLogs.mockResolvedValue([{ ...logs[0], details: 'edited' }]);
  render(<App />);
  await connect();
  expect(await screen.findByText('MISMATCH')).toBeInTheDocument();
});

test('sends the action to the contract and reloads the logs', async () => {
  render(<App />);
  await connect();
  await userEvent.click(await screen.findByRole('button', { name: 'Simulate Login' }));
  expect(await screen.findByText('Log recorded: LOGIN')).toBeInTheDocument();
  expect(contract.addLog).toHaveBeenCalledWith('LOGIN', 'User login attempt');
  expect(contract.getAllLogs).toHaveBeenCalledTimes(2);
});

test('shows an error when the contract cannot be read', async () => {
  contract.getAllLogs.mockRejectedValue(new Error('contract not found'));
  render(<App />);
  await connect();
  expect(await screen.findByText('Error: contract not found')).toBeInTheDocument();
});
