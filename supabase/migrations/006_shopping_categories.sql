-- Migración 006: categorías personalizadas para la lista de compras.
-- Permite crear categorías manuales al agregar un item y reutilizarlas a futuro.
create table if not exists public.shopping_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Evita duplicados sin importar mayúsculas/espacios (ej: "Mascotas" == " mascotas ").
create unique index if not exists shopping_categories_name_key
  on public.shopping_categories (lower(trim(name)));

alter table public.shopping_categories enable row level security;

create policy "Authenticated users full access shopping_categories"
  on public.shopping_categories for all to authenticated using (true) with check (true);
