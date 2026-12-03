-- Seed LOCAL e idempotente do tenant fictício romulo-barber.
-- Não entra no db reset: supabase/config.jsonc só carrega ./seed.sql.
--
-- Destino permitido: o Postgres do container Docker
-- supabase_db_PRD_Agendamento_Barbearia, publicado no host em 127.0.0.1:54322.
-- Não executar contra outro host, outro container ou projeto remoto.
-- Não altera a barbearia joao-guilherme.
--
-- Login de teste, somente desta cópia local:
--   e-mail: dono@romulo-barber.test
--   senha:  romulo-demo-local
-- Telefone de contato fictício: +55 11 90000-0000

begin;

insert into public.barbearias (
  id,
  slug,
  nome,
  subtitulo,
  logo_url,
  ficticia,
  notificacoes_ativas,
  ativa
)
values (
  'romulo-barber',
  'romulo-barber',
  'Rômulo Barber (Demo)',
  'Rômulo · Barber (Demo)',
  null,
  true,
  false,
  true
)
on conflict (id) do update
set
  slug = excluded.slug,
  nome = excluded.nome,
  subtitulo = excluded.subtitulo,
  logo_url = excluded.logo_url,
  ficticia = excluded.ficticia,
  notificacoes_ativas = excluded.notificacoes_ativas,
  ativa = excluded.ativa;

insert into public.servicos (
  barbearia_id,
  id,
  nome,
  duracao_minutos,
  preco,
  ativo,
  ordem
)
values
  ('romulo-barber', 'svc-romulo-corte', 'Corte Masculino Demo', 30, 40.00, true, 1),
  ('romulo-barber', 'svc-romulo-barba', 'Barba Demo', 30, 25.00, true, 2),
  ('romulo-barber', 'svc-romulo-combo', 'Corte + Barba Demo', 60, 60.00, true, 3)
on conflict (barbearia_id, id) do update
set
  nome = excluded.nome,
  duracao_minutos = excluded.duracao_minutos,
  preco = excluded.preco,
  ativo = excluded.ativo,
  ordem = excluded.ordem;

insert into public.profissionais (
  barbearia_id,
  id,
  nome,
  ativo,
  ordem
)
values
  ('romulo-barber', 'pro-romulo', 'Rômulo Demo', true, 1),
  ('romulo-barber', 'pro-andre', 'André Demo', true, 2)
on conflict (barbearia_id, id) do update
set
  nome = excluded.nome,
  ativo = excluded.ativo,
  ordem = excluded.ordem;

insert into public.configuracao (
  barbearia_id,
  senha_admin,
  intervalo_minutos,
  telefone_contato
)
values (
  'romulo-barber',
  null,
  30,
  '+55 11 90000-0000'
)
on conflict (barbearia_id) do update
set
  senha_admin = excluded.senha_admin,
  intervalo_minutos = excluded.intervalo_minutos,
  telefone_contato = excluded.telefone_contato;

insert into public.expediente (
  barbearia_id,
  dia,
  aberto,
  inicio,
  fim
)
values
  ('romulo-barber', 'segunda', true, '10:00', '18:00'),
  ('romulo-barber', 'terca', true, '10:00', '18:00'),
  ('romulo-barber', 'quarta', true, '10:00', '18:00'),
  ('romulo-barber', 'quinta', true, '10:00', '18:00'),
  ('romulo-barber', 'sexta', true, '10:00', '18:00'),
  ('romulo-barber', 'sabado', true, '10:00', '14:00'),
  ('romulo-barber', 'domingo', false, null, null)
on conflict (barbearia_id, dia) do update
set
  aberto = excluded.aberto,
  inicio = excluded.inicio,
  fim = excluded.fim;

insert into public.usuarios_admin (
  barbearia_id,
  email,
  nome,
  senha_hash,
  papel,
  ativo
)
select
  'romulo-barber',
  'dono@romulo-barber.test',
  'Dono Demo',
  'scrypt$16384$8$1$3cd73f075572c9631672aa7eeaa37ed6$f9d490cc6c1f01f9c1941dc4de81a30f43bc5bc83b733a02c8cb6f9cd9c14722d099b246ba80a2773bc3bf205c9bc7f862e28d620c30dd673e6be9fcc53c7236',
  'dono',
  true
where not exists (
  select 1
  from public.usuarios_admin
  where barbearia_id = 'romulo-barber'
    and lower(btrim(email)) = 'dono@romulo-barber.test'
);

update public.usuarios_admin
set
  nome = 'Dono Demo',
  senha_hash = 'scrypt$16384$8$1$3cd73f075572c9631672aa7eeaa37ed6$f9d490cc6c1f01f9c1941dc4de81a30f43bc5bc83b733a02c8cb6f9cd9c14722d099b246ba80a2773bc3bf205c9bc7f862e28d620c30dd673e6be9fcc53c7236',
  papel = 'dono',
  ativo = true
where barbearia_id = 'romulo-barber'
  and lower(btrim(email)) = 'dono@romulo-barber.test';

do $$
declare
  barbearia_ok boolean;
  servicos_n integer;
  profissionais_n integer;
  expediente_n integer;
  configuracao_n integer;
  admin_n integer;
begin
  select ficticia is true and notificacoes_ativas is false and ativa is true
    into barbearia_ok
  from public.barbearias
  where id = 'romulo-barber'
    and slug = 'romulo-barber';

  if barbearia_ok is not true then
    raise exception 'romulo-barber precisa permanecer fictícia, ativa e sem notificações.';
  end if;

  if not exists (
    select 1 from public.barbearias where id = 'joao-guilherme'
  ) then
    raise exception 'joao-guilherme precisa continuar presente.';
  end if;

  select count(*) into servicos_n
  from public.servicos
  where barbearia_id = 'romulo-barber'
    and id in ('svc-romulo-corte', 'svc-romulo-barba', 'svc-romulo-combo');

  select count(*) into profissionais_n
  from public.profissionais
  where barbearia_id = 'romulo-barber'
    and id in ('pro-romulo', 'pro-andre');

  select count(*) into expediente_n
  from public.expediente
  where barbearia_id = 'romulo-barber';

  select count(*) into configuracao_n
  from public.configuracao
  where barbearia_id = 'romulo-barber'
    and telefone_contato = '+55 11 90000-0000'
    and intervalo_minutos = 30;

  select count(*) into admin_n
  from public.usuarios_admin
  where barbearia_id = 'romulo-barber'
    and lower(btrim(email)) = 'dono@romulo-barber.test'
    and papel = 'dono'
    and ativo is true;

  if servicos_n <> 3
    or profissionais_n <> 2
    or expediente_n <> 7
    or configuracao_n <> 1
    or admin_n <> 1
  then
    raise exception
      'Seed incompleto para romulo-barber (servicos=%, profissionais=%, expediente=%, configuracao=%, admin=%).',
      servicos_n, profissionais_n, expediente_n, configuracao_n, admin_n;
  end if;
end $$;

commit;
