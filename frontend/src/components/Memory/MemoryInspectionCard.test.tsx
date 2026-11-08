import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryInspectionCard } from './MemoryInspectionCard';
import { Memory } from '../../types';

describe('MemoryInspectionCard Component', () => {
  const mockMemory: Memory = {
    id: 'mem-101',
    userId: 'usr-1',
    title: 'Sunrise at Mount Fuji',
    story: 'Woke up at 4am to catch the golden sun reflecting on the crater.',
    latitude: 35.3606,
    longitude: 138.7274,
    locationName: 'Mount Fuji, Japan',
    country: 'Japan',
    visitedAt: '2026-07-15T04:30:00Z',
    sequenceOrder: 1,
    photos: [
      {
        id: 'photo-1',
        storagePath: 'fuji.jpg',
        publicUrl: 'https://images.example.com/fuji.jpg',
        displayOrder: 0,
        createdAt: '2026-07-15T05:00:00Z',
      },
    ],
    createdAt: '2026-07-15T05:00:00Z',
    updatedAt: '2026-07-15T05:00:00Z',
  };

  it('renders memory title, location, date, and story', () => {
    render(<MemoryInspectionCard memory={mockMemory} onClose={vi.fn()} />);

    expect(screen.getByText('Sunrise at Mount Fuji')).toBeInTheDocument();
    expect(screen.getByText('Mount Fuji, Japan')).toBeInTheDocument();
    expect(screen.getByText(/woke up at 4am to catch the golden sun/i)).toBeInTheDocument();
    expect(screen.getByAltText('Sunrise at Mount Fuji')).toHaveAttribute(
      'src',
      'https://images.example.com/fuji.jpg'
    );
  });

  it('invokes onClose when clicking close button', () => {
    const onClose = vi.fn();
    render(<MemoryInspectionCard memory={mockMemory} onClose={onClose} />);

    const closeBtn = screen.getByRole('button', { name: /close card/i });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('invokes onEdit with memory when clicking Edit button', () => {
    const onEdit = vi.fn();
    render(<MemoryInspectionCard memory={mockMemory} onClose={vi.fn()} onEdit={onEdit} />);

    const editBtn = screen.getByRole('button', { name: /edit memory/i });
    fireEvent.click(editBtn);
    expect(onEdit).toHaveBeenCalledWith(mockMemory);
  });

  it('shows confirmation prompt and triggers onDelete when confirmed', () => {
    const onDelete = vi.fn();
    render(<MemoryInspectionCard memory={mockMemory} onClose={vi.fn()} onDelete={onDelete} />);

    // Initial click on delete button requests confirmation
    const deleteBtn = screen.getByRole('button', { name: /delete memory/i });
    fireEvent.click(deleteBtn);

    // Confirm button should appear
    const confirmBtn = screen.getByRole('button', { name: /confirm delete/i });
    expect(confirmBtn).toBeInTheDocument();

    fireEvent.click(confirmBtn);
    expect(onDelete).toHaveBeenCalledWith('mem-101');
  });

  it('cancels deletion when clicking cancel confirmation', () => {
    const onDelete = vi.fn();
    render(<MemoryInspectionCard memory={mockMemory} onClose={vi.fn()} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole('button', { name: /delete memory/i }));
    const cancelBtn = screen.getByRole('button', { name: /cancel delete/i });
    fireEvent.click(cancelBtn);

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /delete memory/i })).toBeInTheDocument();
  });
});
