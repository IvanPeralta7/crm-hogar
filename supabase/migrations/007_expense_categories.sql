-- Migración 007: categorías personalizadas para gastos.
-- Permite crear categorías manuales y asignarlas a gastos nuevos o existentes.
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Evita duplicados sin importar mayúsculas/espacios.
create unique index if not exists expense_categories_name_key
  on public.expense_categories (lower(trim(name)));

alter table public.expense_categories enable row level security;

create policy "Authenticated users full access expense_categories"
  on public.expense_categories for all to authenticated using (true) with check (true);
