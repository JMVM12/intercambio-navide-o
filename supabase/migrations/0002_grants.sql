-- Permisos explícitos. Los proyectos nuevos de Supabase ya no dan acceso automático
-- a las tablas creadas por SQL, así que hay que concederlo a mano.
-- Principio: el backend (service_role) lee y escribe; los usuarios con sesión
-- (authenticated) SOLO leen, y RLS decide qué filas; anon no toca nada.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.profiles, public.exchanges, public.participants, public.wishlists, public.assignments
  to service_role;

grant select on
  public.profiles, public.exchanges, public.participants, public.wishlists, public.assignments
  to authenticated;

-- Funciones que usan las políticas RLS y el frontend.
grant execute on function public.is_member(uuid) to authenticated, service_role;
grant execute on function public.shares_exchange_with(uuid) to authenticated, service_role;
grant execute on function public.my_assignment(uuid) to authenticated;
grant execute on function public.my_receiver_wishlist(uuid) to authenticated;
grant execute on function public.exchange_reveal_status(uuid) to authenticated;
grant execute on function public.apply_draw(uuid, jsonb) to service_role;
