import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarEvent } from '../../types';
import { getDayEventStyle, isToday, type CalendarCell } from '../../lib/eventCalendar';

interface EventCalendarProps {
  monthTitle: string;
  weekdayLabels: string[];
  cells: CalendarCell[];
  eventsByDate: Record<string, CalendarEvent[]>;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  canPrev: boolean;
  canNext: boolean;
}

export function EventCalendar({
  monthTitle,
  weekdayLabels,
  cells,
  eventsByDate,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  canPrev,
  canNext,
}: EventCalendarProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <button
          type="button"
          onClick={onPrevMonth}
          disabled={!canPrev}
          title={t('events.prevMonth')}
          className="p-2 rounded-xl text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="text-lg font-semibold text-gray-900 capitalize">{monthTitle}</h2>
        <button
          type="button"
          onClick={onNextMonth}
          disabled={!canNext}
          title={t('events.nextMonth')}
          className="p-2 rounded-xl text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
        {weekdayLabels.map((label, i) => (
          <div
            key={`${label}-${i}`}
            className="text-center text-xs font-medium text-gray-400 uppercase tracking-wide py-1"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {cells.map((cell, index) => {
          if (!cell.date) {
            return <div key={`blank-${index}`} className="aspect-square" />;
          }

          const dayEvents = eventsByDate[cell.date] ?? [];
          const count = dayEvents.length;
          const hasEvents = count > 0;
          const isSelected = cell.date === selectedDate;
          const today = isToday(cell.date);
          const eventStyle = getDayEventStyle(count);

          let cellColor: string;
          if (hasEvents) {
            cellColor = eventStyle.cell;
          } else if (today) {
            cellColor = 'bg-sanctuary-teal/10 border-sanctuary-teal/40 text-gray-900 hover:bg-sanctuary-teal/20';
          } else {
            cellColor = 'bg-white border-gray-100 text-gray-700 hover:bg-gray-50';
          }

          let ring = '';
          if (isSelected) {
            ring = ' ring-[3px] ring-inset ring-green-700';
          } else if (today) {
            ring = ' ring-2 ring-inset ring-sanctuary-teal';
          }

          return (
            <button
              key={cell.date}
              type="button"
              onClick={() => onSelectDate(cell.date!)}
              className={`aspect-square rounded-xl border p-1 sm:p-2 flex flex-col items-center justify-start gap-1 transition-colors text-sm ${cellColor}${ring}`}
            >
              <span className="font-medium">{cell.day}</span>
              {hasEvents && (
                <span
                  className={`mt-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full leading-none ${eventStyle.badge}`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
