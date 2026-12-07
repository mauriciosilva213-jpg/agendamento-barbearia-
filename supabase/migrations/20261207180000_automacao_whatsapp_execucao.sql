-- Log do último disparo dos crons de WhatsApp (lembretes e convites de retorno)
create table if not exists public.automacao_whatsapp_execucao (
  tipo text primary key,
  executado_em timestamptz not null,
  resumo jsonb not null default '{}'::jsonb,
  constraint automacao_whatsapp_tipo_valido check (
    tipo in ('lembretes', 'convites-retorno')
  )
);

grant select, insert, update, delete on table public.automacao_whatsapp_execucao to service_role;
