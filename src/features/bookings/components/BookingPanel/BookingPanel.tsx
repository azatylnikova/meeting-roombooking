import { useEffect, useRef, type Ref } from 'react';
import { isBookingLocked, normalizeTitle } from '../../../../domain/booking-rules';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import type { BookingFormValues } from '../../form/booking-resolver';
import { useCreateBooking, useDeleteBooking, useUpdateBooking } from '../../queries';
import { classifySaveError, useSaveFeedback } from '../../use-save-feedback';
import { BookingForm, type BookingFormHandle } from '../BookingForm/BookingForm';
import { DeleteConfirm } from '../DeleteConfirm/DeleteConfirm';
import { UnsavedChangesBanner } from '../UnsavedChangesBanner/UnsavedChangesBanner';
import styles from './BookingPanel.module.css';

export type PanelMode =
  | { mode: 'create'; initialValues?: BookingFormValues }
  | { mode: 'edit'; booking: Booking }
  | { mode: 'view'; booking: Booking };

type BookingPanelProps = {
  formRef?: Ref<BookingFormHandle>;
  mode: PanelMode;
  onModeChange: (mode: PanelMode) => void;
  date: string;
  now: Date;
  /** Bookings of the date; undefined while the schedule is loading or failed. */
  bookings: Booking[] | undefined;
  isSchedulePending: boolean;
  /** Called with the id of a freshly saved booking, to highlight it. */
  onSaved?: (id: string) => void;
  /** Called with the clashing booking's id after a 409, and with null once resolved. */
  onConflict?: (id: string | null) => void;
  /** Reports unsaved changes of the edit form, to guard date changes. */
  onDirtyChange?: (isDirty: boolean) => void;
  /** Set while a date change waits for the user to confirm dropping unsaved edits. */
  unsavedPrompt?: { onGo: () => void; onStay: () => void } | null;
};

const TITLES: Record<PanelMode['mode'], string> = {
  create: ru.panel.createTitle,
  edit: ru.panel.editTitle,
  view: ru.panel.viewTitle,
};

const toFormValues = (b: Booking): BookingFormValues => ({
  start: b.start,
  end: b.end,
  title: b.title ?? '',
});

