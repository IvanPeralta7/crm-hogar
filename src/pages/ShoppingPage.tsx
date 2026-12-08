import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Archive, Minus, Plus, Save, Tag, Trash2 } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  ShoppingItemForm,
  type CategoryOption,
  type ShoppingItemFormData,
} from '../components/shopping/ShoppingItemForm';
import { useAuth } from '../contexts/AuthContext';
import {
  mockShoppingCategories,
  mockShoppingItems,
  mockShoppingList,
  mockShoppingLists,
} from '../data/mockData';
import { formatLocalDate, todayLocalDateString } from '../lib/dates';
import { isDemoMode } from '../lib/demoMode';
import { getSupabase } from '../lib/supabaseClient';
import {
  normalizeShoppingItemCategory,
  SHOPPING_ITEM_CATEGORIES,
  type ShoppingCategory,
  type ShoppingItem,
  type ShoppingList,
  type ShoppingStore,
} from '../types';

type DemoListsState = {
  lists: ShoppingList[];
  items: ShoppingItem[];
  categories: ShoppingCategory[];
};

let demoListsState: DemoListsState = {
  lists: [...mockShoppingLists],
  items: [...mockShoppingItems],
  categories: [...mockShoppingCategories],
};

const isBuiltInCategory = (value: string) =>
  (SHOPPING_ITEM_CATEGORIES as readonly string[]).includes(value);

