-- Internal dashboard: allow anon key access (no login UI) for clients, orders, dispatches.
-- alert_dismissals remain per authenticated user only.

create policy "clients_select_anon"
  on public.clients for select to anon using (true);
create policy "clients_insert_anon"
  on public.clients for insert to anon with check (true);
create policy "clients_update_anon"
  on public.clients for update to anon using (true) with check (true);
create policy "clients_delete_anon"
  on public.clients for delete to anon using (true);

create policy "orders_select_anon"
  on public.orders for select to anon using (true);
create policy "orders_insert_anon"
  on public.orders for insert to anon with check (true);
create policy "orders_update_anon"
  on public.orders for update to anon using (true) with check (true);
create policy "orders_delete_anon"
  on public.orders for delete to anon using (true);

create policy "dispatches_select_anon"
  on public.dispatches for select to anon using (true);
create policy "dispatches_insert_anon"
  on public.dispatches for insert to anon with check (true);
create policy "dispatches_update_anon"
  on public.dispatches for update to anon using (true) with check (true);
create policy "dispatches_delete_anon"
  on public.dispatches for delete to anon using (true);

create policy "profiles_select_anon"
  on public.profiles for select to anon using (true);
