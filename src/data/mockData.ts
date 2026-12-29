import type {
  CalendarEvent,
  Expense,
  ExpenseCategoryLimit,
  ExpenseCategoryRecord,
  FeliTask,
  InventoryItem,
  ShoppingCategory,
  ShoppingItem,
  ShoppingList,
  Task,
} from '../types';
import { getCurrentMonthKey, getPreviousMonthKey, todayLocalDateString } from '../lib/dates';
import { getSeasonMonths, type SeasonMonth } from '../lib/eventCalendar';

const demoUserId = '00000000-0000-0000-0000-000000000001';
const today = todayLocalDateString();

export const mockProfile = {
  id: demoUserId,
  full_name: 'Ivan',
  avatar_url: null,
  created_at: new Date().toISOString(),
};

export const mockTasks: Task[] = [
  {
    id: '1',
    title: 'Limpiar filtros de aire',
    description: 'Revisar y cambiar filtros del living.',
    status: 'pendiente',
    priority: 'urgente',
    category: 'hogar',
    start_date: today,
    end_date: today,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Pagar servicios',
    description: 'Transferir luz, gas e internet.',
    status: 'pendiente',
    priority: 'prioritaria',
    category: 'tramites',
    start_date: today,
    end_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '3',
    title: 'Comprar insumos de limpieza',
    description: 'Detergente, esponjas y papel de cocina.',
    status: 'pendiente',
    priority: 'prioritaria',
    category: 'compras',
    start_date: today,
    end_date: today,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '4',
    title: 'Revisión proyecto Aviva',
    description: 'Actualizar avances del sprint.',
    status: 'pendiente',
    priority: 'pateable',
    category: 'aviva',
    start_date: today,
    end_date: today,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '5',
    title: 'Sacar reciclaje',
    description: 'Separar cartón y plástico.',
    status: 'completada',
    priority: 'pateable',
    category: 'hogar',
    start_date: today,
    end_date: today,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockArchivedShoppingList: ShoppingList = {
  id: 'list-archived',
  name: 'Compra anterior',
  status: 'completada',
  list_date: '2025-08-15',
  total_spent: 12500,
  created_by: demoUserId,
  created_at: new Date().toISOString(),
};

export const mockShoppingList: ShoppingList = {
  id: 'list-1',
  name: 'Reposición semanal',
  status: 'activa',
  list_date: today,
  total_spent: null,
  created_by: demoUserId,
  created_at: new Date().toISOString(),
};

export const mockShoppingLists: ShoppingList[] = [mockShoppingList, mockArchivedShoppingList];

export const mockShoppingCategories: ShoppingCategory[] = [];

export const mockShoppingItems: ShoppingItem[] = [
  {
    id: 'si-1',
    list_id: 'list-1',
    name: 'Leche de almendras orgánica',
    quantity: 2,
    unit: 'unidad',
    store: 'supermercado',
    category: 'lacteos',
    is_purchased: false,
    estimated_price: 4.5,
    added_by: demoUserId,
    created_at: new Date().toISOString(),
  },
  {
    id: 'si-2',
    list_id: 'list-1',
    name: 'Aguacates (maduros)',
    quantity: 4,
    unit: 'unidad',
    store: 'supermercado',
    category: 'almacen',
    is_purchased: true,
    estimated_price: 1.375,
    added_by: demoUserId,
    created_at: new Date().toISOString(),
  },
  {
    id: 'si-3',
    list_id: 'list-1',
    name: 'Leche de almendras orgánica',
    quantity: 3,
    unit: 'unidad',
    store: 'supermercado',
    category: 'lacteos',
    is_purchased: true,
    estimated_price: 4.5,
    added_by: demoUserId,
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: 'si-4',
    list_id: 'list-1',
    name: 'Café',
    quantity: 6,
    unit: 'unidad',
    store: 'supermercado',
    category: 'almacen',
    is_purchased: true,
    estimated_price: 8,
    added_by: demoUserId,
    created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: 'si-5',
    list_id: 'list-1',
    name: 'Vitamina D3',
    quantity: 1,
    unit: 'unidad',
    store: 'farmacia',
    category: 'extraordinario',
    is_purchased: false,
    estimated_price: 12.99,
    added_by: demoUserId,
    created_at: new Date().toISOString(),
  },
  {
    id: 'si-arch-1',
    list_id: 'list-archived',
    name: 'Arroz y fideos',
    quantity: 2,
    unit: 'unidad',
    store: 'supermercado',
    category: 'almacen',
    is_purchased: true,
    estimated_price: 3.5,
    added_by: demoUserId,
    created_at: new Date().toISOString(),
  },
];

export const mockPurchasedHistory: ShoppingItem[] = [
  ...mockShoppingItems.filter((item) => item.is_purchased),
  {
    id: 'si-h1',
    list_id: 'list-1',
    name: 'Huevos',
    quantity: 12,
    unit: 'unidad',
    store: 'supermercado',
    category: 'lacteos',
    is_purchased: true,
    estimated_price: 5,
    added_by: demoUserId,
    created_at: new Date().toISOString(),
  },
  {
    id: 'si-h2',
    list_id: 'list-1',
    name: 'Pan',
    quantity: 8,
    unit: 'unidad',
    store: 'supermercado',
    category: 'almacen',
    is_purchased: true,
    estimated_price: 2.5,
    added_by: demoUserId,
    created_at: new Date().toISOString(),
  },
];

export const mockExpenseCategories: ExpenseCategoryRecord[] = [];

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return todayLocalDateString(date);
}

function previousMonthDay(day: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  date.setDate(Math.min(day, 28));
  return todayLocalDateString(date);
}

function expense(
  id: string,
  title: string,
  date: string,
  amount: number,
  category: string,
  description = '',
): Expense {
  return {
    id,
    title,
    description,
    date,
    amount,
    category,
    user_id: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export const mockExpenses: Expense[] = [
  expense('e1', 'Compra semanal', today, 82450, 'supermercado', 'Coto'),
  expense('e2', 'Verduras de la semana', daysAgo(2), 18600, 'verduleria'),
  expense('e3', 'Carne para el mes', daysAgo(4), 61200, 'carniceria'),
  expense('e4', 'Nafta', daysAgo(1), 47800, 'combustible'),
  expense('e5', 'Bidones Aquavita', daysAgo(6), 9200, 'aquavita'),
  expense('e6', 'Factura EPEC', daysAgo(8), 51340, 'epec'),
  expense('e7', 'Aguas Cordobesas', daysAgo(8), 9800, 'aguas_cordobesas'),
  expense('e8', 'Ecogas', daysAgo(9), 14200, 'ecogas'),
  expense('e9', 'Alquiler', daysAgo(3), 350000, 'alquiler'),
  expense('e10', 'Expensas', daysAgo(3), 78500, 'expensas'),
  expense('e11', 'Cochera', daysAgo(3), 40000, 'cochera'),
  expense('e12', 'Meli +', daysAgo(5), 7999, 'meli_plus'),
  expense('e13', 'Spotify', daysAgo(5), 3499, 'spotify'),
  expense('e14', 'Netflix', daysAgo(5), 6999, 'netflix'),
  expense('e15', 'Mantenimiento cuenta', daysAgo(7), 4200, 'gastos_banco'),
  expense('e16', 'Línea Ivan', daysAgo(10), 11800, 'telefono_ivan'),
  expense('e17', 'Internet casa', daysAgo(10), 21500, 'internet_casa'),
  expense('e18', 'Teléfono Vivi', daysAgo(10), 8900, 'telefono_vivi'),
  expense('e19', 'Merienda', daysAgo(1), 6400, 'meriendas_cenas'),
  expense('e20', 'Pedido sushi', daysAgo(2), 18500, 'delivery'),
  expense('e21', 'Kiosco', daysAgo(3), 3200, 'almacen_diario'),
  expense('e22', 'Zapatillas', daysAgo(11), 45900, 'compras_extraordinarias'),
  expense('e-prev-1', 'Supermercado', previousMonthDay(6), 91000, 'supermercado'),
  expense('e-prev-2', 'Verdulería', previousMonthDay(8), 15400, 'verduleria'),
  expense('e-prev-3', 'Carnicería', previousMonthDay(10), 54800, 'carniceria'),
  expense('e-prev-4', 'Nafta', previousMonthDay(12), 39200, 'combustible'),
  expense('e-prev-5', 'EPEC', previousMonthDay(9), 47200, 'epec'),
  expense('e-prev-6', 'Alquiler', previousMonthDay(3), 350000, 'alquiler'),
  expense('e-prev-7', 'Expensas', previousMonthDay(3), 74200, 'expensas'),
  expense('e-prev-8', 'Delivery', previousMonthDay(14), 22100, 'delivery'),
  expense('e-prev-9', 'Almacén', previousMonthDay(16), 5100, 'almacen_diario'),
  expense('e-prev-10', 'Internet casa', previousMonthDay(11), 21500, 'internet_casa'),
  expense('e-prev-11', 'Netflix', previousMonthDay(5), 6999, 'netflix'),
  expense('e-prev-12', 'Meriendas', previousMonthDay(18), 9800, 'meriendas_cenas'),
];

const currentMonthKey = getCurrentMonthKey();
const previousMonthKey = getPreviousMonthKey(currentMonthKey);

function limit(category: string, month: string, amount: number): ExpenseCategoryLimit {
  return {
    id: `${category}-${month}`,
    category_key: category,
    month_key: month,
    amount,
    updated_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

const demoLimitAmounts: Record<string, number> = {
  supermercado: 120000,
  verduleria: 25000,
  carniceria: 55000,
  combustible: 50000,
  aquavita: 12000,
  epec: 48000,
  aguas_cordobesas: 12000,
  ecogas: 18000,
  municipalidad_depto: 9000,
  municipalidad_auto: 7000,
  rentas_depto: 11000,
  alquiler: 350000,
  expensas: 80000,
  cochera: 40000,
  meli_plus: 8000,
  spotify: 4000,
  netflix: 7000,
  gastos_banco: 5000,
  telefono_ivan: 12000,
  internet_casa: 22000,
  telefono_vivi: 10000,
  internet_padres: 18000,
};

export const mockExpenseLimits: ExpenseCategoryLimit[] = [
  ...Object.entries(demoLimitAmounts).flatMap(([category, amount]) => [
    limit(category, previousMonthKey, amount),
    limit(category, currentMonthKey, amount),
  ]),
];

export const mockFeliTasks: FeliTask[] = [
  {
    id: 'ft-1',
    title: 'Turno con el pediatra',
    description: 'Control mensual',
    status: 'pendiente',
    priority: 'urgente',
    start_date: today,
    end_date: today,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'ft-2',
    title: 'Ordenar ropa que ya no le queda',
    description: null,
    status: 'completada',
    priority: 'pateable',
    start_date: today,
    end_date: today,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const [seasonDecember, seasonJanuary] = getSeasonMonths();

function seasonDate({ year, month }: SeasonMonth, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const mockEvents: CalendarEvent[] = [
  {
    id: 'ev-today-1',
    title: 'Llamar al pediatra',
    description: 'Confirmar el turno de control.',
    event_date: today,
    event_time: '09:30',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'ev-today-2',
    title: 'Retirar pedido del super',
    description: null,
    event_date: today,
    event_time: '18:00',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'ev-1',
    title: 'Cena de fin de año',
    description: 'Preparar la mesa y comprar sidra.',
    event_date: seasonDate(seasonDecember, 31),
    event_time: '21:00',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'ev-2',
    title: 'Control pediátrico de Feli',
    description: 'Llevar libreta de vacunas.',
    event_date: seasonDate(seasonDecember, 18),
    event_time: '10:30',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'ev-3',
    title: 'Pagar expensas',
    description: null,
    event_date: seasonDate(seasonJanuary, 10),
    event_time: null,
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'ev-4',
    title: 'Escapada de verano',
    description: 'Reservar alojamiento en la costa.',
    event_date: seasonDate(seasonJanuary, 15),
    event_time: '08:00',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const mockInventoryItems: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Pañales',
    description: 'Talle M',
    quantity: 40,
    category: 'Higiene',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'inv-2',
    name: 'Toallitas húmedas',
    description: 'Paquete x 50',
    quantity: 3,
    category: 'Higiene',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'inv-3',
    name: 'Body manga larga',
    description: 'Talle 6-9 meses',
    quantity: 5,
    category: 'Ropa',
    created_by: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];