export function ShoppingPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-AR';
  const { user } = useAuth();
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  const [archivedLists, setArchivedLists] = useState<ShoppingList[]>([]);
  const [viewListId, setViewListId] = useState<string | 'active'>('active');
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [customCategories, setCustomCategories] = useState<ShoppingCategory[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [formDefaultCategory, setFormDefaultCategory] = useState<string>('almacen');
  const [totalSpentInput, setTotalSpentInput] = useState('');
  const [savingTotal, setSavingTotal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<ShoppingItem | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);

  const viewingList = useMemo(() => {
    if (viewListId === 'active') return activeList;
    return archivedLists.find((row) => row.id === viewListId) ?? activeList;
  }, [activeList, archivedLists, viewListId]);

  const isReadOnly = viewingList?.status === 'completada';

  useEffect(() => {
    if (viewingList) {
      setTotalSpentInput(
        viewingList.total_spent != null ? String(viewingList.total_spent) : '',
      );
    }
  }, [viewingList?.id, viewingList?.total_spent]);

  const loadItems = useCallback(async (listId: string) => {
    if (isDemoMode) {
      setItems(
        demoListsState.items
          .filter((item) => item.list_id === listId)
          .map((item) => ({
            ...item,
            category: normalizeShoppingItemCategory(item.category),
          })),
      );
      return;
    }

    const { data, error } = await getSupabase()
      .from('shopping_items')
      .select('*')
      .eq('list_id', listId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    setItems(
      (data ?? []).map((row) => ({
        ...row,
        category: normalizeShoppingItemCategory(row.category),
      })),
    );
  }, []);

  const loadLists = useCallback(async () => {
    if (isDemoMode) {
      const active = demoListsState.lists.find((row) => row.status === 'activa') ?? null;
      const archived = demoListsState.lists
        .filter((row) => row.status === 'completada')
        .sort((a, b) => b.list_date.localeCompare(a.list_date));
      setActiveList(active);
      setArchivedLists(archived);
      return active;
    }

    const supabase = getSupabase();
    const { data: activeRows, error: activeError } = await supabase
      .from('shopping_lists')
      .select('*')
      .eq('status', 'activa')
      .order('created_at', { ascending: false })
      .limit(1);

    if (activeError) throw activeError;

    const { data: archivedRows, error: archivedError } = await supabase
      .from('shopping_lists')
      .select('*')
      .eq('status', 'completada')
      .order('list_date', { ascending: false });

    if (archivedError) throw archivedError;

    const active = activeRows?.[0] ?? null;
    setActiveList(active);
    setArchivedLists(archivedRows ?? []);
    return active;
  }, []);

  const loadCategories = useCallback(async () => {
    if (isDemoMode) {
      setCustomCategories([...demoListsState.categories]);
      return;
    }

    const { data, error } = await getSupabase()
      .from('shopping_categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error loading shopping categories:', error);
      return;
    }
    setCustomCategories(data ?? []);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      await loadCategories();
      const active = await loadLists();
      const listId =
        viewListId === 'active' ? active?.id : viewListId !== 'active' ? viewListId : active?.id;

      if (listId) {
        await loadItems(listId);
      } else {
        setItems([]);
      }
    } catch (err) {
      console.error('Error loading shopping data:', err);
    } finally {
      setLoading(false);
    }
  }, [loadCategories, loadItems, loadLists, viewListId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!viewingList?.id) return;
    void loadItems(viewingList.id);
  }, [viewingList?.id, loadItems]);

  const ensureActiveList = useCallback(async (): Promise<ShoppingList> => {
    if (activeList) return activeList;
    if (!user) throw new Error(t('shopping.errorAuth'));

    const listDate = todayLocalDateString();

    if (isDemoMode) {
      const demoList: ShoppingList = {
        ...mockShoppingList,
        id: crypto.randomUUID(),
        list_date: listDate,
        total_spent: null,
        created_by: user.id,
        created_at: new Date().toISOString(),
      };
      demoListsState.lists = [demoList, ...demoListsState.lists.filter((l) => l.status !== 'activa')];
      setActiveList(demoList);
      setViewListId('active');
      return demoList;
    }

    const { data, error } = await getSupabase()
      .from('shopping_lists')
      .insert({
        name: t('shopping.defaultListName'),
        status: 'activa',
        list_date: listDate,
        total_spent: null,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;
    setActiveList(data);
    setViewListId('active');
    return data;
  }, [activeList, user, t]);

  const persistCategoryIfNew = async (category: string) => {
    if (!user) return;
    const trimmed = category.trim();
    if (!trimmed || isBuiltInCategory(trimmed)) return;

    const lower = trimmed.toLowerCase();
    const alreadyExists = customCategories.some(
      (c) => c.name.trim().toLowerCase() === lower,
    );
    if (alreadyExists) return;

    if (isDemoMode) {
      const newCategory: ShoppingCategory = {
        id: crypto.randomUUID(),
        name: trimmed,
        created_by: user.id,
        created_at: new Date().toISOString(),
      };
      demoListsState.categories = [...demoListsState.categories, newCategory];
      setCustomCategories((prev) => [...prev, newCategory]);
      return;
    }

    const { data, error } = await getSupabase()
      .from('shopping_categories')
      .insert({ name: trimmed, created_by: user.id })
      .select()
      .single();

    if (error) {
      // Probablemente ya exista (índice único); recargamos para tenerla igual.
      console.error('Error creating shopping category:', error);
      await loadCategories();
      return;
    }
    setCustomCategories((prev) => [...prev, data]);
  };

  const handleAddItem = async (formData: ShoppingItemFormData) => {
    if (!user) throw new Error(t('shopping.errorAuth'));
    if (isReadOnly) return;

    const list = await ensureActiveList();
    const category = normalizeShoppingItemCategory(formData.category);
    await persistCategoryIfNew(category);
    const payload = { ...formData, category, store: 'supermercado' as ShoppingStore };

    if (isDemoMode) {
      const newItem: ShoppingItem = {
        id: crypto.randomUUID(),
        list_id: list.id,
        ...payload,
        is_purchased: false,
        added_by: user.id,
        created_at: new Date().toISOString(),
      };
      demoListsState.items = [...demoListsState.items, newItem];
      setItems((prev) => [...prev, newItem]);
      return;
    }

    const { data, error } = await getSupabase()
      .from('shopping_items')
      .insert({
        list_id: list.id,
        ...payload,
        added_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;
    setItems((prev) => [
      ...prev,
      { ...data, category: normalizeShoppingItemCategory(data.category) },
    ]);
  };

  const handleTogglePurchased = async (item: ShoppingItem) => {
    if (isReadOnly) return;
    const nextValue = !item.is_purchased;

    if (isDemoMode) {
      demoListsState.items = demoListsState.items.map((row) =>
        row.id === item.id ? { ...row, is_purchased: nextValue } : row,
      );
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, is_purchased: nextValue } : row)),
      );
      return;
    }

    const { error } = await getSupabase()
      .from('shopping_items')
      .update({ is_purchased: nextValue })
      .eq('id', item.id);

    if (error) throw error;
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_purchased: nextValue } : row)),
    );
  };

  const handleQuantityChange = async (item: ShoppingItem, delta: number) => {
    if (isReadOnly) return;
    const nextQuantity = Math.max(Number(item.quantity) + delta, 0.01);

    if (isDemoMode) {
      demoListsState.items = demoListsState.items.map((row) =>
        row.id === item.id ? { ...row, quantity: nextQuantity } : row,
      );
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, quantity: nextQuantity } : row)),
      );
      return;
    }

    const { error } = await getSupabase()
      .from('shopping_items')
      .update({ quantity: nextQuantity })
      .eq('id', item.id);

    if (error) throw error;
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, quantity: nextQuantity } : row)),
    );
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    setDeletingItem(true);
    try {
      if (isDemoMode) {
        demoListsState.items = demoListsState.items.filter(
          (row) => row.id !== itemToDelete.id,
        );
      } else {
        const { error } = await getSupabase()
          .from('shopping_items')
          .delete()
          .eq('id', itemToDelete.id);
        if (error) throw error;
      }
      setItems((prev) => prev.filter((row) => row.id !== itemToDelete.id));
      setItemToDelete(null);
    } catch (err) {
      console.error('Error deleting shopping item:', err);
    } finally {
      setDeletingItem(false);
    }
  };

  const handleSaveTotalSpent = async () => {
    if (!viewingList || !user) return;
    const parsed = totalSpentInput.trim() === '' ? null : parseFloat(totalSpentInput);
    if (parsed != null && Number.isNaN(parsed)) return;

    setSavingTotal(true);
    try {
      if (isDemoMode) {
        demoListsState.lists = demoListsState.lists.map((row) =>
          row.id === viewingList.id ? { ...row, total_spent: parsed } : row,
        );
        if (viewingList.id === activeList?.id) {
          setActiveList((prev) => (prev ? { ...prev, total_spent: parsed } : prev));
        } else {
          setArchivedLists((prev) =>
            prev.map((row) => (row.id === viewingList.id ? { ...row, total_spent: parsed } : row)),
          );
        }
        return;
      }

      const { data, error } = await getSupabase()
        .from('shopping_lists')
        .update({ total_spent: parsed })
        .eq('id', viewingList.id)
        .select()
        .single();

      if (error) throw error;

      if (data.status === 'activa') {
        setActiveList(data);
      } else {
        setArchivedLists((prev) => prev.map((row) => (row.id === data.id ? data : row)));
      }
    } catch (err) {
      console.error('Error saving total:', err);
    } finally {
      setSavingTotal(false);
    }
  };

  const handleNewList = async () => {
    if (!user) return;

    const listDate = todayLocalDateString();

    try {
      if (isDemoMode) {
        if (activeList) {
          demoListsState.lists = demoListsState.lists.map((row) =>
            row.id === activeList.id ? { ...row, status: 'completada' as const } : row,
          );
        }
        const newList: ShoppingList = {
          id: crypto.randomUUID(),
          name: t('shopping.defaultListName'),
          status: 'activa',
          list_date: listDate,
          total_spent: null,
          created_by: user.id,
          created_at: new Date().toISOString(),
        };
        demoListsState.lists = [newList, ...demoListsState.lists];
        setViewListId('active');
        await loadLists();
        await loadItems(newList.id);
        return;
      }

      if (activeList) {
        const { error } = await getSupabase()
          .from('shopping_lists')
          .update({ status: 'completada' })
          .eq('id', activeList.id);
        if (error) throw error;
      }

      const { data, error } = await getSupabase()
        .from('shopping_lists')
        .insert({
          name: t('shopping.defaultListName'),
          status: 'activa',
          list_date: listDate,
          total_spent: null,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setViewListId('active');
      setActiveList(data);
      setItems([]);
      const archived = await getSupabase()
        .from('shopping_lists')
        .select('*')
        .eq('status', 'completada')
        .order('list_date', { ascending: false });
      if (!archived.error) setArchivedLists(archived.data ?? []);
    } catch (err) {
      console.error('Error creating new list:', err);
    }
  };

  const previousPurchaseTotal = useMemo(() => {
    const completed = [...archivedLists].sort((a, b) => b.list_date.localeCompare(a.list_date));
    if (completed.length === 0) return null;

    if (viewListId === 'active') {
      return completed[0]?.total_spent ?? null;
    }

    const index = completed.findIndex((row) => row.id === viewListId);
    if (index === -1) return null;
    return completed[index + 1]?.total_spent ?? null;
  }, [archivedLists, viewListId]);

  const categoryLabel = useCallback(
    (value: string) =>
      isBuiltInCategory(value) ? t(`shopping.itemCategories.${value}`) : value,
    [t],
  );

  // Opciones para el formulario: categorías base + personalizadas (de la base).
  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const options: CategoryOption[] = SHOPPING_ITEM_CATEGORIES.map((value) => ({
      value,
      label: t(`shopping.itemCategories.${value}`),
    }));
    const seen = new Set(SHOPPING_ITEM_CATEGORIES.map((v) => v.toLowerCase()));
    customCategories.forEach((cat) => {
      const name = cat.name.trim();
      const lower = name.toLowerCase();
      if (name && !seen.has(lower)) {
        options.push({ value: name, label: name });
        seen.add(lower);
      }
    });
    return options;
  }, [customCategories, t]);

  // Categorías a mostrar como tarjetas: opciones + cualquier categoría
  // presente en los items que no estuviera ya en la lista.
  const displayCategories = useMemo<CategoryOption[]>(() => {
    const result = [...categoryOptions];
    const seen = new Set(result.map((o) => o.value.toLowerCase()));
    items.forEach((item) => {
      const lower = item.category.toLowerCase();
      if (item.category && !seen.has(lower)) {
        result.push({ value: item.category, label: categoryLabel(item.category) });
        seen.add(lower);
      }
    });
    return result;
  }, [categoryOptions, items, categoryLabel]);

  const groupedByCategory = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    items.forEach((item) => {
      const key = item.category.toLowerCase();
      const bucket = map.get(key);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(key, [item]);
      }
    });
    return map;
  }, [items]);

  const openAddForm = (category: string) => {
    setFormDefaultCategory(category);
    setFormOpen(true);
  };

  const listSelectorValue = viewListId === 'active' ? 'active' : viewListId;

  const formatMoney = (amount: number) =>
    amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <TopBar title={t('shopping.title')} searchPlaceholder={t('header.searchShopping')} showSearch />

      <div className="mb-6 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {viewingList?.name ?? t('shopping.defaultListName')}
          </h2>
          {viewingList?.list_date && (
            <p className="text-sm text-gray-500 mt-1">
              {t('shopping.listDate')}: {formatLocalDate(viewingList.list_date, locale)}
            </p>
          )}
          {isReadOnly && (
            <p className="text-xs text-amber-700 mt-1">{t('shopping.readOnlyList')}</p>
          )}
          {previousPurchaseTotal != null && (
            <p className="text-sanctuary-teal font-medium mt-1">
              {t('shopping.previousPurchaseTotal')}: ${formatMoney(previousPurchaseTotal)}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
          <select
            value={listSelectorValue}
            onChange={(e) => {
              const value = e.target.value;
              setViewListId(value === 'active' ? 'active' : value);
            }}
            className="field-input min-w-[220px]"
            aria-label={t('shopping.viewList')}
          >
            <option value="active">{t('shopping.currentList')}</option>
            {archivedLists.length > 0 && (
              <optgroup label={t('shopping.pastLists')}>
                {archivedLists.map((row) => (
                  <option key={row.id} value={row.id}>
                    {formatLocalDate(row.list_date, locale)} — {row.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          {viewListId === 'active' && (
            <button
              type="button"
              onClick={() => void handleNewList()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sanctuary-teal text-white text-sm font-medium"
              title={t('shopping.newListHint')}
            >
              <Archive size={18} />
              {t('shopping.newList')}
            </button>
          )}
        </div>
      </div>

      <div className="mb-6 bg-white rounded-2xl border border-gray-100 p-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('shopping.totalSpent')}
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={totalSpentInput}
            onChange={(e) => setTotalSpentInput(e.target.value)}
            placeholder={t('shopping.totalSpentPlaceholder')}
            className="field-input max-w-xs"
          />
        </div>
        <button
          type="button"
          disabled={savingTotal || !viewingList}
          onClick={() => void handleSaveTotalSpent()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sanctuary-teal text-sanctuary-teal text-sm font-medium disabled:opacity-50"
        >
          <Save size={18} />
          {savingTotal ? t('shopping.saving') : t('shopping.saveTotal')}
        </button>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-500">
            {t('common.loading')}
          </div>
        ) : (
          displayCategories.map(({ value, label }) => {
            const categoryItems = groupedByCategory.get(value.toLowerCase()) ?? [];
            if (isReadOnly && categoryItems.length === 0) return null;
            return (
              <CategoryCard
                key={value}
                label={label}
                items={categoryItems}
                readOnly={isReadOnly}
                onToggle={(item) => void handleTogglePurchased(item)}
                onQuantityChange={(item, delta) => void handleQuantityChange(item, delta)}
                onDelete={(item) => setItemToDelete(item)}
                onAdd={() => openAddForm(value)}
              />
            );
          })
        )}
      </div>

      <ShoppingItemForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleAddItem}
        categories={categoryOptions}
        defaultStore="supermercado"
        defaultCategory={formDefaultCategory}
      />

      <ConfirmModal
        isOpen={itemToDelete != null}
        title={t('shopping.deleteItemTitle')}
        message={t('shopping.deleteItemConfirm', { name: itemToDelete?.name ?? '' })}
        onConfirm={() => void handleDeleteItem()}
        onCancel={() => setItemToDelete(null)}
        isLoading={deletingItem}
      />
    </>
  );
}

function CategoryCard({
  label,
  items,
  readOnly,
  onToggle,
  onQuantityChange,
  onDelete,
  onAdd,
}: {
  label: string;
  items: ShoppingItem[];
  readOnly: boolean;
  onToggle: (item: ShoppingItem) => void;
  onQuantityChange: (item: ShoppingItem, delta: number) => void;
  onDelete: (item: ShoppingItem) => void;
  onAdd: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
        <Tag className="text-sanctuary-teal" size={20} />
        <h3 className="font-semibold">{label}</h3>
        <span className="ml-auto text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
          {t('shopping.items', { count: items.length })}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="px-6 py-8 text-center text-sm text-gray-500">
          {t('shopping.emptyCategory')}
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex items-center gap-4 px-6 py-4 ${item.is_purchased ? 'opacity-60' : ''}`}
            >
              <input
                type="checkbox"
                checked={item.is_purchased}
                disabled={readOnly}
                onChange={() => onToggle(item)}
                className="w-5 h-5 rounded accent-sanctuary-teal cursor-pointer disabled:cursor-not-allowed"
              />
              <div className={`flex-1 ${item.is_purchased ? 'line-through text-gray-500' : ''}`}>
                {item.name}
              </div>
              <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-2 py-1 text-sm">
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => onQuantityChange(item, -1)}
                  className="text-gray-400 hover:text-gray-700 disabled:opacity-40"
                >
                  <Minus size={14} />
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => onQuantityChange(item, 1)}
                  className="text-gray-400 hover:text-gray-700 disabled:opacity-40"
                >
                  <Plus size={14} />
                </button>
              </div>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  className="text-gray-400 hover:text-red-600"
                  aria-label={t('common.delete')}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!readOnly && (
        <button
          type="button"
          onClick={onAdd}
          className="w-full py-3 text-sm text-sanctuary-teal border-t border-dashed border-gray-200 hover:bg-gray-50"
        >
          + {t('shopping.addToCategory', { category: label })}
        </button>
      )}
    </div>
  );
}
