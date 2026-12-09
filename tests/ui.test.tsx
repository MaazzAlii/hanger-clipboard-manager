import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import App from '../src/App';

describe('App UI rendering', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders Hanger header and default Clothesline view', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getAllByText(/Hanger/i).length).toBeGreaterThan(0);
    });
    expect(screen.getByPlaceholderText(/Search/i)).toBeInTheDocument();
  });

  it('switches between Clothesline, Pinboard, and Dashboard views', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Pinboard/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Pinboard/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Useful Links/i).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: /Dashboard/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Clipboard/i).length).toBeGreaterThan(0);
    });
  });
});
