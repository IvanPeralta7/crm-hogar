export type ExpenseKind = 'fixed' | 'variable';

export interface BuiltInExpenseCategory {
  key: string;
  kind: ExpenseKind;
  parentKey: string | null;
  isGroup: boolean;
}

export interface ExpenseCategoryMeta {
  key: string;
  kind: ExpenseKind;
  parentKey: string | null;
  isGroup: boolean;
  isCustom: boolean;
}

export interface ExpenseCategoryOption {
  value: string;
  label: string;
  kind: ExpenseKind;
  parentKey: string | null;
  groupLabel?: string;
}

/** Grupos de gastos fijos que contienen subcategorías. */
export const EXPENSE_FIXED_GROUPS = [
  'servicios',
  'hogar_fijos',
  'suscripciones',
  'claro',
  'ayuda_externa',
] as const;

export type ExpenseFixedGroup = (typeof EXPENSE_FIXED_GROUPS)[number];

export const EXPENSE_FIXED_TOP_LEVEL: Array<
  { type: 'leaf'; key: string } | { type: 'group'; key: ExpenseFixedGroup }
> = [
  { type: 'leaf', key: 'supermercado' },
  { type: 'leaf', key: 'verduleria' },
  { type: 'leaf', key: 'carniceria' },
  { type: 'leaf', key: 'combustible' },
  { type: 'leaf', key: 'aquavita' },
  { type: 'group', key: 'servicios' },
  { type: 'group', key: 'hogar_fijos' },
  { type: 'group', key: 'suscripciones' },
  { type: 'leaf', key: 'gastos_banco' },
  { type: 'group', key: 'claro' },
  { type: 'group', key: 'ayuda_externa' },
];

export const EXPENSE_GROUP_CHILDREN: Record<ExpenseFixedGroup, string[]> = {
  servicios: [
    'epec',
    'aguas_cordobesas',
    'ecogas',
    'municipalidad_depto',
    'municipalidad_auto',
    'rentas_depto',
  ],
  hogar_fijos: ['alquiler', 'expensas', 'cochera'],
  suscripciones: ['meli_plus', 'spotify', 'netflix'],
  claro: ['telefono_ivan', 'internet_casa'],
  ayuda_externa: ['telefono_vivi', 'internet_padres'],
};

export const EXPENSE_VARIABLE_CATEGORIES = [
  'meriendas_cenas',
  'delivery',
  'almacen_diario',
  'compras_extraordinarias',
  'otros_gastos',
] as const;

const FIXED_LEAVES = [
  'supermercado',
  'verduleria',
  'carniceria',
  'combustible',
  'aquavita',
  'gastos_banco',
  ...EXPENSE_FIXED_GROUPS.flatMap((group) => EXPENSE_GROUP_CHILDREN[group]),
];

export const EXPENSE_LEAF_CATEGORIES = [
  ...FIXED_LEAVES,
  ...EXPENSE_VARIABLE_CATEGORIES,
] as const;

export type ExpenseLeafCategory = (typeof EXPENSE_LEAF_CATEGORIES)[number];

export const EXPENSE_BUILTIN_KEYS = [
  ...EXPENSE_LEAF_CATEGORIES,
  ...EXPENSE_FIXED_GROUPS,
] as const;

const BUILTIN_META: Record<string, BuiltInExpenseCategory> = {};

for (const item of EXPENSE_FIXED_TOP_LEVEL) {
  if (item.type === 'leaf') {
    BUILTIN_META[item.key] = {
      key: item.key,
      kind: 'fixed',
      parentKey: 'fixed',
      isGroup: false,
    };
  } else {
    BUILTIN_META[item.key] = {
      key: item.key,
      kind: 'fixed',
      parentKey: 'fixed',
      isGroup: true,
    };
    for (const child of EXPENSE_GROUP_CHILDREN[item.key]) {
      BUILTIN_META[child] = {
        key: child,
        kind: 'fixed',
        parentKey: item.key,
        isGroup: false,
      };
    }
  }
}

for (const key of EXPENSE_VARIABLE_CATEGORIES) {
  BUILTIN_META[key] = {
    key,
    kind: 'variable',
    parentKey: 'variable',
    isGroup: false,
  };
}

const LEGACY_EXPENSE_CATEGORY: Record<string, string> = {
  gastos_personales: 'compras_extraordinarias',
  farmacia: 'almacen_diario',
  mantenimiento: 'hogar_fijos',
  extraordinarios: 'compras_extraordinarias',
};

export const NEW_CATEGORY_PARENTS: Array<{
  value: string;
  kind: ExpenseKind;
}> = [
  { value: 'fixed', kind: 'fixed' },
  ...EXPENSE_FIXED_GROUPS.map((value) => ({ value, kind: 'fixed' as const })),
  { value: 'variable', kind: 'variable' },
];

export function isBuiltInExpenseCategory(value: string): boolean {
  return value in BUILTIN_META;
}

export function isExpenseGroup(value: string): boolean {
  return (EXPENSE_FIXED_GROUPS as readonly string[]).includes(value);
}

export function getBuiltInExpenseCategory(value: string): BuiltInExpenseCategory | undefined {
  return BUILTIN_META[value];
}

/**
 * Normaliza la categoría de un gasto. Conserva categorías personalizadas
 * y reasigna valores legacy conocidos.
 */
export function normalizeExpenseCategory(value: string): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return 'otros_gastos';
  if (isBuiltInExpenseCategory(trimmed)) return trimmed;
  return LEGACY_EXPENSE_CATEGORY[trimmed] ?? trimmed;
}

export function resolveExpenseCategoryMeta(
  value: string,
  custom: Array<{ name: string; kind?: ExpenseKind | null; parent_key?: string | null }>,
): ExpenseCategoryMeta {
  const key = normalizeExpenseCategory(value);
  const builtIn = BUILTIN_META[key];
  if (builtIn) {
    return { ...builtIn, isCustom: false };
  }

  const customMatch = custom.find(
    (cat) => cat.name.trim().toLowerCase() === key.toLowerCase(),
  );
  const kind: ExpenseKind = customMatch?.kind === 'fixed' ? 'fixed' : 'variable';
  const parentKey =
    customMatch?.parent_key?.trim() || (kind === 'fixed' ? 'fixed' : 'variable');

  return {
    key,
    kind,
    parentKey,
    isGroup: false,
    isCustom: true,
  };
}

export function expenseCategoryPathLabel(
  t: (key: string) => string,
  value: string,
  custom: Array<{ name: string; kind?: ExpenseKind | null; parent_key?: string | null }> = [],
): string {
  const meta = resolveExpenseCategoryMeta(value, custom);
  const leaf = isBuiltInExpenseCategory(meta.key)
    ? t(`expenses.categories.${meta.key}`)
    : meta.key;

  if (meta.parentKey && isExpenseGroup(meta.parentKey)) {
    return `${t(`expenses.categories.${meta.parentKey}`)} · ${leaf}`;
  }
  return leaf;
}
