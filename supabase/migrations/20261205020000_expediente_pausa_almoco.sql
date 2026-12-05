-- Pausa para almoço no expediente. O intervalo é opcional e vale por dia.
-- A agenda deixa de oferecer horários que cruzam pausa_inicio/pausa_fim.

alter table public.expediente
  add column if not exists pausa_inicio time,
  add column if not exists pausa_fim time;

alter table public.expediente
  drop constraint if exists expediente_pausa_valida;

alter table public.expediente
  add constraint expediente_pausa_valida check (
    (pausa_inicio is null and pausa_fim is null)
    or (
      pausa_inicio is not null
      and pausa_fim is not null
      and pausa_inicio < pausa_fim
    )
  );
