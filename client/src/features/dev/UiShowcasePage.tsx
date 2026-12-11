import { Briefcase, MoreHorizontal, Search } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Menu,
  Modal,
  Select,
  Skeleton,
  Spinner,
  StatusTag,
  Textarea,
  useToast,
} from '../../components/ui';
import { STATUSES } from '../../lib/constants';

export function UiShowcasePage() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="flex flex-col gap-8">
      <header className="border-b border-line pb-4">
        <h1 className="text-[32px] leading-tight font-bold">ApplyTrack UI Design System</h1>
        <p className="mt-1 text-[13px] text-ink-secondary">
          Minimal, document-style primitives and states for UI review.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Buttons & Spinner</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" loading>
            Saving
          </Button>
          <Button variant="secondary" size="sm">
            Small
          </Button>
          <Button variant="secondary" size="lg">
            Large
          </Button>
          <Spinner size="md" />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Status Tags & Badges</h2>
        <div className="flex flex-wrap items-center gap-3">
          {STATUSES.map((status) => (
            <StatusTag key={status} status={status} />
          ))}
          <Badge tone="accent">Custom Badge</Badge>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Form Controls</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          <FormField id="dev-company" label="Company" required hint="Employer name">
            <Input placeholder="e.g. Linear" />
          </FormField>

          <FormField id="dev-search" label="Search" error="Search must not be empty">
            <Input
              error
              leadingIcon={<Search size={15} aria-hidden="true" />}
              placeholder="Search company, role, location..."
            />
          </FormField>

          <FormField id="dev-status" label="Status">
            <Select defaultValue="applied">
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField id="dev-notes" label="Notes">
          <Textarea placeholder="Interview takeaways, recruiter contacts..." />
        </FormField>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Interactive Layers (Modal, Confirm, Toast, Menu)</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Open Modal
          </Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Open Confirm Delete
          </Button>
          <Button variant="secondary" onClick={() => toast.success('Application saved')}>
            Success Toast
          </Button>
          <Button variant="secondary" onClick={() => toast.error('Unable to update status')}>
            Error Toast
          </Button>
          <Menu
            trigger={<MoreHorizontal size={16} aria-hidden="true" />}
            triggerLabel="Card actions"
            items={[
              { id: 'applied', label: 'Move to Applied', onSelect: () => toast.info('Applied') },
              {
                id: 'interviewing',
                label: 'Move to Interviewing',
                onSelect: () => toast.info('Interviewing'),
              },
              {
                id: 'delete',
                label: 'Delete',
                danger: true,
                onSelect: () => setConfirmOpen(true),
              },
            ]}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Async States (Skeleton, Empty, Error)</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          <div className="flex flex-col gap-2 rounded-md border border-line p-4">
            <Skeleton width="45%" height={20} />
            <Skeleton width="90%" height={14} />
            <Skeleton width="70%" height={14} />
          </div>

          <EmptyState
            icon={<Briefcase size={18} aria-hidden="true" />}
            title="No applications yet"
            description="Track roles in one calm workspace."
            action={<Button variant="primary">Add your first application</Button>}
          />

          <ErrorState
            message="Unable to load applications right now."
            onRetry={() => toast.info('Retrying...')}
          />
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Modal"
        description="Press Escape or click outside to close. Focus stays trapped inside."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              Done
            </Button>
          </>
        }
      >
        <FormField id="modal-input" label="Quick note">
          <Input placeholder="Focus starts on first input..." />
        </FormField>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          toast.success('Confirmed delete');
        }}
        title="Delete application?"
        description="This action cannot be undone."
        confirmLabel="Delete"
      />
    </div>
  );
}
