-- Tests de base de datos (pgTAP). Se corren con: npx supabase test db
-- Prueban que las reglas críticas se cumplen AUNQUE alguien se salte la app y llame a la API directo.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

-- El seed local trae sus propios eventos, dueños, participantes y evaluaciones, y estos tests
-- cuentan filas. Se parte de cero; todo se deshace con el rollback del final.
delete from public.eventos where true;
delete from public.administradores where true;
delete from auth.users where true;

select plan(29);

-- ---------- Datos de prueba (como superusuario) ----------
insert into auth.users (id) values
  ('00000000-0000-0000-0000-0000000000d0'), -- dueño
  ('00000000-0000-0000-0000-0000000000a1'), -- admin
  ('00000000-0000-0000-0000-0000000000a2'), -- admin que fue participante (carnet de Mateo)
  ('00000000-0000-0000-0000-000000000001'), -- Ana
  ('00000000-0000-0000-0000-000000000002'); -- Camila

insert into public.administradores (user_id, correo, carnet, es_dueno) values
  ('00000000-0000-0000-0000-0000000000d0', 'duena@test.com', '19990001', true),
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com', '19990002', false),
  ('00000000-0000-0000-0000-0000000000a2', 'exparticipante@test.com', '20230245', false);

-- Cambia de usuario dentro de la transacción, como haría un JWT de Supabase.
create function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  execute 'set local role authenticated';
end $$;

-- ---------- Eventos y fases ----------
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');

select lives_ok(
  $$ insert into public.eventos (id, nombre) values ('11111111-1111-1111-1111-111111111111', 'Enero 2027') $$,
  'un admin crea un evento en Borrador');

select throws_ok(
  $$ insert into public.eventos (nombre, fase) values ('Trampa', 'evaluacion') $$,
  '42501', null, 'nadie crea un evento saltándose Borrador');

select is(
  public.importar_participantes('11111111-1111-1111-1111-111111111111',
    '[{"carnet":"20230418","nombre":"Ana López","grupo":4},
      {"carnet":"20230112","nombre":"Camila Rojas","grupo":4},
      {"carnet":"20230245","nombre":"Mateo Silva","grupo":4}]'::jsonb),
  3, 'importa la lista en una transacción');

select throws_ok(
  $$ update public.eventos set fase = 'evaluacion' where id = '11111111-1111-1111-1111-111111111111' $$,
  'P0001', null, 'no se salta de Borrador a Evaluación');

select lives_ok(
  $$ update public.eventos set fase = 'registro' where id = '11111111-1111-1111-1111-111111111111' $$,
  'Borrador > Registro');

-- ---------- Registro del participante ----------
reset role;
select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana

select is((select count(*)::int from public.participantes), 0,
  'antes de vincularse, Ana no ve ninguna fila de participantes');

select results_eq(
  $$ select nombre, grupo, ya_vinculado from public.vista_previa_carnet('11111111-1111-1111-1111-111111111111', '20230418') $$,
  $$ values ('Ana López'::text, 4, false) $$,
  'vista previa: ¿Eres Ana López, Grupo 4?');

select is(public.vincular_carnet('11111111-1111-1111-1111-111111111111', '20230418'), 'OK', 'Ana se vincula');
select is(public.vincular_carnet('11111111-1111-1111-1111-111111111111', '20230418'), 'OK', 'vincular es idempotente');
select is(public.vincular_carnet('11111111-1111-1111-1111-111111111111', '20230112'), 'CUENTA_YA_VINCULADA',
  'una cuenta de Google no toma dos carnets del mismo evento');
select is(public.vincular_carnet('11111111-1111-1111-1111-111111111111', '99999999'), 'CARNET_NO_ENCONTRADO',
  'carnet que no está en la lista');

reset role;
select pg_temp.como('00000000-0000-0000-0000-000000000002'); -- Camila
select is(public.vincular_carnet('11111111-1111-1111-1111-111111111111', '20230418'), 'CARNET_YA_VINCULADO',
  'nadie toma un carnet ya vinculado');
select is(public.vincular_carnet('11111111-1111-1111-1111-111111111111', '20230112'), 'OK', 'Camila se vincula');

-- ---------- Evaluación ----------
select is(
  public.enviar_evaluacion('11111111-1111-1111-1111-111111111111',
    (select participante_id from public.mis_companeros('11111111-1111-1111-1111-111111111111') where soy_yo),
    8::smallint, 8::smallint, 8::smallint, 8::smallint, 8::smallint,
    repeat('a', 30), repeat('b', 30)),
  'EVENTO_NO_ACEPTA_EVALUACIONES', 'en Registro no se evalúa');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
