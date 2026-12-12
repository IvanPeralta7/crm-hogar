import type { CalendarEvent } from '../types';
import { todayLocalDateString } from './dates';

export interface SeasonMonth {
  /** Año del mes (4 dígitos). */
  year: number;
  /** Índice de mes 0-11 (0 = Enero). */
  month: number;
}

export interface CalendarCell {
  /** Fecha YYYY-MM-DD, o null para celdas de relleno. */
  date: string | null;
  /** Número de día del mes, o null para relleno. */
  day: number | null;
}

/**
 * Meses de la temporada visibles en el calendario de Eventos:
 * Diciembre, Enero y Febrero. Si la fecha de referencia cae en Enero o
 * Febrero, se usa el Diciembre del año anterior (la temporada ya arrancó).
 */
export function getSeasonMonths(reference = new Date()): SeasonMonth[] {
  const refMonth = reference.getMonth();
  const refYear = reference.getFullYear();
  const decemberYear = refMonth <= 1 ? refYear - 1 : refYear;

  return [
    { year: decemberYear, month: 11 }, // Diciembre
    { year: decemberYear + 1, month: 0 }, // Enero
    { year: decemberYear + 1, month: 1 }, // Febrero
  ];
}

/** Índice del mes de la temporada que contiene a hoy (o 0 si hoy no entra). */
export function getInitialSeasonIndex(months: SeasonMonth[], reference = new Date()): number {
  const idx = months.findIndex(
    (m) => m.year === reference.getFullYear() && m.month === reference.getMonth(),
  );
  return idx === -1 ? 0 : idx;
}

/**
 * Construye la grilla mensual (semanas de lunes a domingo) con celdas de
 * relleno al inicio y al final para completar las filas.
 */
export function buildMonthGrid(year: number, month: number): CalendarCell[] {
  const firstWeekday = new Date(year, month, 1).getDay(); // 0 = domingo
  const leadingBlanks = (firstWeekday + 6) % 7; // semana arranca el lunes
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = 0; i < leadingBlanks; i += 1) {
    cells.push({ date: null, day: null });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ date, day });
  }

  while (cells.length % 7 !== 0) {
    cells.push({ date: null, day: null });
  }

  return cells;
}

/** Agrupa los eventos por fecha (clave YYYY-MM-DD) y los ordena por hora. */
export function groupEventsByDate(events: CalendarEvent[]): Record<string, CalendarEvent[]> {
  const map: Record<string, CalendarEvent[]> = {};

  for (const event of events) {
    const key = event.event_date;
    if (!map[key]) map[key] = [];
    map[key].push(event);
  }

  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => (a.event_time ?? '99:99').localeCompare(b.event_time ?? '99:99'));
  }

  return map;
}

/** Nombres cortos de los días de la semana (lunes → domingo) según idioma. */
export function getWeekdayLabels(locale: string): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  // 1 de enero de 2024 fue lunes.
  return Array.from({ length: 7 }, (_, i) => {
    const label = formatter.format(new Date(2024, 0, 1 + i));
    return label.charAt(0).toUpperCase() + label.slice(1);
  });
}

/** Etiqueta "Mes Año" capitalizada para el encabezado del calendario. */
export function formatMonthTitle(year: number, month: number, locale: string): string {
  const label = new Date(year, month, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function isToday(date: string): boolean {
  return date === todayLocalDateString();
}

export interface DayEventStyle {
  /** Clases de fondo/borde/texto para la celda del día. */
  cell: string;
  /** Clases para el badge con el contador de eventos. */
  badge: string;
}

/**
 * Intensidad de verde según la cantidad de eventos del día:
 * 1 → verde claro, 2 → verde medio, 3 o más → verde intenso.
 */
export function getDayEventStyle(count: number): DayEventStyle {
  if (count >= 3) {
    return {
      cell: 'bg-green-600 border-green-700 text-white hover:bg-green-700',
      badge: 'bg-white/25 text-white',
    };
  }
  if (count === 2) {
    return {
      cell: 'bg-green-400 border-green-500 text-green-950 hover:bg-green-500',
      badge: 'bg-white/40 text-green-950',
    };
  }
  if (count === 1) {
    return {
      cell: 'bg-green-100 border-green-200 text-green-900 hover:bg-green-200',
      badge: 'bg-green-600/15 text-green-700',
    };
  }
  return { cell: '', badge: '' };
}

/** Hora HH:MM a partir de un valor time de Postgres (HH:MM o HH:MM:SS). */
export function formatEventTime(time: string | null): string {
  if (!time) return '';
  return time.slice(0, 5);
}
