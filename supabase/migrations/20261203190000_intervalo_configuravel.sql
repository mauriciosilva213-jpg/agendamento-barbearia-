-- Flexibiliza o intervalo de agenda na tabela public.configuracao de fixo 30 min
-- para 10 a 120 minutos, alinhado à validação do onboarding em services/onboarding.ts.

begin;

alter table public.configuracao
  drop constraint if exists configuracao_intervalo_mvp;

alter table public.configuracao
  add constraint configuracao_intervalo_valido
  check (intervalo_minutos between 10 and 120);

commit;