update public.eventos set fecha_limite = now() + interval '7 days', fase = 'evaluacion'
  where id = '11111111-1111-1111-1111-111111111111';

reset role;
select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana

select is((select numero from public.grupos), 4, 'Ana ve solo su grupo (y no los demás)');

select is(
  (select count(*)::int from public.mis_companeros('11111111-1111-1111-1111-111111111111')), 2,
  'Ana ve solo a los registrados de su grupo (ella y Camila, no Mateo)');

select is(
  public.enviar_evaluacion('11111111-1111-1111-1111-111111111111',
    (select id from public.participantes where carnet = '20230418'), -- su propia fila (autoevaluación)
    9::smallint, 9::smallint, 9::smallint, 9::smallint, 9::smallint,
    'Organicé las reuniones y repartí tareas a tiempo.', 'Puedo delegar más y confiar en el equipo.'),
  'OK', 'autoevaluación permitida');

create temp table camila as
  select participante_id as id from public.mis_companeros('11111111-1111-1111-1111-111111111111') where not soy_yo;

select is(
  public.enviar_evaluacion('11111111-1111-1111-1111-111111111111', (select id from camila),
    8::smallint, 9::smallint, 10::smallint, 7::smallint, 9::smallint,
    'Escucha a todos antes de decidir y organiza con calma.', 'Podría delegar más tareas al resto del grupo.'),
  'OK', 'Ana evalúa a Camila');

select is(
  public.enviar_evaluacion('11111111-1111-1111-1111-111111111111', (select id from camila),
    1::smallint, 1::smallint, 1::smallint, 1::smallint, 1::smallint,
    repeat('x', 30), repeat('y', 30)),
  'YA_ENVIADA', 'el envío es único por persona (RF-11)');

select is(
  public.enviar_evaluacion('11111111-1111-1111-1111-111111111111', (select id from camila),
    8::smallint, 8::smallint, 8::smallint, 8::smallint, 11::smallint, repeat('x', 30), repeat('y', 30)),
  'DATOS_INVALIDOS', 'una nota fuera de 1 a 10 se rechaza (CHECK en la tabla)');

select throws_ok(
  $$ insert into public.evaluaciones (evento_id, evaluador_id, evaluado_id, comunicacion, trabajo_equipo,
       responsabilidad, iniciativa, empatia, fortalezas, mejoras)
     select evento_id, id, id, 10,10,10,10,10, repeat('a',30), repeat('b',30) from public.participantes $$,
  '42501', null, 'nadie inserta evaluaciones directo, solo por la RPC');

-- Sin GRANT de UPDATE ni política: falla antes de tocar nada (ya no es un no-op silencioso).
select throws_ok($$ update public.evaluaciones set comunicacion = 10 $$,
  '42501', null, 'nadie edita evaluaciones directo');
reset role;
select is((select max(comunicacion)::int from public.evaluaciones where comunicacion <> 9), 8,
  'una evaluación enviada no se puede editar (RF-13)');

-- ---------- Anonimato y conflicto de interés ----------
select pg_temp.como('00000000-0000-0000-0000-000000000002'); -- Camila
select is((select count(*)::int from public.evaluaciones), 0,
  'Camila no ve las evaluaciones que recibió (RF-14)');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.evaluaciones), 2, 'el admin ve las evaluaciones del evento');

reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a2');
select is((select count(*)::int from public.participantes), 0,
  'un admin que participó en el evento no ve sus datos (NUEVO-06)');

-- ---------- Reglas de admin ----------
reset role;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select throws_ok(
  $$ insert into public.grupos (evento_id, numero) values ('11111111-1111-1111-1111-111111111111', 5);
     update public.participantes set grupo_id = (select id from public.grupos where numero = 5)
       where carnet = '20230418' $$,
  'P0001', 'GRUPO_BLOQUEADO_POR_ENVIOS', 'no se cambia de grupo a quien ya tiene envíos (RF-22)');

delete from public.eventos where true;
select is((select count(*)::int from public.eventos), 1, 'un admin que no es dueño no puede eliminar eventos');

-- ---------- Sin login ----------
reset role;
set local role anon;
select throws_ok($$ select * from public.eventos $$, '42501', null, 'sin login no se lee nada');

select * from finish();
rollback;