export function BookingPanel({
  formRef,
  mode,
  onModeChange,
  date,
  now,
  bookings,
  isSchedulePending,
  onSaved,
  onConflict,
  onDirtyChange,
  unsavedPrompt,
}: BookingPanelProps) {
  const createBooking = useCreateBooking();
  const updateBooking = useUpdateBooking();
  const deleteBooking = useDeleteBooking();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedback = useSaveFeedback(onConflict);
  const { showStatus } = feedback;

  // SPEC §9.8: an edited booking that has started meanwhile can only be viewed.
  const lockedEditBooking =
    mode.mode === 'edit' && isBookingLocked(mode.booking, now) ? mode.booking : null;
  useEffect(() => {
    if (lockedEditBooking) {
      onModeChange({ mode: 'view', booking: lockedEditBooking });
      showStatus(ru.panel.becameLocked);
    }
  }, [lockedEditBooking, onModeChange, showStatus]);

  /** Back to an empty create form with a status message and focus on the heading. */
  const finish = (message: string) => {
    feedback.showStatus(message);
    onModeChange({ mode: 'create' });
    headingRef.current?.focus();
  };

  const succeed = (booking: Booking, message: string) => {
    onSaved?.(booking.id);
    finish(message);
  };

  const handleCreate = async (values: BookingFormValues): Promise<boolean> => {
    feedback.startAttempt();
    try {
      const created = await createBooking.mutateAsync({
        date,
        start: values.start,
        end: values.end,
        title: normalizeTitle(values.title),
      });
      succeed(created, ru.status.created(created.start, created.end));
      return true;
    } catch (error) {
      // The form keeps its values; on 409 the refetched schedule makes validation show OVERLAP.
      feedback.fail(error);
      return false;
    }
  };

  const handleUpdate = (booking: Booking) => async (values: BookingFormValues) => {
    feedback.startAttempt();
    try {
      const updated = await updateBooking.mutateAsync({
        id: booking.id,
        date: booking.date,
        // An empty string clears the title on the server.
        patch: { start: values.start, end: values.end, title: values.title.trim() },
      });
      succeed(updated, ru.status.saved);
      return true;
    } catch (error) {
      const kind = feedback.fail(error, {
        notFound: ru.errors.deletedWhileEditing,
        locked: ru.errors.bookingLocked,
      });
      if (kind === 'notFound') onModeChange({ mode: 'create', initialValues: values });
      if (kind === 'locked') onModeChange({ mode: 'view', booking });
      return false;
    }
  };

  const handleDelete = async (booking: Booking) => {
    feedback.startAttempt();
    try {
      await deleteBooking.mutateAsync({ id: booking.id, date: booking.date });
      finish(ru.status.deleted);
    } catch (error) {
      // Already gone: the goal is reached, so it is a status, not an error (SPEC §10).
      const kind = classifySaveError(error);
      if (kind === 'notFound') {
        finish(ru.status.alreadyDeleted);
        return;
      }
      feedback.fail(error, { locked: ru.errors.bookingLocked });
      if (kind === 'locked') onModeChange({ mode: 'view', booking });
    }
  };

  const toCreate = () => onModeChange({ mode: 'create' });
  const isEditBusy = updateBooking.isPending || deleteBooking.isPending;

  const renderBody = () => {
    switch (mode.mode) {
      case 'view':
        return (
          <div className={styles.view}>
            <p className={styles.viewTime}>
              {ru.grid.timeRange(mode.booking.start, mode.booking.end)}
            </p>
            <p>{mode.booking.title ?? ru.grid.untitled}</p>
            <p className={styles.hint}>{ru.panel.lockedHint}</p>
            <button type="button" className={styles.button} onClick={toCreate}>
              {ru.panel.close}
            </button>
          </div>
        );
      case 'edit':
        return (
          <BookingForm
            key={`edit:${mode.booking.id}`}
            ref={formRef}
            date={date}
            now={now}
            bookings={bookings}
            isSchedulePending={isSchedulePending}
            editingId={mode.booking.id}
            defaultValues={toFormValues(mode.booking)}
            submitLabel={ru.form.submitSave}
            onSubmit={handleUpdate(mode.booking)}
            isSubmitting={updateBooking.isPending}
            onValuesChange={feedback.onFieldChange}
            onDirtyChange={onDirtyChange}
            actions={
              <>
                <button
                  type="button"
                  className={styles.button}
                  disabled={isEditBusy}
                  onClick={toCreate}
                >
                  {ru.panel.cancel}
                </button>
                <DeleteConfirm
                  start={mode.booking.start}
                  end={mode.booking.end}
                  isDeleting={deleteBooking.isPending}
                  onConfirm={() => void handleDelete(mode.booking)}
                />
              </>
            }
          />
        );
      case 'create':
        return (
          <BookingForm
            key="create"
            ref={formRef}
            date={date}
            now={now}
            bookings={bookings}
            isSchedulePending={isSchedulePending}
            defaultValues={mode.initialValues}
            onSubmit={handleCreate}
            isSubmitting={createBooking.isPending}
            onValuesChange={feedback.onFieldChange}
          />
        );
    }
  };

  return (
    <div className={styles.panel}>
      <h2 id="panel-title" ref={headingRef} tabIndex={-1} className={styles.title}>
        {TITLES[mode.mode]}
      </h2>

      <div role="status" aria-live="polite" className={styles.status}>
        {feedback.status}
      </div>

      {unsavedPrompt && (
        <UnsavedChangesBanner onGo={unsavedPrompt.onGo} onStay={unsavedPrompt.onStay} />
      )}

      {feedback.alert && (
        <div role="alert" className={styles.alert}>
          {feedback.alert.message}
        </div>
      )}

      {renderBody()}
    </div>
  );
}
