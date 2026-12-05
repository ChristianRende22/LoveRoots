-- =====================================================================
-- Datos de DEMO para desarrollo local. Se cargan solos con
--   npx supabase start        (la primera vez)
--   npx supabase db reset     (borra todo y vuelve a cargar)
-- NUNCA se aplican a la nube: `supabase db push` solo sube migraciones.
--
-- Cuentas (contraseña de todas: loveroots123), entrar en /login con "Entrar (solo desarrollo)":
--   dueno@loveroots.test   Dueño   (ve Administradores, puede eliminar)
--   admin@loveroots.test   Admin
--   ana@loveroots.test     Participante YA vinculada (Grupo 1)
--   luis@loveroots.test    Participante SIN vincular: prueba el flujo con el carnet 20230112
--   mateo@, sofia@, diego@, lucia@, valentina@, carlos@, elena@, andres@loveroots.test
--                          Participantes del evento CERRADO "Ingreso Demo 2026" (con evaluaciones):
--                          sirven para ver Completitud, Resultados, Ranking y CSV con datos.
-- =====================================================================

-- Usuarios de Auth con contraseña. Las columnas de tokens van en '' (no NULL):
-- GoTrue falla al leer NULL en ellas.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('loveroots123', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', u.nombre), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-8000-000000000001'::uuid, 'dueno@loveroots.test', 'Christian (Dueño demo)'),
  ('00000000-0000-4000-8000-000000000002'::uuid, 'admin@loveroots.test', 'Alisson (Admin demo)'),
  ('00000000-0000-4000-8000-000000000003'::uuid, 'ana@loveroots.test',   'Ana López'),
  ('00000000-0000-4000-8000-000000000004'::uuid, 'luis@loveroots.test',  'Luis Méndez'),
  ('00000000-0000-4000-8000-000000000011'::uuid, 'mateo@loveroots.test',     'Mateo Rivas'),
  ('00000000-0000-4000-8000-000000000012'::uuid, 'sofia@loveroots.test',     'Sofía Castillo'),
  ('00000000-0000-4000-8000-000000000013'::uuid, 'diego@loveroots.test',     'Diego Alvarado'),
  ('00000000-0000-4000-8000-000000000014'::uuid, 'lucia@loveroots.test',     'Lucía Romero'),
  ('00000000-0000-4000-8000-000000000015'::uuid, 'valentina@loveroots.test', 'Valentina Ortiz'),
  ('00000000-0000-4000-8000-000000000016'::uuid, 'carlos@loveroots.test',    'Carlos Menjívar'),
  ('00000000-0000-4000-8000-000000000017'::uuid, 'elena@loveroots.test',     'Elena Guzmán'),
  ('00000000-0000-4000-8000-000000000018'::uuid, 'andres@loveroots.test',    'Andrés Flores')
) as u (id, email, nombre);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.email like '%@loveroots.test';

-- Dueño y admin (el admin entra por correo; registrar_ingreso_admin enlaza su cuenta al entrar).
insert into public.administradores (correo, carnet, es_dueno, user_id, nombre) values
  ('dueno@loveroots.test', '20200001', true, '00000000-0000-4000-8000-000000000001', 'Christian (Dueño demo)'),
  ('admin@loveroots.test', '20200002', false, null, null);

-- Evento en Registro, con fecha límite en 7 días.
insert into public.eventos (id, nombre, descripcion, fase, fecha_limite) values
  ('10000000-0000-4000-8000-000000000001', 'Reclutamiento Demo 2027',
   'Evento de prueba para desarrollo local.', 'registro', now() + interval '7 days');

insert into public.grupos (id, evento_id, numero) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 1),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 2),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 3);

insert into public.participantes (evento_id, grupo_id, carnet, nombre, user_id, vinculado_en, aviso_aceptado_en)
select '10000000-0000-4000-8000-000000000001', ('20000000-0000-4000-8000-00000000000' || p.grupo)::uuid,
       p.carnet, p.nombre, p.user_id, case when p.user_id is not null then now() end,
       case when p.user_id is not null then now() end
