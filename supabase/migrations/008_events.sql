-- Migración 008: eventos del calendario (sección Eventos).
-- Cada evento es una tarea a realizar asociada a un día concreto.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  event_time time,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Acelera la búsqueda y el agrupado por día dentro del calendario.
create index if not exists events_event_date_idx on public.events (event_date);

alter table public.events enable row level security;

create policy "Authenticated users full access events"
  on public.events for all to authenticated using (true) with check (true);

create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();
