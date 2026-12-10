-- Tests pgTAP: marca de cierre del evento (NUEVO-04, aviso de 6 meses).
-- Se corren con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(7);

delete from public.eventos where true;

insert into public.eventos (id, nombre, fase, fecha_limite) values
  ('e0000000-0000-0000-0000-000000000001', 'Nace borrador', 'borrador', null),
  ('e0000000-0000-0000-0000-000000000002', 'Nace cerrado',  'cerrado',  now() - interval '1 day');

select is((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000001'),
  null, 'un evento en borrador no tiene cerrado_en');
select isnt((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000002'),
  null, 'un evento que nace cerrado recibe cerrado_en');

-- Recorre las fases del primer evento.
update public.eventos set fase = 'registro' where id = 'e0000000-0000-0000-0000-000000000001';
update public.eventos set fecha_limite = now() + interval '5 days', fase = 'evaluacion'
  where id = 'e0000000-0000-0000-0000-000000000001';
select is((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000001'),
  null, 'en Evaluación sigue sin cerrado_en');

update public.eventos set fase = 'cerrado' where id = 'e0000000-0000-0000-0000-000000000001';
select isnt((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000001'),
  null, 'al cerrar se guarda cerrado_en');
select ok((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000001')
  between now() - interval '1 minute' and now() + interval '1 minute', 'cerrado_en es ahora');

-- Editar otra columna no mueve la marca.
update public.eventos set cerrado_en = now() - interval '7 months'
  where id = 'e0000000-0000-0000-0000-000000000001';
update public.eventos set nombre = 'Renombrado' where id = 'e0000000-0000-0000-0000-000000000001';
select ok((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000001')
  < now() - interval '6 months', 'editar el nombre no reinicia cerrado_en');

-- Reabrir (RF-24) borra la marca.
update public.eventos set fase = 'evaluacion' where id = 'e0000000-0000-0000-0000-000000000001';
select is((select cerrado_en from public.eventos where id = 'e0000000-0000-0000-0000-000000000001'),
  null, 'al reabrir el evento se borra cerrado_en');

select * from finish();
rollback;
