-- Prueba manual de privacidad. Pégala en Supabase → SQL Editor y ejecútala.
-- Crea 3 usuarios falsos, un intercambio y un sorteo, y comprueba que cada uno
-- solo ve SU asignación. Todo se revierte al final (rollback).
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'c@test.local');

insert into public.exchanges (id, name, code, admin_id, max_price)
values ('00000000-0000-0000-0000-00000000e001', 'Prueba', 'TEST23',
        '00000000-0000-0000-0000-0000000000a1', 500);

insert into public.participants (exchange_id, user_id)
select '00000000-0000-0000-0000-00000000e001', id from auth.users
where email like '%@test.local';

select public.apply_draw('00000000-0000-0000-0000-00000000e001', '[
  {"giver_id":"00000000-0000-0000-0000-0000000000a1","receiver_id":"00000000-0000-0000-0000-0000000000b2"},
  {"giver_id":"00000000-0000-0000-0000-0000000000b2","receiver_id":"00000000-0000-0000-0000-0000000000c3"},
  {"giver_id":"00000000-0000-0000-0000-0000000000c3","receiver_id":"00000000-0000-0000-0000-0000000000a1"}
]'::jsonb);

-- Actuar como el ADMIN (usuario A)
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

do $$
declare n int;
begin
  select count(*) into n from public.assignments;
  if n <> 1 then raise exception 'FALLA: el admin ve % asignaciones (debe ver 1)', n; end if;

  select count(*) into n from public.wishlists;
  if n <> 0 then raise exception 'FALLA: el admin ve gustos ajenos'; end if;

  begin
    insert into public.assignments values
      ('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-0000000000a1',
       '00000000-0000-0000-0000-0000000000c3', null);
    raise exception 'FALLA: un usuario pudo escribir asignaciones';
  exception when insufficient_privilege then null;
  end;

  raise notice 'OK: el admin solo ve su propia asignación y no puede escribir';
end $$;

rollback;
