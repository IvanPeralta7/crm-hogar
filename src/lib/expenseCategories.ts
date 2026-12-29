import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getSupabase } from './supabaseClient';
import { isDemoMode } from './demoMode';
import { mockExpenseCategories } from '../data/mockData';
import type { ExpenseCategoryRecord } from '../types';
import {
  EXPENSE_FIXED_GROUPS,
  EXPENSE_FIXED_TOP_LEVEL,
  EXPENSE_GROUP_CHILDREN,
  EXPENSE_VARIABLE_CATEGORIES,
  expenseCategoryPathLabel,
  isBuiltInExpenseCategory,
  resolveExpenseCategoryMeta,
  type ExpenseCategoryOption,
  type ExpenseKind,
} from './expenseCategoryTree';

export type { ExpenseCategoryOption };

export interface NewExpenseCategoryInput {
  name: string;
  kind: ExpenseKind;
  parentKey: string;
}

// Almacén en memoria para el modo demo (persiste mientras dura la sesión).
let demoExpenseCategories: ExpenseCategoryRecord[] = [...mockExpenseCategories];

export { isBuiltInExpenseCategory };

/** Devuelve la etiqueta a mostrar: traducida para las base, el texto tal cual para las personalizadas. */
export function expenseCategoryLabel(
  t: (key: string) => string,
  value: string,
): string {
  return isBuiltInExpenseCategory(value) ? t(`expenses.categories.${value}`) : value;
}

function normalizeRecord(row: Partial<ExpenseCategoryRecord> & { name: string }): ExpenseCategoryRecord {
  return {
    id: row.id ?? crypto.randomUUID(),
    name: row.name,
    kind: row.kind === 'fixed' ? 'fixed' : 'variable',
    parent_key: row.parent_key?.trim() || (row.kind === 'fixed' ? 'fixed' : 'variable'),
    created_by: row.created_by ?? '',
    created_at: row.created_at ?? new Date().toISOString(),
  };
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
    setCustom((data ?? []).map((row) => normalizeRecord(row)));
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const options = useMemo<ExpenseCategoryOption[]>(() => {
    const opts: ExpenseCategoryOption[] = [];

    const pushLeaf = (key: string, kind: ExpenseKind, parentKey: string, groupLabel?: string) => {
      opts.push({
        value: key,
        label: isBuiltInExpenseCategory(key) ? t(`expenses.categories.${key}`) : key,
        kind,
        parentKey,
        groupLabel,
      });
    };

    for (const item of EXPENSE_FIXED_TOP_LEVEL) {
      if (item.type === 'leaf') {
        pushLeaf(item.key, 'fixed', 'fixed', t('expenses.kind.fixed'));
      } else {
        const groupLabel = `${t('expenses.kind.fixed')} · ${t(`expenses.categories.${item.key}`)}`;
        for (const child of EXPENSE_GROUP_CHILDREN[item.key]) {
          pushLeaf(child, 'fixed', item.key, groupLabel);
        }
        custom
          .filter((cat) => cat.kind === 'fixed' && cat.parent_key === item.key)
          .forEach((cat) => pushLeaf(cat.name, 'fixed', item.key, groupLabel));
      }
    }

    custom
      .filter((cat) => cat.kind === 'fixed' && cat.parent_key === 'fixed')
      .forEach((cat) => pushLeaf(cat.name, 'fixed', 'fixed', t('expenses.kind.fixed')));

    for (const key of EXPENSE_VARIABLE_CATEGORIES) {
      pushLeaf(key, 'variable', 'variable', t('expenses.kind.variable'));
    }
    custom
      .filter((cat) => cat.kind !== 'fixed')
      .forEach((cat) =>
        pushLeaf(cat.name, 'variable', cat.parent_key || 'variable', t('expenses.kind.variable')),
      );

    return opts;
  }, [custom, t]);

  const groupedOptions = useMemo(() => {
    const groups: Array<{ label: string; options: ExpenseCategoryOption[] }> = [];
    for (const option of options) {
      const label = option.groupLabel ?? t('expenses.kind.variable');
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.options.push(option);
      } else {
        groups.push({ label, options: [option] });
      }
    }
    return groups;
  }, [options, t]);

  const labelFor = useCallback(
    (value: string) => expenseCategoryPathLabel(t, value, custom),
    [custom, t],
  );

  const metaFor = useCallback(
    (value: string) => resolveExpenseCategoryMeta(value, custom),
    [custom],
  );

  const persistIfNew = useCallback(
    async (input: NewExpenseCategoryInput | string, userId: string) => {
      const payload: NewExpenseCategoryInput =
        typeof input === 'string'
          ? { name: input, kind: 'variable', parentKey: 'variable' }
          : input;
      const trimmed = payload.name.trim();
      if (!trimmed || isBuiltInExpenseCategory(trimmed)) return trimmed;

      const lower = trimmed.toLowerCase();
      const existing = custom.find((c) => c.name.trim().toLowerCase() === lower);
      if (existing) return existing.name;

      const kind = payload.kind;
      const parentKey =
        payload.parentKey.trim() || (kind === 'fixed' ? 'fixed' : 'variable');

      if (isDemoMode) {
        const record: ExpenseCategoryRecord = {
          id: crypto.randomUUID(),
          name: trimmed,
          kind,
          parent_key: parentKey,
          created_by: userId,
          created_at: new Date().toISOString(),
        };
        demoExpenseCategories = [...demoExpenseCategories, record];
        setCustom((prev) => [...prev, record]);
        return trimmed;
      }

      const { data, error } = await getSupabase()
        .from('expense_categories')
        .insert({
          name: trimmed,
          kind,
          parent_key: parentKey,
          created_by: userId,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating expense category:', error);
        await reload();
        return trimmed;
      }
      setCustom((prev) => [...prev, normalizeRecord(data)]);
      return trimmed;
    },
    [custom, reload],
  );

  return { options, groupedOptions, custom, labelFor, metaFor, persistIfNew, reload };
}

export { EXPENSE_FIXED_GROUPS };
