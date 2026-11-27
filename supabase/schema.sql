create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  itinerary jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.trips enable row level security;
grant select, insert, delete on public.trips to authenticated;
create policy "Read own trips" on public.trips for select to authenticated using (auth.uid() = user_id);
create policy "Save own trips" on public.trips for insert to authenticated with check (auth.uid() = user_id);
create policy "Delete own trips" on public.trips for delete to authenticated using (auth.uid() = user_id);
