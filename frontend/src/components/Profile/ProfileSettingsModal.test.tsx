import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { UserProfile } from '../../types';

describe('ProfileSettingsModal Component', () => {
  const mockProfile: UserProfile = {
    id: 'usr-1',
    email: 'explorer@roamify.app',
    fullName: 'Jane Doe',
    avatarUrl: 'https://images.example.com/jane.jpg',
    homeCountry: 'Norway',
    preferredCurrency: 'EUR',
    preferredUnit: 'km',
    bio: 'Wanderer seeking the aurora borealis.',
    homeCity: 'Bergen',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ProfileSettingsModal
        isOpen={false}
        profile={mockProfile}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('pre-populates fields with user profile data', () => {
    render(
      <ProfileSettingsModal
        isOpen={true}
        profile={mockProfile}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: /profile settings/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/display name/i)).toHaveValue('Jane Doe');
    expect(screen.getByLabelText(/home country/i)).toHaveValue('Norway');
    expect(screen.getByLabelText(/home city/i)).toHaveValue('Bergen');
    expect(screen.getByLabelText(/avatar url/i)).toHaveValue('https://images.example.com/jane.jpg');
  });

  it('submits updated profile data including preferredUnit on save', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <ProfileSettingsModal isOpen={true} profile={mockProfile} onClose={onClose} onSave={onSave} />
    );

    fireEvent.change(screen.getByLabelText(/display name/i), {
      target: { value: 'Jane Explorer' },
    });
    fireEvent.change(screen.getByLabelText(/distance unit/i), {
      target: { value: 'mi' },
    });

    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'Jane Explorer',
          preferredUnit: 'mi',
        })
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('displays error message when onSave fails', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Profile update failed'));

    render(
      <ProfileSettingsModal isOpen={true} profile={mockProfile} onClose={vi.fn()} onSave={onSave} />
    );

    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(screen.getByText(/profile update failed/i)).toBeInTheDocument();
    });
  });

  it('invokes onClose when clicking cancel or close button', () => {
    const onClose = vi.fn();
    render(
      <ProfileSettingsModal
        isOpen={true}
        profile={mockProfile}
        onClose={onClose}
        onSave={vi.fn()}
      />
    );

    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    const closeBtn = screen.getByRole('button', { name: /close modal/i });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
