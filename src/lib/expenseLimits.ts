import { useCallback, useEffect, useMemo, useState } from 'react';
import { getSupabase } from './supabaseClient';
import { isDemoMode } from './demoMode';
import { mockExpenseLimits } from '../data/mockData';
import type { ExpenseCategoryLimit } from '../types';
import { getPreviousMonthKey } from './dates';

let demoExpenseLimits: ExpenseCategoryLimit[] = mockExpenseLimits.map((row) => ({ ...row }));

export interface ResolvedLimit {
  amount: number | null;
  inherited: boolean;
  sourceMonth: string | null;
}

function findLimit(
  limits: ExpenseCategoryLimit[],
  categoryKey: string,
  monthKey: string,
): ExpenseCategoryLimit | undefined {
  return limits.find(
    (row) => row.category_key === categoryKey && row.month_key === monthKey,
  );
}

export function resolveCategoryLimit(
  limits: ExpenseCategoryLimit[],
  categoryKey: string,
  monthKey: string,
): ResolvedLimit {
  const exact = findLimit(limits, categoryKey, monthKey);
  if (exact) {
    return { amount: Number(exact.amount), inherited: false, sourceMonth: monthKey };
  }

  let cursor = getPreviousMonthKey(monthKey);
  for (let i = 0; i < 24; i += 1) {
    const previous = findLimit(limits, categoryKey, cursor);
    if (previous) {
      return {
        amount: Number(previous.amount),
        inherited: true,
        sourceMonth: cursor,
      };
    }
    cursor = getPreviousMonthKey(cursor);
  }

  return { amount: null, inherited: false, sourceMonth: null };
}

export function useExpenseLimits() {
  const [limits, setLimits] = useState<ExpenseCategoryLimit[]>([]);

  const reload = useCallback(async () => {
    if (isDemoMode) {
      setLimits(demoExpenseLimits.map((row) => ({ ...row })));
      return;
    }

    const { data, error } = await getSupabase()
      .from('expense_category_limits')
      .select('*');

    if (error) {
      console.error('Error loading expense limits:', error);
      return;
    }
    setLimits(data ?? []);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const saveLimit = useCallback(
    async (categoryKey: string, monthKey: string, amount: number, userId: string) => {
      const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
      const now = new Date().toISOString();

      if (isDemoMode) {
        const existing = demoExpenseLimits.find(
          (row) => row.category_key === categoryKey && row.month_key === monthKey,
        );
        if (existing) {
          demoExpenseLimits = demoExpenseLimits.map((row) =>
            row.id === existing.id
              ? { ...row, amount: safeAmount, updated_by: userId, updated_at: now }
              : row,
          );
        } else {
          demoExpenseLimits = [
            ...demoExpenseLimits,
            {
              id: crypto.randomUUID(),
              category_key: categoryKey,
              month_key: monthKey,
              amount: safeAmount,
              updated_by: userId,
              created_at: now,
              updated_at: now,
            },
          ];
        }
        setLimits(demoExpenseLimits.map((row) => ({ ...row })));
        return;
      }

      const { data, error } = await getSupabase()
        .from('expense_category_limits')
        .upsert(
          {
            category_key: categoryKey,
            month_key: monthKey,
            amount: safeAmount,
            updated_by: userId,
            updated_at: now,
          },
          { onConflict: 'category_key,month_key' },
        )
        .select()
        .single();

      if (error) {
        console.error('Error saving expense limit:', error);
        throw error;
      }

      setLimits((prev) => {
        const without = prev.filter(
          (row) => !(row.category_key === categoryKey && row.month_key === monthKey),
        );
        return data ? [...without, data] : without;
      });
    },
    [],
  );

  const resolve = useCallback(
    (categoryKey: string, monthKey: string) =>
      resolveCategoryLimit(limits, categoryKey, monthKey),
    [limits],
  );

  return useMemo(
    () => ({ limits, reload, saveLimit, resolve }),
    [limits, reload, saveLimit, resolve],
  );
}
