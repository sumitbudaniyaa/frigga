import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, FormField, Input, Menu, Modal, StatusTag } from '../index';
import { STATUSES } from '../../../lib/constants';
import { formatRelativeFollowUp } from '../../../lib/format';

describe('UI primitives', () => {
  describe('Button', () => {
    it('renders label and handles clicks when enabled', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Button variant="primary" onClick={onClick}>
          Save
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Save' });
      await user.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('disables interaction and shows loading status when loading is true', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Button variant="primary" loading onClick={onClick}>
          Save
        </Button>,
      );

      const button = screen.getByRole('button', { name: /Save/i });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('status', { name: 'Submitting' })).toBeInTheDocument();

      await user.click(button);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('renders icon and text children as direct flex items of the button', () => {
      render(
        <Button variant="primary">
          <svg data-testid="btn-icon" aria-hidden="true" />
          New application
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'New application' });
      const icon = screen.getByTestId('btn-icon');
      expect(icon.parentElement).toBe(button);
    });
  });

  describe('FormField', () => {
    it('associates label with input and renders error with aria-invalid', () => {
      render(
        <FormField id="company-field" label="Company" required error="Company is required">
          <Input placeholder="Linear" />
        </FormField>,
      );

      const input = screen.getByLabelText(/Company/i);
      expect(input).toHaveAttribute('id', 'company-field');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByRole('alert')).toHaveTextContent('Company is required');
    });

    it('renders hint text when there is no error', () => {
      render(
        <FormField id="url-field" label="Job URL" hint="Must start with http:// or https://">
          <Input />
        </FormField>,
      );

      expect(screen.getByText('Must start with http:// or https://')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Modal', () => {
    function ModalHarness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <Modal open={open} onClose={() => setOpen(false)} title="Edit item">
            <input aria-label="First field" />
            <button type="button" onClick={() => setOpen(false)}>
              Confirm
            </button>
          </Modal>
        </div>
      );
    }

    it('moves focus inside when opened, traps Tab, and closes on Escape', async () => {
      const user = userEvent.setup();
      render(<ModalHarness />);

      const opener = screen.getByRole('button', { name: 'Open' });
      await user.click(opener);

      const dialog = screen.getByRole('dialog', { name: 'Edit item' });
      expect(dialog).toBeInTheDocument();

      // Close button is the first focusable control in Modal header
      const closeBtn = screen.getByRole('button', { name: 'Close dialog' });
      expect(closeBtn).toHaveFocus();

      // Shift+Tab from first focusable element wraps to last focusable element inside modal
      await user.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();

      // Tab from last wraps back to first
      await user.tab();
      expect(closeBtn).toHaveFocus();

      // Escape closes modal and restores focus to opener
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
    });
  });

  describe('StatusTag', () => {
    it('renders readable text labels for every status', () => {
      const expectedLabels: Record<(typeof STATUSES)[number], string> = {
        wishlist: 'Wishlist',
        applied: 'Applied',
        interviewing: 'Interviewing',
        offer: 'Offer',
        rejected: 'Rejected',
        withdrawn: 'Withdrawn',
      };

      render(
        <div>
          {STATUSES.map((status) => (
            <StatusTag key={status} status={status} />
          ))}
        </div>,
      );

      for (const status of STATUSES) {
        expect(screen.getByText(expectedLabels[status])).toBeInTheDocument();
      }
    });
  });

  describe('formatRelativeFollowUp', () => {
    it('formats overdue, today, and upcoming dates using UTC calendar days', () => {
      const now = new Date('2026-12-11T18:00:00.000Z');
      expect(formatRelativeFollowUp('2026-12-09', now)).toEqual({
        text: '2 days overdue',
        tone: 'overdue',
      });
      expect(formatRelativeFollowUp('2026-12-11', now)).toEqual({
        text: 'Due today',
        tone: 'today',
      });
      expect(formatRelativeFollowUp('2026-12-14', now)).toEqual({
        text: 'In 3 days',
        tone: 'upcoming',
      });
    });
  });

  describe('Menu', () => {
    it('focuses first item on open, navigates with ArrowDown, and closes on Escape', async () => {
      const user = userEvent.setup();
      const firstAction = vi.fn();
      const secondAction = vi.fn();

      render(
        <Menu
          trigger={<span>Actions</span>}
          triggerLabel="Open actions"
          items={[
            { id: 'one', label: 'First action', onSelect: firstAction },
            { id: 'two', label: 'Second action', onSelect: secondAction },
          ]}
        />,
      );

      const trigger = screen.getByRole('button', { name: 'Open actions' });
      await user.click(trigger);

      const firstItem = screen.getByRole('menuitem', { name: 'First action' });
      const secondItem = screen.getByRole('menuitem', { name: 'Second action' });
      expect(firstItem).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      expect(secondItem).toHaveFocus();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });
});
