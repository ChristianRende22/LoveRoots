-- Tests pgTAP: aviso agrupado por registro tardío (NUEVO-07, momento 2).
-- Se corren con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(16);

-- Parte de cero (el seed local trae sus propios datos). Todo se deshace al final.
delete from public.eventos where true;
delete from public.administradores where true;
delete from auth.users where true;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'ana@test.com'),
  ('00000000-0000-0000-0000-000000000002', 'beto@test.com'),
  ('00000000-0000-0000-0000-000000000003', 'carla@test.com'),
  ('00000000-0000-0000-0000-000000000004', 'dani@test.com'),
  ('00000000-0000-0000-0000-000000000005', 'eva@test.com'),
  ('00000000-0000-0000-0000-000000000006', 'fer@test.com');

-- Evento 1 (Evaluación, abierto): grupo con Ana y Beto registrados; Carla y Dani sin cuenta aún.
insert into public.eventos (id, nombre, fase, fecha_limite) values
  ('e0000000-0000-0000-0000-000000000001', 'En evaluación', 'evaluacion', now() + interval '10 days'),
  ('e0000000-0000-0000-0000-000000000002', 'En registro',   'registro',   now() + interval '10 days');
insert into public.grupos (id, evento_id, numero) values
  ('91000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 1),
  ('91000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 1);
insert into public.participantes (id, evento_id, grupo_id, carnet, nombre, user_id) values
  ('b1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230001', 'Ana López',  '00000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230002', 'Beto Ruiz',  '00000000-0000-0000-0000-000000000002'),
  ('b1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230003', 'Carla Díaz', null),
  ('b1000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230004', 'Dani Paz',   null),
  -- Evento 2 (todavía en Registro): Eva ya registrada, Fer llega.
  ('b2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', '91000000-0000-0000-0000-000000000002', '20240001', 'Eva Mena',   '00000000-0000-0000-0000-000000000005'),
  ('b2000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', '91000000-0000-0000-0000-000000000002', '20240002', 'Fer Solís',  null);

-- Ana ya completó (se evaluó a sí misma y a Beto). Beto no ha enviado nada.
insert into public.evaluaciones (evento_id, evaluador_id, evaluado_id, comunicacion, trabajo_equipo,
  responsabilidad, iniciativa, empatia, fortalezas, mejoras)
select 'e0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', evaluado,
  8, 8, 8, 8, 8, repeat('f', 30), repeat('m', 30)
from (values ('b1000000-0000-0000-0000-000000000001'::uuid),
             ('b1000000-0000-0000-0000-000000000002'::uuid)) as t(evaluado);

create function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  execute 'set local role authenticated';
end $$;

-- ---------- La cola ----------
select has_table('public', 'avisos_registro_tardio', 'existe la cola de avisos');

-- Carla se registra: Ana (completó) debe quedar en cola; Beto (no completó) no.
select pg_temp.como('00000000-0000-0000-0000-000000000003');
select is(public.vincular_carnet('e0000000-0000-0000-0000-000000000001', '20230003'), 'OK',
  'vincular_carnet sigue funcionando igual');
reset role;
select results_eq(
  $$ select destinatario_id from public.avisos_registro_tardio $$,
  $$ values ('b1000000-0000-0000-0000-000000000001'::uuid) $$,
  'al registrarse Carla se anota a Ana (ya había completado) y no a Beto (aún no completa)');

-- Dani se registra después: Ana ya tiene un aviso sin enviar, así que se SUMA a ese aviso.
select pg_temp.como('00000000-0000-0000-0000-000000000004');
select is(public.vincular_carnet('e0000000-0000-0000-0000-000000000001', '20230004'), 'OK', 'Dani se registra');
reset role;
select is((select count(*)::int from public.avisos_registro_tardio
  where destinatario_id = 'b1000000-0000-0000-0000-000000000001'), 2,
  'varios registros seguidos se acumulan para la misma persona');
select is((select count(*)::int from public.avisos_registro_tardio
  where destinatario_id = 'b1000000-0000-0000-0000-000000000002'), 0,
  'quien no ha completado nada no entra en la cola');

-- En fase Registro nadie ha completado nada: no se anota a nadie.
select pg_temp.como('00000000-0000-0000-0000-000000000006');
select is(public.vincular_carnet('e0000000-0000-0000-0000-000000000002', '20240002'), 'OK', 'Fer se registra en el evento en Registro');
reset role;
select is((select count(*)::int from public.avisos_registro_tardio where evento_id = 'e0000000-0000-0000-0000-000000000002'), 0,
  'durante el Registro no se generan avisos');

-- ---------- Permisos ----------
select is(has_table_privilege('authenticated', 'public.avisos_registro_tardio', 'select'), false,
  'un usuario con sesión no puede leer la cola');
select is(has_function_privilege('authenticated', 'public.reclamar_avisos_registro_tardio()', 'execute'), false,
  'un usuario con sesión no puede vaciar la cola');
select ok(has_function_privilege('service_role', 'public.reclamar_avisos_registro_tardio()', 'execute'),
  'la secret key sí puede');

-- ---------- Reclamar: agrupa, vacía y no repite ----------
set local role service_role;
select results_eq(
  $$ select nombre, correo, nuevos, pendientes from public.reclamar_avisos_registro_tardio() $$,
  $$ values ('Ana López', 'ana@test.com', 2, 2) $$,
  'un solo aviso para Ana: 2 compañeros nuevos y 2 evaluaciones pendientes (Carla y Dani)');
reset role;
select is((select count(*)::int from public.avisos_registro_tardio), 0, 'la cola queda vacía');
set local role service_role;
select is((select count(*)::int from public.reclamar_avisos_registro_tardio()), 0,
  'una segunda ejecución no repite el aviso');
reset role;

-- ---------- No se avisa de lo que ya no importa ----------
-- Una cola con aviso, pero el plazo ya venció: se descarta sin avisar.
insert into public.avisos_registro_tardio (evento_id, destinatario_id, nuevo_id) values
  ('e0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000003');
update public.eventos set fecha_limite = now() - interval '1 hour' where id = 'e0000000-0000-0000-0000-000000000001';
set local role service_role;
select is((select count(*)::int from public.reclamar_avisos_registro_tardio()), 0,
  'con la fecha límite vencida no se avisa');
reset role;
select is((select count(*)::int from public.avisos_registro_tardio), 0, 'y el aviso vencido se descarta de la cola');

select * from finish();
rollback;
