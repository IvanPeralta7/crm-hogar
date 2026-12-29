import type { Expense, ExpenseCategoryLimit, ExpenseCategoryRecord } from '../types';
import {
  EXPENSE_FIXED_GROUPS,
  EXPENSE_FIXED_TOP_LEVEL,
  EXPENSE_GROUP_CHILDREN,
  EXPENSE_VARIABLE_CATEGORIES,
  resolveExpenseCategoryMeta,
  type ExpenseKind,
} from './expenseCategoryTree';
import { resolveCategoryLimit, type ResolvedLimit } from './expenseLimits';

export interface CategorySpendRow {
  key: string;
  kind: ExpenseKind;
  parentKey: string | null;
  spent: number;
  previousSpent: number;
  limit: ResolvedLimit;
}

export interface GroupSpendRow {
  key: string;
  spent: number;
  previousSpent: number;
  limitTotal: number | null;
  children: CategorySpendRow[];
}

export interface ExpenseReportData {
  total: number;
  previousTotal: number;
  fixedSpent: number;
  previousFixedSpent: number;
  variableSpent: number;
  previousVariableSpent: number;
  fixedLimitTotal: number | null;
  fixedRows: Array<CategorySpendRow | GroupSpendRow>;
  variableRows: CategorySpendRow[];
  comparisonRows: CategorySpendRow[];
}

export function isGroupSpendRow(
  row: CategorySpendRow | GroupSpendRow,
): row is GroupSpendRow {
  return 'children' in row;
}

function sumByCategory(expenses: Expense[]): Record<string, number> {
  return expenses.reduce<Record<string, number>>((acc, expense) => {
    acc[expense.category] = (acc[expense.category] ?? 0) + Number(expense.amount);
    return acc;
  }, {});
}

function collectKnownKeys(custom: ExpenseCategoryRecord[]): string[] {
  const keys = new Set<string>();
  for (const item of EXPENSE_FIXED_TOP_LEVEL) {
    if (item.type === 'leaf') keys.add(item.key);
    else EXPENSE_GROUP_CHILDREN[item.key].forEach((child) => keys.add(child));
  }
  EXPENSE_VARIABLE_CATEGORIES.forEach((key) => keys.add(key));
  custom.forEach((cat) => keys.add(cat.name));
  EXPENSE_FIXED_GROUPS.forEach((group) => keys.add(group));
  return [...keys];
}

function makeLeafRow(
  key: string,
  custom: ExpenseCategoryRecord[],
  current: Record<string, number>,
  previous: Record<string, number>,
  limits: ExpenseCategoryLimit[],
  monthKey: string,
): CategorySpendRow {
  const meta = resolveExpenseCategoryMeta(key, custom);
  return {
    key,
    kind: meta.kind,
    parentKey: meta.parentKey,
    spent: current[key] ?? 0,
    previousSpent: previous[key] ?? 0,
    limit: resolveCategoryLimit(limits, key, monthKey),
  };
}

