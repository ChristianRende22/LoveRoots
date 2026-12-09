-- Tests pgTAP: recordatorio automático antes del cierre (NUEVO-07, momento 3).
-- Se corren con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(15);

-- Parte de cero (el seed local trae eventos que caerían en la ventana). Todo se deshace al final.
delete from public.eventos where true;
delete from public.administradores where true;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com'),
  ('00000000-0000-0000-0000-000000000001', 'ana@test.com'),
  ('00000000-0000-0000-0000-000000000002', 'beto@test.com');

insert into public.administradores (user_id, correo, carnet, es_dueno) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com', '19990002', false);

-- Cuatro eventos: solo el primero debe reclamarse (Evaluación y cierra en menos de 36 h).
insert into public.eventos (id, nombre, fase, fecha_limite) values
  ('e0000000-0000-0000-0000-000000000001', 'Por cerrar',  'evaluacion', now() + interval '20 hours'),
  ('e0000000-0000-0000-0000-000000000002', 'Cierra lejos', 'evaluacion', now() + interval '60 hours'),
  ('e0000000-0000-0000-0000-000000000003', 'Ya cerró',     'evaluacion', now() - interval '1 hour'),
  ('e0000000-0000-0000-0000-000000000004', 'En registro',  'registro',   now() + interval '20 hours');

-- Grupo con tres personas: Ana y Beto registrados, Carla sin cuenta.
insert into public.grupos (id, evento_id, numero) values
  ('91000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 1);
insert into public.participantes (id, evento_id, grupo_id, carnet, nombre, user_id) values
  ('b1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001',
   '91000000-0000-0000-0000-000000000001', '20230001', 'Ana López', '00000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001',
   '91000000-0000-0000-0000-000000000001', '20230002', 'Beto Ruiz', '00000000-0000-0000-0000-000000000002'),
  ('b1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001',
   '91000000-0000-0000-0000-000000000001', '20230003', 'Carla Díaz', null);

-- Ana ya evaluó a Beto y a sí misma: no le falta nada. A Beto le faltan dos.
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

-- ---------- Reclamar eventos por cerrar (lo llama el cron con la secret key) ----------
select has_column('public', 'eventos', 'recordatorio_24h_enviado_en', 'eventos guarda cuándo se avisó');

set local role service_role;

select results_eq(
  $$ select * from public.reclamar_eventos_por_cerrar() $$,
  $$ values ('e0000000-0000-0000-0000-000000000001'::uuid) $$,
  'solo se reclama el evento en Evaluación que cierra pronto');

reset role;
select isnt((select recordatorio_24h_enviado_en from public.eventos
  where id = 'e0000000-0000-0000-0000-000000000001'), null, 'el evento reclamado queda marcado');
select is((select count(*)::int from public.eventos where recordatorio_24h_enviado_en is not null), 1,
  'los demás no se tocan (lejos, ya cerrado y en Registro)');

set local role service_role;
select is((select count(*)::int from public.reclamar_eventos_por_cerrar()), 0,
  'una segunda ejecución no reclama de nuevo (no se repite el correo)');
reset role;

-- Mover la fecha límite reinicia el aviso; tocar otra columna no.
update public.eventos set fecha_limite = now() + interval '10 hours'
  where id = 'e0000000-0000-0000-0000-000000000001';
select is((select recordatorio_24h_enviado_en from public.eventos
  where id = 'e0000000-0000-0000-0000-000000000001'), null,
  'mover la fecha límite reinicia el recordatorio');

set local role service_role;
select is((select count(*)::int from public.reclamar_eventos_por_cerrar()), 1,
  'con la fecha nueva el evento se puede reclamar otra vez');
reset role;

update public.eventos set nombre = 'Por cerrar (editado)' where id = 'e0000000-0000-0000-0000-000000000001';
select isnt((select recordatorio_24h_enviado_en from public.eventos
  where id = 'e0000000-0000-0000-0000-000000000001'), null,
  'editar otra columna no reinicia el recordatorio');

-- ---------- Permisos: solo la secret key ----------
select is(has_function_privilege('authenticated', 'public.reclamar_eventos_por_cerrar()', 'execute'), false,
  'un usuario con sesión no puede reclamar eventos');
select is(has_function_privilege('authenticated', 'public.destinatarios_de_evento(uuid, boolean)', 'execute'), false,
  'un usuario con sesión no puede pedir destinatarios sin pasar por la validación de admin');
select ok(has_function_privilege('service_role', 'public.reclamar_eventos_por_cerrar()', 'execute')
  and has_function_privilege('service_role', 'public.destinatarios_de_evento(uuid, boolean)', 'execute'),
  'la secret key sí puede ejecutar ambas');

-- ---------- Destinatarios ----------
set local role service_role;
select results_eq(
  $$ select nombre, pendientes from public.destinatarios_de_evento('e0000000-0000-0000-0000-000000000001', false) $$,
  $$ values ('Ana López', 0), ('Beto Ruiz', 2) $$,
  'destinatarios: solo registrados (Carla no tiene cuenta), con lo que les falta');
select results_eq(
  $$ select nombre, pendientes from public.destinatarios_de_evento('e0000000-0000-0000-0000-000000000001', true) $$,
  $$ values ('Beto Ruiz', 2) $$,
  'solo pendientes: Ana ya completó y no recibe recordatorio');
reset role;

-- La versión para admins sigue validando la sesión.
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.destinatarios_correo('e0000000-0000-0000-0000-000000000001', false)), 2,
  'un admin del evento sigue obteniendo la lista');
select pg_temp.como('00000000-0000-0000-0000-000000000001');
select throws_ok(
  $$ select * from public.destinatarios_correo('e0000000-0000-0000-0000-000000000001', false) $$,
  'P0001', 'NO_AUTORIZADO', 'una participante no obtiene la lista de correos');

select * from finish();
rollback;
