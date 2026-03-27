import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the libratrack heading', () => {
  render(<App />);
  const headingElement = screen.getByRole('heading', { name: /run your library from one hosted webpage/i });
  expect(headingElement).toBeInTheDocument();
});
