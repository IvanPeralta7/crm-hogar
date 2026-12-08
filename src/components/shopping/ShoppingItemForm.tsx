import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { ShoppingStore } from '../../types';

export interface CategoryOption {
  value: string;
  label: string;
}

export interface ShoppingItemFormData {
  name: string;
  quantity: number;
  unit: string;
  store: ShoppingStore;
  category: string;
  estimated_price: number | null;
}

const NEW_CATEGORY_VALUE = '__new__';

interface ShoppingItemFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ShoppingItemFormData) => Promise<void>;
  categories: CategoryOption[];
  defaultStore?: ShoppingStore;
  defaultCategory?: string;
  defaultName?: string;
}

export function ShoppingItemForm({
  isOpen,
  onClose,
  onSubmit,
  categories,
  defaultStore = 'supermercado',
  defaultCategory = 'almacen',
  defaultName = '',
}: ShoppingItemFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(defaultName);
  const [quantity, setQuantity] = useState('1');
  const [store, setStore] = useState<ShoppingStore>(defaultStore);
  const [category, setCategory] = useState<string>(defaultCategory);
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(defaultName);
    setQuantity('1');
    setStore(defaultStore);
    setCategory(defaultCategory);
    setNewCategory('');
    setError(null);
  }, [isOpen, defaultStore, defaultCategory, defaultName]);

  if (!isOpen) return null;

  const isCreatingCategory = category === NEW_CATEGORY_VALUE;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const resolvedCategory = isCreatingCategory ? newCategory.trim() : category;
    if (!resolvedCategory) {
      setError(t('shopping.errorCategoryRequired'));
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        quantity: Math.max(parseFloat(quantity) || 1, 0.01),
        unit: 'unidad',
        store,
        category: resolvedCategory,
        estimated_price: null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('shopping.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold">{t('shopping.formTitle')}</h2>
          <button type="button" onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('shopping.nameLabel')} *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="field-input"
              placeholder={t('shopping.namePlaceholder')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('shopping.quantityLabel')} *
            </label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              min="0.01"
              step="0.01"
              className="field-input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('shopping.storeLabel')} *
            </label>
            <select
              value={store}
              onChange={(e) => setStore(e.target.value as ShoppingStore)}
              className="field-input"
            >
              <option value="supermercado">{t('shopping.store.supermercado')}</option>
              <option value="farmacia">{t('shopping.store.farmacia')}</option>
              <option value="otros">{t('shopping.store.otros')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('shopping.categoryLabel')} *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="field-input"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
              <option value={NEW_CATEGORY_VALUE}>
                {t('shopping.newCategoryOption')}
              </option>
            </select>
          </div>

          {isCreatingCategory && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('shopping.newCategoryLabel')} *
              </label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                autoFocus
                required
                className="field-input"
                placeholder={t('shopping.newCategoryPlaceholder')}
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 rounded-xl bg-sanctuary-teal text-white hover:bg-sanctuary-teal-dark disabled:opacity-50"
            >
              {saving ? t('shopping.saving') : t('shopping.saveItem')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
