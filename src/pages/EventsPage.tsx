import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar';
import { EventCalendar } from '../components/events/EventCalendar';
import { EventForm } from '../components/events/EventForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { SummaryCard } from '../components/tasks/TaskSummary';
import { useAuth } from '../contexts/AuthContext';
import { mockEvents } from '../data/mockData';
import { isDemoMode } from '../lib/demoMode';
import { getSupabase } from '../lib/supabaseClient';
import { parseLocalDateString, todayLocalDateString } from '../lib/dates';
import {
  buildMonthGrid,
  formatEventTime,
  formatMonthTitle,
  getInitialSeasonIndex,
  getSeasonMonths,
  getWeekdayLabels,
  groupEventsByDate,
} from '../lib/eventCalendar';
import type { CalendarEvent, EventFormData } from '../types';

function monthFirstDay(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-01`;
}

export function EventsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-AR';

  const seasonMonths = useMemo(() => getSeasonMonths(), []);
  const [monthIndex, setMonthIndex] = useState(() => getInitialSeasonIndex(getSeasonMonths()));
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const today = todayLocalDateString();
    const months = getSeasonMonths();
    const inSeason = months.some(
      (m) => today.slice(0, 7) === `${m.year}-${String(m.month + 1).padStart(2, '0')}`,
    );
    return inSeason ? today : null;
  });

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currentMonth = seasonMonths[monthIndex];
  const seasonStart = monthFirstDay(seasonMonths[0].year, seasonMonths[0].month);
  const lastMonth = seasonMonths[seasonMonths.length - 1];
  const seasonEndDay = new Date(lastMonth.year, lastMonth.month + 1, 0).getDate();
  const seasonEnd = `${lastMonth.year}-${String(lastMonth.month + 1).padStart(2, '0')}-${String(seasonEndDay).padStart(2, '0')}`;

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemoMode) {
        setEvents(mockEvents);
        return;
      }

      const { data, error } = await getSupabase()
        .from('events')
        .select('*')
        .gte('event_date', seasonStart)
        .lte('event_date', seasonEnd)
        .order('event_date', { ascending: true })
        .order('event_time', { ascending: true, nullsFirst: true });

      if (error) throw error;
      setEvents(data ?? []);
    } catch (err) {
      console.error('Error loading events:', err);
    } finally {
      setLoading(false);
    }
  }, [seasonStart, seasonEnd]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const eventsByDate = useMemo(() => groupEventsByDate(events), [events]);
  const cells = useMemo(
    () => buildMonthGrid(currentMonth.year, currentMonth.month),
    [currentMonth.year, currentMonth.month],
  );
  const weekdayLabels = useMemo(() => getWeekdayLabels(locale), [locale]);
  const monthTitle = formatMonthTitle(currentMonth.year, currentMonth.month, locale);

  const monthPrefix = `${currentMonth.year}-${String(currentMonth.month + 1).padStart(2, '0')}`;
  const monthEventCount = events.filter((e) => e.event_date.startsWith(monthPrefix)).length;
  const selectedDayEvents = selectedDate ? (eventsByDate[selectedDate] ?? []) : [];

  const addDefaultDate = selectedDate ?? monthFirstDay(currentMonth.year, currentMonth.month);

  const changeMonth = (delta: number) => {
    setMonthIndex((prev) => {
      const next = Math.min(Math.max(prev + delta, 0), seasonMonths.length - 1);
      if (next !== prev) setSelectedDate(null);
      return next;
    });
  };

  const openCreateForm = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEditForm = (event: CalendarEvent) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSave = async (formData: EventFormData) => {
    if (!user) throw new Error(t('events.errorAuth'));

    const payload = {
      title: formData.title,
      description: formData.description || null,
      event_date: formData.event_date,
      event_time: formData.event_time || null,
      updated_at: new Date().toISOString(),
    };

    if (isDemoMode) {
      if (editingEvent) {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingEvent.id ? { ...ev, ...payload } : ev)),
        );
      } else {
        setEvents((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            ...payload,
            created_by: user.id,
            created_at: new Date().toISOString(),
          },
        ]);
      }
      setSelectedDate(formData.event_date);
      return;
    }

    if (editingEvent) {
      const { error } = await getSupabase().from('events').update(payload).eq('id', editingEvent.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await getSupabase()
        .from('events')
        .insert({ ...payload, created_by: user.id });
      if (error) throw new Error(error.message);
    }

    setSelectedDate(formData.event_date);
    await loadEvents();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (isDemoMode) {
        setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      } else {
        const { error } = await getSupabase().from('events').delete().eq('id', deleteTarget.id);
        if (error) throw error;
        setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error('Error deleting event:', err);
    } finally {
      setDeleting(false);
    }
  };

  const selectedDayLabel = selectedDate
    ? parseLocalDateString(selectedDate).toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    : '';

  return (
    <>
      <TopBar
        title={t('events.title')}
        searchPlaceholder={t('events.search')}
        titleAccessory={<span className="hidden sm:block text-sm text-gray-500">{t('events.subtitle')}</span>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <SummaryCard label={t('events.summarySeason')} value={String(events.length)} />
        <SummaryCard label={t('events.summaryMonth')} value={String(monthEventCount)} />
        <SummaryCard
          label={t('events.summarySelected')}
          value={String(selectedDayEvents.length)}
        />
      </div>

      <div className="flex justify-end mb-6">
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sanctuary-teal text-white text-sm font-medium"
        >
          <Plus size={18} />
          {t('events.addEvent')}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          {loading ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-500">
              {t('events.loading')}
            </div>
          ) : (
            <EventCalendar
              monthTitle={monthTitle}
              weekdayLabels={weekdayLabels}
              cells={cells}
              eventsByDate={eventsByDate}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onPrevMonth={() => changeMonth(-1)}
              onNextMonth={() => changeMonth(1)}
              canPrev={monthIndex > 0}
              canNext={monthIndex < seasonMonths.length - 1}
            />
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 text-gray-900">
                <CalendarDays size={18} className="text-sanctuary-teal" />
                <h2 className="font-semibold capitalize">
                  {selectedDate ? selectedDayLabel : t('events.dayPanelTitle')}
                </h2>
              </div>
              {selectedDate && (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sanctuary-teal/10 text-sanctuary-teal text-sm font-medium hover:bg-sanctuary-teal/20"
                >
                  <Plus size={16} />
                  {t('events.addEventShort')}
                </button>
              )}
            </div>

            {!selectedDate ? (
              <p className="text-sm text-gray-500 py-4 text-center">{t('events.selectDayHint')}</p>
            ) : selectedDayEvents.length === 0 ? (
              <div className="border border-dashed border-gray-300 rounded-xl p-6 text-center text-sm text-gray-500">
                {t('events.emptyDay')}
              </div>
            ) : (
              <ul className="space-y-3">
                {selectedDayEvents.map((event) => (
                  <li
                    key={event.id}
                    className="rounded-xl border border-gray-100 p-4 hover:border-sanctuary-teal/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">{event.title}</h3>
                        {event.event_time && (
                          <span className="inline-flex items-center gap-1 mt-1 text-xs text-sanctuary-teal font-medium">
                            <Clock size={13} />
                            {formatEventTime(event.event_time)}
                          </span>
                        )}
                        {event.description && (
                          <p className="text-sm text-gray-600 mt-1.5 whitespace-pre-wrap break-words">
                            {event.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(event)}
                          className="p-1.5 rounded-lg text-sanctuary-teal hover:bg-sanctuary-teal/10"
                          title={t('common.edit')}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                          title={t('common.delete')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <EventForm
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSave}
        initialEvent={editingEvent}
        defaultDate={addDefaultDate}
        minDate={seasonStart}
        maxDate={seasonEnd}
      />

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title={t('events.deleteTitle')}
        message={t('events.deleteConfirm', { title: deleteTarget?.title ?? '' })}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
        isLoading={deleting}
      />
    </>
  );
}
