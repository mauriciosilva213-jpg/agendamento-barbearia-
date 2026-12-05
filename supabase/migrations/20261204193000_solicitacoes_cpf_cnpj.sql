begin;

alter table public.solicitacoes_cadastro
  add column if not exists cpf_cnpj text;

alter table public.solicitacoes_cadastro
  drop constraint if exists solicitacoes_cadastro_cpf_cnpj_formato;

alter table public.solicitacoes_cadastro
  add constraint solicitacoes_cadastro_cpf_cnpj_formato
  check (cpf_cnpj is null or cpf_cnpj ~ '^[0-9]{11}$|^[0-9]{14}$');

commit;
