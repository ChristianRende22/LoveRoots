-- Tests pgTAP: entrega de PDF por grupo y líder elegido por el grupo (NUEVO-09).
-- Se corren con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(25);

delete from public.eventos where true;
delete from public.administradores where true;
delete from auth.users where true;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-0000000000a1'), -- admin
  ('00000000-0000-0000-0000-000000000001'), -- Ana (grupo 1)
  ('00000000-0000-0000-0000-000000000002'), -- Beto (grupo 1)
  ('00000000-0000-0000-0000-000000000004'), -- Dani (grupo 2)
  ('00000000-0000-0000-0000-000000000005'); -- Eva (grupo 1, sin vincular: sin user_id)
insert into public.administradores (user_id, correo, carnet, es_dueno) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.com', '19990002', true);

insert into public.eventos (id, nombre, fase, fecha_limite_pdf) values
  ('e0000000-0000-0000-0000-000000000001', 'Enero', 'registro', now() + interval '3 days'),
  ('e0000000-0000-0000-0000-000000000002', 'Sin fecha', 'registro', null),
  ('e0000000-0000-0000-0000-000000000003', 'Vencido', 'registro', now() - interval '1 hour');

insert into public.grupos (id, evento_id, numero) values
  ('91000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 1),
  ('91000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 2),
  ('91000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000002', 1),
  ('91000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000003', 1);

insert into public.participantes (id, evento_id, grupo_id, carnet, nombre, user_id) values
  ('b1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230001', 'Ana',  '00000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230002', 'Beto', '00000000-0000-0000-0000-000000000002'),
  ('b1000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000002', '20230004', 'Dani', '00000000-0000-0000-0000-000000000004'),
  ('b1000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '20230005', 'Eva',  null),
  -- Mismo usuario (Ana) en otros dos eventos: uno sin fecha de PDF y uno con la fecha vencida.
  ('b2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', '91000000-0000-0000-0000-000000000003', '20230001', 'Ana',  '00000000-0000-0000-0000-000000000001'),
  ('b3000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000003', '91000000-0000-0000-0000-000000000004', '20230001', 'Ana',  '00000000-0000-0000-0000-000000000001');
update public.grupos set lider_id = 'b2000000-0000-0000-0000-000000000001' where id = '91000000-0000-0000-0000-000000000003';
update public.grupos set lider_id = 'b3000000-0000-0000-0000-000000000001' where id = '91000000-0000-0000-0000-000000000004';

create function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  execute 'set local role authenticated';
end $$;

-- ---------- Bucket ----------
select is((select public from storage.buckets where id = 'entregas'), false, 'el bucket es privado');
select is((select file_size_limit from storage.buckets where id = 'entregas'), 10485760::bigint, 'límite de 10 MB en el bucket');
select is((select allowed_mime_types from storage.buckets where id = 'entregas'), array['application/pdf'], 'solo application/pdf');

-- ---------- Líder elegido por el grupo ----------
select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana
select lives_ok($$ select public.reclamar_liderazgo('e0000000-0000-0000-0000-000000000001') $$, 'Ana reclama el liderazgo');
select is((select lider_id from public.grupos where id = '91000000-0000-0000-0000-000000000001'),
  'b1000000-0000-0000-0000-000000000001'::uuid, 'Ana queda como líder del grupo 1');

select pg_temp.como('00000000-0000-0000-0000-000000000002'); -- Beto
select throws_ok($$ select public.reclamar_liderazgo('e0000000-0000-0000-0000-000000000001') $$,
  'P0001', 'YA_HAY_LIDER', 'Beto no puede reclamar: ya hay líder');
select throws_ok($$ select public.ceder_liderazgo('e0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000002') $$,
  'P0001', 'NO_ES_LIDER', 'quien no es líder no puede ceder');

select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana
select throws_ok($$ select public.ceder_liderazgo('e0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000004') $$,
  'P0001', 'DESTINO_INVALIDO', 'no se cede a alguien de otro grupo');
select throws_ok($$ select public.ceder_liderazgo('e0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000005') $$,
  'P0001', 'DESTINO_INVALIDO', 'no se cede a alguien que aún no vinculó su cuenta');
select throws_ok($$ select public.ceder_liderazgo('e0000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001') $$,
  'P0001', 'DESTINO_INVALIDO', 'no se cede a uno mismo');

-- ---------- Registrar entrega (como líder, con archivo ya en el bucket) ----------
reset role;
insert into storage.objects (bucket_id, name, metadata) values
  ('entregas', 'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000001.pdf', '{"size": 2048}'),
  ('entregas', 'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000002.pdf', '{"size": 4096}'),
  ('entregas', 'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000002/a0000000-0000-0000-0000-000000000003.pdf', '{"size": 1000}'),
  ('entregas', 'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000009.pdf', '{"size": 99999999}');

select pg_temp.como('00000000-0000-0000-0000-000000000002'); -- Beto, no líder
select throws_ok($$ select public.registrar_entrega('e0000000-0000-0000-0000-000000000001',
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000001.pdf', 'x.pdf') $$,
  'P0001', 'NO_ES_LIDER', 'un integrante que no es líder no puede entregar');

select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana
select throws_ok($$ select public.registrar_entrega('e0000000-0000-0000-0000-000000000001',
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000002/a0000000-0000-0000-0000-000000000003.pdf', 'x.pdf') $$,
  'P0001', 'RUTA_INVALIDA', 'no se registra un archivo de la carpeta de otro grupo');
select throws_ok($$ select public.registrar_entrega('e0000000-0000-0000-0000-000000000001',
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000009.pdf', 'x.pdf') $$,
  'P0001', 'ARCHIVO_INVALIDO', 'se rechaza un objeto de más de 10 MB');
select throws_ok($$ select public.registrar_entrega('e0000000-0000-0000-0000-000000000001',
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-0000000000ff.pdf', 'x.pdf') $$,
  'P0001', 'ARCHIVO_NO_ENCONTRADO', 'se rechaza una ruta que no existe en el bucket');

select is(public.registrar_entrega('e0000000-0000-0000-0000-000000000001',
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000001.pdf', 'plan.pdf'),
  null, 'la primera entrega no tiene archivo anterior');
select is(public.registrar_entrega('e0000000-0000-0000-0000-000000000001',
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000002.pdf', 'plan-v2.pdf'),
  'e0000000-0000-0000-0000-000000000001/91000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000001.pdf',
  'al reemplazar devuelve la ruta anterior para borrarla');

reset role;
select is((select count(*) from public.entregas_grupo where grupo_id = '91000000-0000-0000-0000-000000000001' and vigente), 1::bigint,
  'queda un solo PDF vigente');
select is((select count(*) from public.entregas_grupo where grupo_id = '91000000-0000-0000-0000-000000000001'), 2::bigint,
  'el historial conserva las dos versiones');
select is((select tamano_bytes from public.entregas_grupo where grupo_id = '91000000-0000-0000-0000-000000000001' and vigente), 4096,
  'el tamaño sale del bucket, no del cliente');

-- ---------- Cierre: sin fecha, vencida, fuera de Registro ----------
select pg_temp.como('00000000-0000-0000-0000-000000000001'); -- Ana (líder de su grupo en los otros dos eventos)
select throws_ok($$ select public.registrar_entrega('e0000000-0000-0000-0000-000000000002',
  'e0000000-0000-0000-0000-000000000002/91000000-0000-0000-0000-000000000003/a0000000-0000-0000-0000-000000000001.pdf', 'x.pdf') $$,
  'P0001', 'ENTREGA_CERRADA', 'sin fecha límite del PDF no se pide entrega');
select throws_ok($$ select public.registrar_entrega('e0000000-0000-0000-0000-000000000003',
  'e0000000-0000-0000-0000-000000000003/91000000-0000-0000-0000-000000000004/a0000000-0000-0000-0000-000000000001.pdf', 'x.pdf') $$,
  'P0001', 'ENTREGA_CERRADA', 'después de la fecha límite no se acepta');

-- ---------- Lectura aislada por grupo ----------
select is((select count(*) from public.entregas_grupo), 2::bigint, 'Ana ve las entregas de su grupo');
select pg_temp.como('00000000-0000-0000-0000-000000000004'); -- Dani, otro grupo
select is((select count(*) from public.entregas_grupo), 0::bigint, 'Dani no ve entregas de otro grupo');
select is((select count(*) from storage.objects where bucket_id = 'entregas' and name like '%/91000000-0000-0000-0000-000000000001/%'),
  0::bigint, 'Dani no ve archivos de otro grupo');
select pg_temp.como('00000000-0000-0000-0000-000000000002'); -- Beto, mismo grupo que Ana
select is((select count(*) from storage.objects where bucket_id = 'entregas' and name like '%/91000000-0000-0000-0000-000000000001/%'),
  3::bigint, 'Beto sí ve los archivos de su grupo');

select * from finish();
rollback;
