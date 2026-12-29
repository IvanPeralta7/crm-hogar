import { useTranslation } from 'react-i18next';
import {
  EXPENSE_FIXED_GROUPS,
  NEW_CATEGORY_PARENTS,
  type ExpenseKind,
} from '../../lib/expenseCategoryTree';
export const NEW_CATEGORY_VALUE = '__new__';

interface GroupedOption {
  label: string;
  options: Array<{ value: string; label: string }>;
}

interface ExpenseCategoryFieldsProps {
  category: string;
  onCategoryChange: (value: string) => void;
  groupedOptions: GroupedOption[];
  newCategory: string;
  onNewCategoryChange: (value: string) => void;
  newKind: ExpenseKind;
  onNewKindChange: (value: ExpenseKind) => void;
  newParent: string;
  onNewParentChange: (value: string) => void;
  compact?: boolean;
}

export function ExpenseCategoryFields({
  category,
  onCategoryChange,
  groupedOptions,
  newCategory,
  onNewCategoryChange,
  newKind,
  onNewKindChange,
  newParent,
  onNewParentChange,
  compact = false,
}: ExpenseCategoryFieldsProps) {
  const { t } = useTranslation();
  const isCreatingCategory = category === NEW_CATEGORY_VALUE;
  const inputClass = compact ? 'edit-input w-full' : 'field-input';
  const parentOptions = NEW_CATEGORY_PARENTS.filter((item) => item.kind === newKind);

  const parentLabel = (value: string) => {
    if (value === 'fixed') return t('expenses.parentFixedRoot');
    if (value === 'variable') return t('expenses.parentVariableRoot');
    if ((EXPENSE_FIXED_GROUPS as readonly string[]).includes(value)) {
      return t(`expenses.categories.${value}`);
    }
    return value;
  };

  return (
    <div className={compact ? 'space-y-1' : 'space-y-4'}>
      <div>
        {!compact && (
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('expenses.categoryLabel')} *
          </label>
        )}
        <select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          required
          className={inputClass}
        >
          {groupedOptions.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </optgroup>
          ))}
          <option value={NEW_CATEGORY_VALUE}>{t('expenses.newCategoryOption')}</option>
        </select>
      </div>

      {isCreatingCategory && (
        <>
          <div className={compact ? '' : undefined}>
            {!compact && (
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('expenses.newCategoryKind')} *
              </label>
            )}
            <select
              value={newKind}
              onChange={(e) => {
                const kind = e.target.value as ExpenseKind;
                onNewKindChange(kind);
                onNewParentChange(kind === 'fixed' ? 'fixed' : 'variable');
              }}
              className={inputClass}
            >
              <option value="fixed">{t('expenses.kind.fixed')}</option>
              <option value="variable">{t('expenses.kind.variable')}</option>
            </select>
          </div>
          <div>
            {!compact && (
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('expenses.newCategoryParent')} *
              </label>
            )}
            <select
              value={newParent}
              onChange={(e) => onNewParentChange(e.target.value)}
              className={inputClass}
            >
              {parentOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {parentLabel(item.value)}
                </option>
              ))}
            </select>
          </div>
          <div>
            {!compact && (
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('expenses.newCategoryLabel')} *
              </label>
            )}
            <input
              type="text"
              value={newCategory}
              onChange={(e) => onNewCategoryChange(e.target.value)}
              autoFocus
              required
              className={inputClass}
              placeholder={t('expenses.newCategoryPlaceholder')}
            />
          </div>
        </>
      )}
    </div>
  );
}
