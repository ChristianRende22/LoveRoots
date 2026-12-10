-- Tests pgTAP: lecturas de la entrega por grupo (NUEVO-09).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(8);

delete from public.eventos where true;
delete from public.administradores where true;
delete from auth.users where true;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-000000000009');
insert into public.administradores (user_id, correo, carnet, es_dueno) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com', '19990002', true);
insert into public.eventos (id, nombre, fase, fecha_limite_pdf) values
  ('e0000000-0000-0000-0000-000000000001', 'Enero', 'registro', now() + interval '3 days');
insert into public.grupos (id, evento_id, numero) values
  ('91000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 1),
  ('91000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 2);
insert into public.participantes (id, evento_id, grupo_id, carnet, nombre, user_id) values
  ('b1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230001', 'Ana',  '00000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230005', 'Eva',  null),
  ('b1000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000002', '20230004', 'Dani', '00000000-0000-0000-0000-000000000004');
update public.grupos set lider_id = 'b1000000-0000-0000-0000-000000000001' where id = '91000000-0000-0000-0000-000000000001';
insert into public.entregas_grupo (evento_id, grupo_id, subido_por, storage_path, nombre_original, tamano_bytes) values
  ('e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'x/y/z.pdf', 'plan.pdf', 1234);

create function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  execute 'set local role authenticated';
end $$;

select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana
select is((select count(*) from public.mi_equipo_entrega('e0000000-0000-0000-0000-000000000001')), 2::bigint,
  'Ana ve a las dos personas de su grupo');
select is((select nombre from public.mi_equipo_entrega('e0000000-0000-0000-0000-000000000001') where es_lider), 'Ana',
  'se marca quién es líder');
select is((select vinculado from public.mi_equipo_entrega('e0000000-0000-0000-0000-000000000001') where nombre = 'Eva'), false,
  'Eva aún no vinculó su cuenta');
select is((select subido_por_nombre from public.mis_entregas('e0000000-0000-0000-0000-000000000001') where vigente), 'Ana',
  'la entrega vigente dice quién la subió');

select pg_temp.como('00000000-0000-0000-0000-000000000004'); -- Dani, otro grupo
select is((select count(*) from public.mis_entregas('e0000000-0000-0000-0000-000000000001')), 0::bigint,
  'Dani no ve las entregas de otro grupo');

select pg_temp.como('00000000-0000-0000-0000-000000000009'); -- sin participación
select throws_ok($$ select * from public.mi_equipo_entrega('e0000000-0000-0000-0000-000000000001') $$,
  'P0001', 'NO_AUTORIZADO', 'quien no participa no ve ningún grupo');

select pg_temp.como('00000000-0000-0000-0000-0000000000a1'); -- admin
select is((select count(*) from public.listar_entregas_admin('e0000000-0000-0000-0000-000000000001')), 2::bigint,
  'el admin ve todos los grupos');
select is((select lider_nombre from public.listar_entregas_admin('e0000000-0000-0000-0000-000000000001') where grupo = 2), null,
  'el grupo 2 aparece sin líder');

select * from finish();
rollback;
