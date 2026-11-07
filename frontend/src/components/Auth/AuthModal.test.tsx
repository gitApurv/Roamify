import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthModal } from './AuthModal';
import * as supabaseService from '../../services/supabaseClient';

vi.mock('../../services/supabaseClient', () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  getCurrentUser: vi.fn(),
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    },
  },
}));

describe('AuthModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(<AuthModal isOpen={false} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders sign in form with email and password inputs by default', () => {
    render(<AuthModal isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
  });

  it('switches to create account mode when toggle link is clicked', () => {
    render(<AuthModal isOpen={true} onClose={vi.fn()} />);

    const switchBtn = screen.getByRole('button', { name: /don't have an account\? sign up/i });
    fireEvent.click(switchBtn);

    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^create account$/i })).toBeInTheDocument();
  });

  it('submits sign in credentials and invokes onSuccess and onClose', async () => {
    vi.mocked(supabaseService.signIn).mockResolvedValue({
      user: { id: 'u-1', email: 'traveler@roamify.app' } as any,
      session: { access_token: 'fake-jwt-token' } as any,
    });

    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'traveler@roamify.app' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'secretPassword123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(supabaseService.signIn).toHaveBeenCalledWith(
        'traveler@roamify.app',
        'secretPassword123'
      );
      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('submits sign up details and invokes onSuccess and onClose', async () => {
    vi.mocked(supabaseService.signUp).mockResolvedValue({
      user: { id: 'u-2', email: 'newbie@roamify.app' } as any,
      session: { access_token: 'fake-jwt-token-2' } as any,
    });

    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(<AuthModal isOpen={true} onClose={onClose} onSuccess={onSuccess} />);

    // Toggle to Sign Up
    fireEvent.click(screen.getByRole('button', { name: /don't have an account\? sign up/i }));

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Marco Polo' },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'newbie@roamify.app' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'adventure2026' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^create account$/i }));

    await waitFor(() => {
      expect(supabaseService.signUp).toHaveBeenCalledWith(
        'newbie@roamify.app',
        'adventure2026',
        'Marco Polo'
      );
      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('displays error message when authentication fails', async () => {
    vi.mocked(supabaseService.signIn).mockRejectedValue(new Error('Invalid login credentials'));

    render(<AuthModal isOpen={true} onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'bad@roamify.app' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpass' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid login credentials/i)).toBeInTheDocument();
    });
  });
});
