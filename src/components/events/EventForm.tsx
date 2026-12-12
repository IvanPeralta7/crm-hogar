import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { CalendarEvent, EventFormData } from '../../types';
import { formatEventTime } from '../../lib/eventCalendar';

interface EventFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: EventFormData) => Promise<void>;
  initialEvent?: CalendarEvent | null;
  /** Fecha preseleccionada al crear un evento desde el calendario. */
  defaultDate: string;
  /** Límites de fecha permitidos (temporada diciembre–febrero). */
  minDate?: string;
  maxDate?: string;
}

export function EventForm({
  isOpen,
  onClose,
  onSubmit,
  initialEvent,
  defaultDate,
  minDate,
  maxDate,
}: EventFormProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialEvent?.title ?? '');
    setDescription(initialEvent?.description ?? '');
    setEventDate(initialEvent?.event_date ?? defaultDate);
    setEventTime(formatEventTime(initialEvent?.event_time ?? null));
    setError(null);
  }, [isOpen, initialEvent, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        event_date: eventDate,
        event_time: eventTime,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('events.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="text-lg font-semibold">
            {initialEvent ? t('events.editEvent') : t('events.formAddTitle')}
          </h2>
          <button type="button" onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('events.titleLabel')} *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('events.titlePlaceholder')}
              required
              className="field-input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('events.descriptionLabel')}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('events.descriptionPlaceholder')}
              rows={3}
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('events.dateLabel')} *
              </label>
              <input
                type="date"
                value={eventDate}
                min={minDate}
                max={maxDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
                className="field-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('events.timeOptional')}
              </label>
              <input
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 rounded-xl bg-sanctuary-teal text-white hover:bg-sanctuary-teal-dark disabled:opacity-50"
            >
              {saving ? t('events.saving') : t('events.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
