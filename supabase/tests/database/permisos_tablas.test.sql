-- Tests pgTAP de la migración 3: GRANTs de tabla para `authenticated` (y nada para `anon`).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(10);

select ok(has_table_privilege('authenticated', 'public.participantes', 'select'),
  'authenticated puede leer participantes');
select ok(has_table_privilege('authenticated', 'public.eventos', 'select, insert, update, delete'),
  'authenticated puede leer y escribir eventos (RLS decide quién)');
select ok(has_table_privilege('authenticated', 'public.administradores', 'select, insert, delete'),
  'authenticated puede leer y gestionar administradores (RLS decide quién)');
select ok(has_table_privilege('authenticated', 'public.grupos', 'select'),
  'authenticated puede leer grupos');
select ok(has_table_privilege('authenticated', 'public.evaluaciones', 'select'),
  'authenticated puede leer evaluaciones');
select ok(not has_table_privilege('authenticated', 'public.evaluaciones', 'insert'),
  'las evaluaciones solo se escriben por función');
select ok(has_table_privilege('authenticated', 'public.historial_acciones', 'select, insert'),
  'authenticated puede agregar a la bitácora');
select ok(not has_table_privilege('authenticated', 'public.historial_acciones', 'update'),
  'la bitácora no se edita');
select ok(not has_table_privilege('anon', 'public.participantes', 'select'),
  'anon no lee participantes');
select ok(not has_table_privilege('anon', 'public.eventos', 'select'),
  'anon no lee eventos');

select * from finish();
rollback;
