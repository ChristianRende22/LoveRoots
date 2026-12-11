-- NUEVO-04: aviso a los 6 meses de cerrado un evento.
-- Se guarda CUÁNDO se cerró (no se podía deducir: fecha_limite puede ser anterior al cierre real
-- porque el cierre es manual). El trigger la llena al entrar a 'cerrado' y la borra si se reabre (RF-24).

alter table public.eventos add column cerrado_en timestamptz;

create or replace function public.marcar_cierre_evento() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.fase = 'cerrado' then
    if tg_op = 'INSERT' then
      new.cerrado_en := coalesce(new.cerrado_en, now());
    elsif old.fase is distinct from 'cerrado' then
      new.cerrado_en := now();
    end if;
  else
    new.cerrado_en := null;
  end if;
  return new;
end;
$$;

create trigger eventos_marcar_cierre
  before insert or update of fase on public.eventos
  for each row execute function public.marcar_cierre_evento();

-- Eventos que ya estaban cerrados: no se sabe cuándo, se aproxima con su fecha límite.
update public.eventos
   set cerrado_en = coalesce(fecha_limite, creado_en)
 where fase = 'cerrado' and cerrado_en is null;