export function buildExpenseReport(params: {
  currentExpenses: Expense[];
  previousExpenses: Expense[];
  custom: ExpenseCategoryRecord[];
  limits: ExpenseCategoryLimit[];
  monthKey: string;
}): ExpenseReportData {
  const { currentExpenses, previousExpenses, custom, limits, monthKey } = params;
  const current = sumByCategory(currentExpenses);
  const previous = sumByCategory(previousExpenses);

  const extraKeys = new Set<string>([
    ...Object.keys(current),
    ...Object.keys(previous),
  ]);
  collectKnownKeys(custom).forEach((key) => extraKeys.delete(key));

  const customFixedTop = custom.filter(
    (cat) => cat.kind === 'fixed' && cat.parent_key === 'fixed',
  );
  const customVariable = custom.filter((cat) => cat.kind !== 'fixed');

  const fixedRows: Array<CategorySpendRow | GroupSpendRow> = [];

  for (const item of EXPENSE_FIXED_TOP_LEVEL) {
    if (item.type === 'leaf') {
      fixedRows.push(makeLeafRow(item.key, custom, current, previous, limits, monthKey));
      continue;
    }

    const childKeys = [
      ...EXPENSE_GROUP_CHILDREN[item.key],
      ...custom
        .filter((cat) => cat.kind === 'fixed' && cat.parent_key === item.key)
        .map((cat) => cat.name),
    ];

    // Gastos viejos cargados directo al grupo (p. ej. "servicios").
    if ((current[item.key] ?? 0) > 0 || (previous[item.key] ?? 0) > 0) {
      childKeys.push(item.key);
    }

    const children = childKeys.map((key) =>
      makeLeafRow(key, custom, current, previous, limits, monthKey),
    );
    const spent = children.reduce((sum, row) => sum + row.spent, 0);
    const previousSpent = children.reduce((sum, row) => sum + row.previousSpent, 0);
    const definedLimits = children
      .map((row) => row.limit.amount)
      .filter((amount): amount is number => amount != null);
    const limitTotal =
      definedLimits.length > 0
        ? definedLimits.reduce((sum, amount) => sum + amount, 0)
        : null;

    fixedRows.push({
      key: item.key,
      spent,
      previousSpent,
      limitTotal,
      children,
    });
  }

  for (const cat of customFixedTop) {
    fixedRows.push(makeLeafRow(cat.name, custom, current, previous, limits, monthKey));
  }

  const variableRows: CategorySpendRow[] = [
    ...EXPENSE_VARIABLE_CATEGORIES.map((key) =>
      makeLeafRow(key, custom, current, previous, limits, monthKey),
    ),
    ...customVariable.map((cat) =>
      makeLeafRow(cat.name, custom, current, previous, limits, monthKey),
    ),
  ];

  const unclassified = [...extraKeys]
    .filter((key) => !EXPENSE_FIXED_GROUPS.includes(key as (typeof EXPENSE_FIXED_GROUPS)[number]))
    .map((key) => makeLeafRow(key, custom, current, previous, limits, monthKey));

  for (const row of unclassified) {
    if (row.kind === 'fixed') {
      const parentGroup = fixedRows.find(
        (item): item is GroupSpendRow => isGroupSpendRow(item) && item.key === row.parentKey,
      );
      if (parentGroup) {
        parentGroup.children.push(row);
        parentGroup.spent += row.spent;
        parentGroup.previousSpent += row.previousSpent;
      } else {
        fixedRows.push(row);
      }
    } else {
      variableRows.push(row);
    }
  }

  const comparisonRows: CategorySpendRow[] = [];
  for (const row of fixedRows) {
    if (isGroupSpendRow(row)) comparisonRows.push(...row.children);
    else comparisonRows.push(row);
  }
  comparisonRows.push(...variableRows);

  const total = currentExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const previousTotal = previousExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0,
  );
  const fixedSpent = comparisonRows
    .filter((row) => row.kind === 'fixed')
    .reduce((sum, row) => sum + row.spent, 0);
  const previousFixedSpent = comparisonRows
    .filter((row) => row.kind === 'fixed')
    .reduce((sum, row) => sum + row.previousSpent, 0);
  const variableSpent = total - fixedSpent;
  const previousVariableSpent = previousTotal - previousFixedSpent;

  const leafLimits = comparisonRows
    .filter((row) => row.kind === 'fixed')
    .map((row) => row.limit.amount)
    .filter((amount): amount is number => amount != null);
  const fixedLimitTotal =
    leafLimits.length > 0 ? leafLimits.reduce((sum, amount) => sum + amount, 0) : null;

  return {
    total,
    previousTotal,
    fixedSpent,
    previousFixedSpent,
    variableSpent,
    previousVariableSpent,
    fixedLimitTotal,
    fixedRows,
    variableRows,
    comparisonRows,
  };
}

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
