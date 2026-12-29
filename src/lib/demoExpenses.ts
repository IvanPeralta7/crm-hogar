import { mockExpenses } from '../data/mockData';
import type { Expense, NewExpense } from '../types';
import { normalizeExpenseCategory } from './expenseCategoryTree';

let demoExpenses: Expense[] = mockExpenses.map((expense) => ({
  ...expense,
  category: normalizeExpenseCategory(expense.category),
}));

export function listDemoExpenses(): Expense[] {
  return demoExpenses.map((expense) => ({ ...expense }));
}

export function insertDemoExpense(input: NewExpense & { user_id: string }): Expense {
  const now = new Date().toISOString();
  const expense: Expense = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description,
    date: input.date,
    amount: input.amount,
    category: normalizeExpenseCategory(input.category),
    user_id: input.user_id,
    created_at: now,
    updated_at: now,
  };
  demoExpenses = [expense, ...demoExpenses];
  return expense;
}

export function updateDemoExpense(id: string, patch: Partial<NewExpense>): void {
  demoExpenses = demoExpenses.map((expense) =>
    expense.id === id
      ? {
          ...expense,
          ...patch,
          category: patch.category
            ? normalizeExpenseCategory(patch.category)
            : expense.category,
          updated_at: new Date().toISOString(),
        }
      : expense,
  );
}

export function deleteDemoExpense(id: string): void {
  demoExpenses = demoExpenses.filter((expense) => expense.id !== id);
}
