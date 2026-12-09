-- Tests pgTAP: hacer dueño a un admin y volverlo admin, sin quedar nunca en cero dueños.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(10);

-- Parte de una tabla vacía (el seed local trae sus propios dueños). Todo se deshace al final.
delete from public.administradores where true;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d0', 'duena@test.com'),
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com');

insert into public.administradores (id, user_id, correo, carnet, es_dueno) values
  ('d0000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000d0', 'duena@test.com', '19990001', true),
  ('a1000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a1', 'admin@test.com', '19990002', false);

create function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'email', (select email from auth.users where id = p_user))::text, true);
  execute 'set local role authenticated';
end $$;

-- Un admin (no dueño) no cambia roles.
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.cambiar_rol_dueno('a1000000-0000-0000-0000-000000000000', true) $$,
  'P0001', 'NO_AUTORIZADO', 'un admin no se hace dueño solo');
update public.administradores set es_dueno = true where id = 'a1000000-0000-0000-0000-000000000000';
reset role;
select is((select es_dueno from public.administradores where id = 'a1000000-0000-0000-0000-000000000000'),
  false, 'tampoco con un UPDATE directo (no hay política de UPDATE)');

-- La única dueña no puede quitarse el rol.
select pg_temp.como('00000000-0000-0000-0000-0000000000d0');
select throws_ok($$ select public.cambiar_rol_dueno('d0000000-0000-0000-0000-000000000000', false) $$,
  'P0001', 'ULTIMO_DUENO', 'no se puede quedar sin dueños');
select throws_ok($$ select public.cambiar_rol_dueno('00000000-0000-0000-0000-000000000999', true) $$,
  'P0001', 'NO_EXISTE', 'avisa si el admin no existe');

-- La dueña hace dueño al admin.
select lives_ok($$ select public.cambiar_rol_dueno('a1000000-0000-0000-0000-000000000000', true) $$,
  'la dueña hace dueño a un admin');
reset role;
select is((select count(*)::int from public.administradores where es_dueno), 2, 'ahora hay dos dueños');

-- El nuevo dueño puede volver admin a la dueña original, y entonces él es el último.
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$ select public.cambiar_rol_dueno('d0000000-0000-0000-0000-000000000000', false) $$,
  'un dueño vuelve admin a otro dueño');
select throws_ok($$ select public.cambiar_rol_dueno('a1000000-0000-0000-0000-000000000000', false) $$,
  'P0001', 'ULTIMO_DUENO', 'el último dueño no puede volverse admin');
reset role;
select is((select count(*)::int from public.administradores where es_dueno), 1, 'queda exactamente un dueño');

-- Un dueño sigue sin poder borrarse (hay que volverlo admin primero).
select pg_temp.como('00000000-0000-0000-0000-0000000000d0');
select is(public.es_dueno(), false, 'la dueña original ya es solo admin');

select * from finish();
rollback;
