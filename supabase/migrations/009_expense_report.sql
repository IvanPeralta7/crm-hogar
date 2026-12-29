-- Migración 009: categorías jerárquicas de gastos y límites mensuales.
-- Los gastos fijos tienen un tope por categoría y por mes; los variables no.

alter table public.expense_categories
  add column if not exists kind text not null default 'variable';

alter table public.expense_categories
  add column if not exists parent_key text not null default 'variable';

alter table public.expense_categories
  drop constraint if exists expense_categories_kind_check;

alter table public.expense_categories
  add constraint expense_categories_kind_check
  check (kind in ('fixed', 'variable'));

-- Reasigna categorías legacy a la nueva estructura.
update public.expenses
set category = 'compras_extraordinarias'
where category in ('extraordinarios', 'gastos_personales');

update public.expenses
set category = 'almacen_diario'
where category = 'farmacia';

update public.expenses
set category = 'hogar_fijos'
where category = 'mantenimiento';

create table if not exists public.expense_category_limits (
  id uuid primary key default gen_random_uuid(),
  category_key text not null,
  month_key text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_key, month_key)
);

create index if not exists expense_category_limits_month_idx
  on public.expense_category_limits (month_key);

alter table public.expense_category_limits enable row level security;

create policy "Authenticated users full access expense_category_limits"
  on public.expense_category_limits for all to authenticated using (true) with check (true);

create trigger expense_category_limits_updated_at
  before update on public.expense_category_limits
  for each row execute function public.set_updated_at();
