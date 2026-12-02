-- Controle de envio de lembrete automático de agendamento via WhatsApp
alter table public.agendamentos
  add column if not exists lembrete_enviado_em timestamptz;

create index if not exists agendamentos_lembrete_pendente_idx
  on public.agendamentos (status, data)
  where lembrete_enviado_em is null;
