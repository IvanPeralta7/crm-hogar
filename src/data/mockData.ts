import type {
  CalendarEvent,
  Expense,
  ExpenseCategoryRecord,
  FeliTask,
  InventoryItem,
  ShoppingCategory,
  ShoppingItem,
  ShoppingList,
  Task,
} from '../types';
import { todayLocalDateString } from '../lib/dates';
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

export const mockExpenses: Expense[] = [
  {
    id: 'e1',
    title: 'Compra semanal',
    description: 'Supermercado',
    date: today,
    amount: 380.25,
    category: 'supermercado',
    user_id: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e2',
    title: 'Luz y gas',
    description: 'Servicios del mes',
    date: today,
    amount: 253.5,
    category: 'servicios',
    user_id: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e3',
    title: 'Mantenimiento jardín',
    description: '',
    date: today,
    amount: 211.25,
    category: 'hogar_fijos',
    user_id: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'e-prev',
    title: 'Carnicería',
    description: '',
    date: (() => {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      d.setDate(10);
      return todayLocalDateString(d);
    })(),
    amount: 420,
    category: 'carniceria',
    user_id: demoUserId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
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
