export type ExpenseCategory =
  | 'supermercado'
  | 'carniceria'
  | 'verduleria'
  | 'delivery'
  | 'extraordinarios'
  | 'servicios'
  | 'hogar_fijos'
  | 'almacen_diario';

export interface Expense {
  id: string;
  title: string;
  description: string;
  date: string;
  amount: number;
  category: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface NewExpense {
  title: string;
  description: string;
  date: string;
  amount: number;
  category: string;
}

export interface ExpenseCategoryRecord {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'supermercado',
  'carniceria',
  'verduleria',
  'delivery',
  'extraordinarios',
  'servicios',
  'hogar_fijos',
  'almacen_diario',
];

const LEGACY_EXPENSE_CATEGORY: Record<string, ExpenseCategory> = {
  gastos_personales: 'extraordinarios',
  farmacia: 'almacen_diario',
  mantenimiento: 'hogar_fijos',
};

/**
 * Normaliza la categoría de un gasto. Mantiene las categorías personalizadas
 * (texto libre) y sólo reasigna los valores legacy conocidos.
 */
export function normalizeExpenseCategory(value: string): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return 'extraordinarios';
  if ((EXPENSE_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return LEGACY_EXPENSE_CATEGORY[trimmed] ?? trimmed;
}

export type TaskStatus = 'pendiente' | 'completada';
export type TaskCriticality = 'urgente' | 'prioritaria' | 'pateable';

export const TASK_CATEGORIES = [
  'hogar',
  'compras',
  'tramites',
  'aviva',
  'bebi',
  'personales_ivan',
  'personales_juli',
  'trabajo_ivan',
] as const;

export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskCriticality;
  category: TaskCategory;
  start_date: string | null;
  end_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type FeliTask = Omit<Task, 'category'>;

export type FeliTaskFormData = Omit<TaskFormData, 'category'>;

export interface TaskFormData {
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  category: TaskCategory;
  priority: TaskCriticality;
  status: TaskStatus;
}

export type ShoppingListStatus = 'activa' | 'completada';
export type ShoppingStore = 'supermercado' | 'farmacia' | 'otros';

/** Categorías de productos en la lista de compras (orden alfabético por etiqueta en español). */
export const SHOPPING_ITEM_CATEGORIES = [
  'almacen',
  'bebidas',
  'congelados',
  'extraordinario',
  'lacteos',
  'limpieza',
] as const;

export type ShoppingItemCategory = (typeof SHOPPING_ITEM_CATEGORIES)[number];

const LEGACY_SHOPPING_CATEGORY: Record<string, ShoppingItemCategory> = {
  supermercado: 'almacen',
  carniceria: 'almacen',
  verduleria: 'almacen',
  delivery: 'extraordinario',
  gastos_personales: 'extraordinario',
  extraordinarios: 'extraordinario',
  farmacia: 'extraordinario',
  servicios: 'extraordinario',
  mantenimiento: 'limpieza',
};

/**
 * Normaliza el valor de categoría de un item. Mantiene las categorías
 * personalizadas tal cual (texto libre) y sólo reasigna los valores legacy
 * conocidos hacia las categorías base.
 */
export function normalizeShoppingItemCategory(value: string): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return 'almacen';
  if ((SHOPPING_ITEM_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return LEGACY_SHOPPING_CATEGORY[trimmed] ?? trimmed;
}

export interface ShoppingList {
  id: string;
  name: string;
  status: ShoppingListStatus;
  list_date: string;
  total_spent: number | null;
  created_by: string;
  created_at: string;
}

export interface ShoppingItem {
  id: string;
  list_id: string;
  name: string;
  quantity: number;
  unit: string;
  store: ShoppingStore;
  category: string;
  is_purchased: boolean;
  estimated_price: number | null;
  added_by: string;
  created_at: string;
}

export interface ShoppingCategory {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  category: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryItemFormData {
  name: string;
  description: string;
  quantity: number;
  category: string;
}

export interface MostPurchasedItem {
  name: string;
  totalQuantity: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface EventFormData {
  title: string;
  description: string;
  event_date: string;
  event_time: string;
}
