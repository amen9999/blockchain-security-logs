import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

test('shows the connect button before a wallet is connected', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: /connect metamask/i })).toBeInTheDocument();
  expect(screen.queryByText(/simulate actions/i)).not.toBeInTheDocument();
});

test('tells the user when MetaMask is not installed', () => {
  render(<App />);
  userEvent.click(screen.getByRole('button', { name: /connect metamask/i }));
  expect(screen.getByText('MetaMask not found!')).toBeInTheDocument();
});
