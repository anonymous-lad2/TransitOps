import { render, screen } from '@testing-library/react';
import App from './App';

test('renders transit demo heading', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /operations, routes, and live status/i })).toBeInTheDocument();
});
