import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CreateTripModal } from './CreateTripModal';

describe('CreateTripModal Component', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <CreateTripModal isOpen={false} onClose={vi.fn()} onSubmit={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders form elements when isOpen is true', () => {
    render(<CreateTripModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />);

    expect(screen.getByRole('heading', { name: /create new journey/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/journey name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/end date/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^create journey$/i })).toBeInTheDocument();
  });

  it('submits trip data on valid form submission', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<CreateTripModal isOpen={true} onClose={onClose} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/journey name/i), {
      target: { value: 'Patagonia Odyssey' },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'Trekking through glaciers and mountains' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: '2026-12-01' },
    });
    fireEvent.change(screen.getByLabelText(/end date/i), {
      target: { value: '2026-12-15' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^create journey$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Patagonia Odyssey',
        description: 'Trekking through glaciers and mountains',
        startDate: '2026-12-01',
        endDate: '2026-12-15',
        coverImageUrl: undefined,
      });
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('displays error message when onSubmit fails', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Trip title already exists'));

    render(<CreateTripModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/journey name/i), {
      target: { value: 'Duplicate Trip' },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: '2026-05-01' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^create journey$/i }));

    await waitFor(() => {
      expect(screen.getByText(/trip title already exists/i)).toBeInTheDocument();
    });
  });

  it('calls onClose when close or cancel button is clicked', () => {
    const onClose = vi.fn();
    render(<CreateTripModal isOpen={true} onClose={onClose} onSubmit={vi.fn()} />);

    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    const closeBtn = screen.getByRole('button', { name: /close modal/i });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
