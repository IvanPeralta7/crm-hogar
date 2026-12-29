import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getSupabase } from '../../lib/supabaseClient';
import { isDemoMode } from '../../lib/demoMode';
import { listDemoExpenses } from '../../lib/demoExpenses';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getMonthRange,
  getPreviousMonthKey,
  listMonthKeysFromDates,
  shiftMonthKey,
} from '../../lib/dates';
import { normalizeExpenseCategory, type Expense } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import {
  expenseCategoryLabel,
  useExpenseCategories,
} from '../../lib/expenseCategories';
import { useExpenseLimits } from '../../lib/expenseLimits';
import {
  buildExpenseReport,
  formatMoney,
  isGroupSpendRow,
  type CategorySpendRow,
  type GroupSpendRow,
} from '../../lib/expenseReport';

export function ExpenseReport() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-AR';
  const { user } = useAuth();
  const { custom, labelFor } = useExpenseCategories();
  const shortLabelFor = (value: string) => expenseCategoryLabel(t, value);
  const { limits, saveLimit } = useExpenseLimits();
  const currentMonthKey = getCurrentMonthKey();

  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [availableMonths, setAvailableMonths] = useState<string[]>([currentMonthKey]);
  const [currentExpenses, setCurrentExpenses] = useState<Expense[]>([]);
  const [previousExpenses, setPreviousExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const previousMonthKey = getPreviousMonthKey(monthKey);

  const fetchExpensesForMonth = useCallback(async (key: string) => {
    const { start, end } = getMonthRange(key);
    const mapExpense = (expense: Expense): Expense => ({
      ...expense,
      category: normalizeExpenseCategory(expense.category),
    });

    if (isDemoMode) {
      return listDemoExpenses()
        .filter((expense) => expense.date >= start && expense.date <= end)
        .map(mapExpense);
    }

    const { data, error } = await getSupabase()
      .from('expenses')
      .select('*')
      .gte('date', start)
      .lte('date', end);

    if (error) throw error;
    return (data ?? []).map(mapExpense);
  }, []);

  const loadMonths = useCallback(async () => {
    const dates = isDemoMode
      ? listDemoExpenses().map((expense) => expense.date)
      : (
          await getSupabase().from('expenses').select('date')
        ).data?.map((row) => row.date) ?? [];

    const keys = new Set(listMonthKeysFromDates(dates));
    keys.add(currentMonthKey);
    keys.add(getPreviousMonthKey(currentMonthKey));
    keys.add(shiftMonthKey(currentMonthKey, -2));
    setAvailableMonths([...keys].sort((a, b) => b.localeCompare(a)));
  }, [currentMonthKey]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const [current, previous] = await Promise.all([
        fetchExpensesForMonth(monthKey),
        fetchExpensesForMonth(previousMonthKey),
      ]);
      setCurrentExpenses(current);
      setPreviousExpenses(previous);
    } catch (error) {
      console.error('Error loading expense report:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchExpensesForMonth, monthKey, previousMonthKey]);

  useEffect(() => {
    void loadMonths();
  }, [loadMonths]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const report = useMemo(
    () =>
      buildExpenseReport({
        currentExpenses,
        previousExpenses,
        custom,
        limits,
        monthKey,
      }),
    [currentExpenses, previousExpenses, custom, limits, monthKey],
  );

  const handleSaveLimit = async (categoryKey: string, raw: string) => {
    if (!user) return;
    const amount = parseFloat(raw);
    if (!Number.isFinite(amount) || amount < 0) return;
    setSavingKey(categoryKey);
    try {
      await saveLimit(categoryKey, monthKey, amount, user.id);
    } catch (error) {
      console.error('Error saving limit:', error);
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-gray-600">{t('expenses.loading')}</div>
      </div>
    );
  }

  const remainingFixed =
    report.fixedLimitTotal != null ? report.fixedLimitTotal - report.fixedSpent : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{t('expenses.reportTitle')}</h2>
          <p className="text-sm text-gray-500">{t('expenses.reportSubtitle')}</p>
        </div>
        <label className="text-sm text-gray-600">
          <span className="block mb-1">{t('expenses.reportMonth')}</span>
          <select
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="field-input min-w-[220px] capitalize"
          >
            {availableMonths.map((key) => (
              <option key={key} value={key}>
                {formatMonthLabel(key, locale)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard
          label={t('expenses.totalGeneral')}
          value={formatMoney(report.total)}
          hint={t('expenses.vsPrevious', {
            amount: formatSigned(report.total - report.previousTotal),
          })}
        />
        <SummaryCard
          label={t('expenses.kind.fixed')}
          value={
            report.fixedLimitTotal != null
              ? `${formatMoney(report.fixedSpent)} / ${formatMoney(report.fixedLimitTotal)}`
              : formatMoney(report.fixedSpent)
          }
          hint={
            remainingFixed == null
              ? t('expenses.noLimitYet')
              : remainingFixed >= 0
                ? t('expenses.remainingAmount', { amount: formatMoney(remainingFixed) })
                : t('expenses.overAmount', { amount: formatMoney(Math.abs(remainingFixed)) })
          }
          tone={remainingFixed != null && remainingFixed < 0 ? 'danger' : 'ok'}
        />
        <SummaryCard
          label={t('expenses.kind.variable')}
          value={formatMoney(report.variableSpent)}
          hint={t('expenses.variableNoLimit')}
        />
      </div>

      <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{t('expenses.fixedSectionTitle')}</h3>
          <p className="text-sm text-gray-500 mt-1">{t('expenses.fixedSectionHint')}</p>
        </div>
        {report.fixedRows.map((row) =>
          isGroupSpendRow(row) ? (
            <GroupBlock
              key={row.key}
              row={row}
              shortLabelFor={shortLabelFor}
              savingKey={savingKey}
              onSaveLimit={handleSaveLimit}
            />
          ) : (
            <LimitRow
              key={row.key}
              row={row}
              label={labelFor(row.key)}
              saving={savingKey === row.key}
              onSaveLimit={handleSaveLimit}
            />
          ),
        )}
      </section>

      <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{t('expenses.variableSectionTitle')}</h3>
          <p className="text-sm text-gray-500 mt-1">{t('expenses.variableSectionHint')}</p>
        </div>
        {report.variableRows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-700">{labelFor(row.key)}</span>
            <span className="font-semibold text-gray-900">{formatMoney(row.spent)}</span>
          </div>
        ))}
      </section>

      <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-900">{t('expenses.comparisonTitle')}</h3>
          <p className="text-sm text-gray-500 mt-1">
            {t('expenses.comparisonHint', {
              current: formatMonthLabel(monthKey, locale),
              previous: formatMonthLabel(previousMonthKey, locale),
            })}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="table-th">{t('expenses.categoryLabel')}</th>
                <th className="table-th">{t('expenses.thisMonth')}</th>
                <th className="table-th">{t('expenses.lastMonth')}</th>
                <th className="table-th">{t('expenses.difference')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {report.comparisonRows.map((row) => {
                const diff = row.spent - row.previousSpent;
                return (
                  <tr key={row.key} className="hover:bg-gray-50">
                    <td className="table-td">{labelFor(row.key)}</td>
                    <td className="table-td">{formatMoney(row.spent)}</td>
                    <td className="table-td">{formatMoney(row.previousSpent)}</td>
                    <td className={`table-td font-medium ${diffClass(diff)}`}>
                      {formatDiff(diff, t)}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-gray-50 font-semibold">
                <td className="table-td">{t('expenses.totalGeneral')}</td>
                <td className="table-td">{formatMoney(report.total)}</td>
                <td className="table-td">{formatMoney(report.previousTotal)}</td>
                <td className={`table-td ${diffClass(report.total - report.previousTotal)}`}>
                  {formatDiff(report.total - report.previousTotal, t)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone = 'ok',
}: {
  label: string;
  value: string;
  hint: string;
  tone?: 'ok' | 'danger';
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="text-sm text-gray-500 mb-1">{label}</div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className={`text-sm mt-1 ${tone === 'danger' ? 'text-red-600' : 'text-gray-500'}`}>
        {hint}
      </div>
    </div>
  );
}

function GroupBlock({
  row,
  shortLabelFor,
  savingKey,
  onSaveLimit,
}: {
  row: GroupSpendRow;
  shortLabelFor: (value: string) => string;
  savingKey: string | null;
  onSaveLimit: (categoryKey: string, raw: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const remaining = row.limitTotal != null ? row.limitTotal - row.spent : null;

  return (
    <div className="rounded-xl border border-gray-100 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="font-semibold text-gray-900">{t(`expenses.categories.${row.key}`)}</div>
          <div className="text-sm text-gray-500">
            {row.limitTotal != null
              ? `${formatMoney(row.spent)} / ${formatMoney(row.limitTotal)}`
              : formatMoney(row.spent)}
          </div>
        </div>
        <StatusPill remaining={remaining} />
      </div>
      {row.limitTotal != null && <ProgressBar spent={row.spent} limit={row.limitTotal} />}
      <div className="space-y-3 pt-1">
        {row.children.map((child) => (
            <LimitRow
              key={child.key}
              row={child}
              label={shortLabelFor(child.key)}
              saving={savingKey === child.key}
              onSaveLimit={onSaveLimit}
              nested
            />
        ))}
      </div>
    </div>
  );
}

function LimitRow({
  row,
  label,
  saving,
  onSaveLimit,
  nested = false,
}: {
  row: CategorySpendRow;
  label: string;
  saving: boolean;
  onSaveLimit: (categoryKey: string, raw: string) => Promise<void>;
  nested?: boolean;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(
    row.limit.amount != null ? String(row.limit.amount) : '',
  );

  useEffect(() => {
    setDraft(row.limit.amount != null ? String(row.limit.amount) : '');
  }, [row.limit.amount, row.key]);

  const remaining = row.limit.amount != null ? row.limit.amount - row.spent : null;

  return (
    <div className={nested ? 'pl-1' : ''}>
      <div className="flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-800">{label}</span>
            <span className="text-sm text-gray-600">
              {row.limit.amount != null
                ? `${formatMoney(row.spent)} / ${formatMoney(row.limit.amount)}`
                : formatMoney(row.spent)}
            </span>
          </div>
          {row.limit.amount != null && (
            <div className="mt-2">
              <ProgressBar spent={row.spent} limit={row.limit.amount} />
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusPill remaining={remaining} />
            {row.limit.inherited && (
              <span className="text-xs text-amber-700">{t('expenses.inheritedLimit')}</span>
            )}
          </div>
        </div>
        <div className="lg:w-44">
          <label className="text-xs text-gray-500">
            {t('expenses.limitLabel')}
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft}
              disabled={saving}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => {
                if (draft === '' || Number(draft) === row.limit.amount) return;
                void onSaveLimit(row.key, draft);
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.currentTarget.blur();
              }}
              className="edit-input mt-1 w-full"
              placeholder={t('expenses.limitPlaceholder')}
            />
          </label>
          {draft !== '' && Number(draft) !== row.limit.amount && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveLimit(row.key, draft)}
              className="mt-1 text-xs font-medium text-sanctuary-teal hover:underline"
            >
              {t('expenses.saveLimit')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressBar({ spent, limit }: { spent: number; limit: number }) {
  const ratio = limit > 0 ? spent / limit : spent > 0 ? 1 : 0;
  const width = Math.min(100, Math.round(ratio * 100));
  const color =
    ratio > 1 ? 'bg-red-500' : ratio >= 0.8 ? 'bg-amber-500' : 'bg-sanctuary-teal';

  return (
    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
      <div className={`h-full ${color}`} style={{ width: `${width}%` }} />
    </div>
  );
}

function StatusPill({ remaining }: { remaining: number | null }) {
  const { t } = useTranslation();
  if (remaining == null) {
    return <span className="text-xs text-gray-500">{t('expenses.noLimitYet')}</span>;
  }
  if (remaining < 0) {
    return (
      <span className="text-xs font-medium text-red-700 bg-red-50 px-2 py-0.5 rounded-full">
        {t('expenses.overAmount', { amount: formatMoney(Math.abs(remaining)) })}
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-sanctuary-teal bg-sanctuary-teal/10 px-2 py-0.5 rounded-full">
      {t('expenses.remainingAmount', { amount: formatMoney(remaining) })}
    </span>
  );
}

function formatSigned(amount: number): string {
  const sign = amount > 0 ? '+' : amount < 0 ? '−' : '';
  return `${sign}${formatMoney(Math.abs(amount))}`;
}

function formatDiff(diff: number, t: (key: string, opts?: Record<string, string>) => string) {
  if (diff === 0) return t('expenses.diffSame');
  if (diff > 0) return t('expenses.diffMore', { amount: formatMoney(diff) });
  return t('expenses.diffLess', { amount: formatMoney(Math.abs(diff)) });
}

function diffClass(diff: number) {
  if (diff > 0) return 'text-red-600';
  if (diff < 0) return 'text-sanctuary-teal';
  return 'text-gray-600';
}