from (values
  (1, '20230418', 'Ana López',        '00000000-0000-4000-8000-000000000003'::uuid),
  (1, '20230112', 'Luis Méndez',      null),
  (1, '20230245', 'Mateo Silva',      null),
  (1, '20230509', 'Carlos Pérez',     null),
  (2, '20220891', 'Sebastián Mora',   null),
  (2, '20230774', 'Paula Navarro',    null),
  (2, '20230333', 'Valentina Cruz',   null),
  (3, '20230601', 'Diego Paredes',    null),
  (3, '20230602', 'Lucía Herrera',    null),
  (3, '20230603', 'José Peña',        null)
) as p (grupo, carnet, nombre, user_id);

-- ---------------------------------------------------------------------
-- Evento CERRADO con evaluaciones, para ver Resultados/Ranking/CSV con datos.
-- Se inserta directo en 'cerrado' (el trigger de fases solo valida UPDATE).
-- 2 grupos de 4. Grupo 1 completo (16 de 16); en el grupo 2 Andrés no envió
-- nada y Elena no se autoevaluó, para que Completitud muestre pendientes.
-- ---------------------------------------------------------------------
insert into public.eventos (id, nombre, descripcion, fase, fecha_limite) values
  ('10000000-0000-4000-8000-000000000002', 'Ingreso Demo 2026',
   'Evento ya cerrado con evaluaciones de ejemplo.', 'cerrado', now() - interval '30 days');

insert into public.grupos (id, evento_id, numero) values
  ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000002', 1),
  ('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000002', 2);

insert into public.participantes (id, evento_id, grupo_id, carnet, nombre, user_id, vinculado_en, aviso_aceptado_en)
select ('30000000-0000-4000-8000-0000000000' || p.n)::uuid, '10000000-0000-4000-8000-000000000002',
       ('20000000-0000-4000-8000-00000000001' || p.grupo)::uuid, p.carnet, p.nombre,
       ('00000000-0000-4000-8000-0000000000' || p.n)::uuid, now() - interval '40 days', now() - interval '40 days'
from (values
  ('11', 1, '20220011', 'Mateo Rivas'),
  ('12', 1, '20220012', 'Sofía Castillo'),
  ('13', 1, '20220013', 'Diego Alvarado'),
  ('14', 1, '20220014', 'Lucía Romero'),
  ('15', 2, '20220015', 'Valentina Ortiz'),
  ('16', 2, '20220016', 'Carlos Menjívar'),
  ('17', 2, '20220017', 'Elena Guzmán'),
  ('18', 2, '20220018', 'Andrés Flores')
) as p (n, grupo, carnet, nombre);

-- Notas pseudoaleatorias pero FIJAS (hashtext es determinista): cada reset da lo mismo.
insert into public.evaluaciones (
  evento_id, evaluador_id, evaluado_id,
  comunicacion, trabajo_equipo, responsabilidad, iniciativa, empatia,
  fortalezas, mejoras, enviado_en
)
select '10000000-0000-4000-8000-000000000002', de.id, a.id,
       5 + abs(hashtext(de.id::text || a.id::text || 'c')) % 6,
       5 + abs(hashtext(de.id::text || a.id::text || 't')) % 6,
       5 + abs(hashtext(de.id::text || a.id::text || 'r')) % 6,
       5 + abs(hashtext(de.id::text || a.id::text || 'i')) % 6,
       5 + abs(hashtext(de.id::text || a.id::text || 'e')) % 6,
       case when de.id = a.id
         then 'Me considero constante y ordenado con las tareas que me asignan en el grupo.'
         else a.nombre || ' escucha a todos y organiza bien el trabajo cuando hay presión.' end,
       case when de.id = a.id
         then 'Quiero participar más en las discusiones y proponer ideas desde el inicio.'
         else 'Podría delegar más y avisar antes cuando no va a llegar a una entrega.' end,
       now() - interval '35 days' + (abs(hashtext(de.id::text || a.id::text)) % 72) * interval '1 hour'
from public.participantes de
join public.participantes a on a.grupo_id = de.grupo_id
where de.evento_id = '10000000-0000-4000-8000-000000000002'
  and de.nombre <> 'Andrés Flores'
  and not (de.nombre = 'Elena Guzmán' and a.nombre = 'Elena Guzmán');
