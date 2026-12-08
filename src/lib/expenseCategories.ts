import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getSupabase } from './supabaseClient';
import { isDemoMode } from './demoMode';
import { mockExpenseCategories } from '../data/mockData';
import { EXPENSE_CATEGORIES, type ExpenseCategoryRecord } from '../types';

export interface CategoryOption {
  value: string;
  label: string;
}

// Almacén en memoria para el modo demo (persiste mientras dura la sesión).
let demoExpenseCategories: ExpenseCategoryRecord[] = [...mockExpenseCategories];

export const isBuiltInExpenseCategory = (value: string) =>
  (EXPENSE_CATEGORIES as readonly string[]).includes(value);

/** Devuelve la etiqueta a mostrar: traducida para las base, el texto tal cual para las personalizadas. */
export function expenseCategoryLabel(
  t: (key: string) => string,
  value: string,
): string {
  return isBuiltInExpenseCategory(value) ? t(`expenses.categories.${value}`) : value;
}

export function useExpenseCategories() {
  const { t } = useTranslation();
  const [custom, setCustom] = useState<ExpenseCategoryRecord[]>([]);

  const reload = useCallback(async () => {
    if (isDemoMode) {
      setCustom([...demoExpenseCategories]);
      return;
    }

    const { data, error } = await getSupabase()
      .from('expense_categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error loading expense categories:', error);
      return;
    }
    setCustom(data ?? []);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const options = useMemo<CategoryOption[]>(() => {
    const opts: CategoryOption[] = EXPENSE_CATEGORIES.map((value) => ({
      value,
      label: t(`expenses.categories.${value}`),
    }));
    const seen = new Set(EXPENSE_CATEGORIES.map((v) => v.toLowerCase()));
    custom.forEach((cat) => {
      const name = cat.name.trim();
      const lower = name.toLowerCase();
      if (name && !seen.has(lower)) {
        opts.push({ value: name, label: name });
        seen.add(lower);
      }
    });
    return opts;
  }, [custom, t]);

  const labelFor = useCallback(
    (value: string) => expenseCategoryLabel(t, value),
    [t],
  );

  const persistIfNew = useCallback(
    async (category: string, userId: string) => {
      const trimmed = category.trim();
      if (!trimmed || isBuiltInExpenseCategory(trimmed)) return;

      const lower = trimmed.toLowerCase();
      if (custom.some((c) => c.name.trim().toLowerCase() === lower)) return;

      if (isDemoMode) {
        const record: ExpenseCategoryRecord = {
          id: crypto.randomUUID(),
          name: trimmed,
          created_by: userId,
          created_at: new Date().toISOString(),
        };
        demoExpenseCategories = [...demoExpenseCategories, record];
        setCustom((prev) => [...prev, record]);
        return;
      }

      const { data, error } = await getSupabase()
        .from('expense_categories')
        .insert({ name: trimmed, created_by: userId })
        .select()
        .single();

      if (error) {
        // Probablemente ya exista (índice único); recargamos para sincronizar.
        console.error('Error creating expense category:', error);
        await reload();
        return;
      }
      setCustom((prev) => [...prev, data]);
    },
    [custom, reload],
  );

  return { options, labelFor, persistIfNew, reload };
}
