import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Fecha objetivo: 14 de febrero de 2027 (hora local).
const TARGET = new Date(2027, 1, 14, 0, 0, 0).getTime();

function getRemaining() {
  const diff = Math.max(TARGET - Date.now(), 0);
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return { days, hours, minutes };
}

export function FeliCountdown() {
  const { t } = useTranslation();
  const [remaining, setRemaining] = useState(getRemaining);

  useEffect(() => {
    const id = setInterval(() => setRemaining(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  const units = [
    { key: 'days', value: remaining.days, label: t('feli.countdown.days') },
    { key: 'hours', value: remaining.hours, label: t('feli.countdown.hours') },
    { key: 'minutes', value: remaining.minutes, label: t('feli.countdown.minutes') },
  ];

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-sm font-semibold text-blue-900/70">
        {t('feli.countdown.title')}
      </span>
      <div className="flex items-center gap-1.5">
        {units.map((unit) => (
          <div
            key={unit.key}
            className="flex flex-col items-center min-w-[3.25rem] rounded-2xl bg-white/90 border border-blue-100 shadow-sm px-3 py-1.5"
          >
            <span className="text-xl font-bold leading-none text-blue-600 tabular-nums">
              {String(unit.value).padStart(2, '0')}
            </span>
            <span className="text-[0.65rem] uppercase tracking-wide text-gray-500">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
