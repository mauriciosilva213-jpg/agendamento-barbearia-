-- Onboarding transacional de novas barbearias (ARQUIVO LOCAL - NÃO APLICAR SEM REVISÃO E BACKUP).
-- Cria barbearia, configuração, expediente, catálogo inicial e primeiro usuário administrador
-- em uma única transação, garantindo:
--   * ficticia = false
--   * notificacoes_ativas = false (nunca dispara lembretes automaticamente)
--   * ativa = true
--   * nenhum dado herdado de demonstração ou da barbearia padrão.

begin;

create or replace function public.criar_barbearia_onboarding(
  p_slug text,
  p_nome text,
  p_subtitulo text,
  p_logo_url text,
  p_telefone_contato text,
  p_endereco text,
  p_intervalo_minutos integer,
  p_expediente jsonb,
  p_servicos jsonb,
  p_profissionais jsonb,
  p_admin_email text,
  p_admin_nome text,
  p_admin_senha_hash text
)
returns table (
  id text,
  slug text,
  nome text,
  subtitulo text,
  logo_url text,
  ficticia boolean,
  notificacoes_ativas boolean,
  ativa boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := lower(btrim(p_slug));
  v_email text := lower(btrim(p_admin_email));
begin
  if v_slug !~ '^[a-z0-9-]+$' or char_length(v_slug) < 3 or char_length(v_slug) > 60 then
    raise exception 'Slug inválido.' using errcode = '22023';
  end if;

  if exists (select 1 from public.barbearias b where b.id = v_slug or b.slug = v_slug) then
    raise exception 'Já existe uma barbearia cadastrada com este slug.' using errcode = '23505';
  end if;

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
    v_slug,
    v_slug,
    btrim(p_nome),
    btrim(p_subtitulo),
    nullif(btrim(coalesce(p_logo_url, '')), ''),
    false,
    false,
    true
  );

  insert into public.configuracao (
    barbearia_id,
    senha_admin,
    intervalo_minutos,
    telefone_contato,
    endereco
  )
  values (
    v_slug,
    null,
    coalesce(p_intervalo_minutos, 30),
    btrim(p_telefone_contato),
    btrim(p_endereco)
  );

  insert into public.expediente (
    barbearia_id,
    dia,
    aberto,
    inicio,
    fim
  )
  select
    v_slug,
    (item->>'dia')::dia_semana,
    (item->>'aberto')::boolean,
    nullif(item->>'inicio', '')::time,
    nullif(item->>'fim', '')::time
  from jsonb_array_elements(p_expediente) as item;

  insert into public.servicos (
    barbearia_id,
    id,
    nome,
    duracao_minutos,
    preco,
    ativo,
    ordem
  )
  select
    v_slug,
    btrim(item->>'id'),
    btrim(item->>'nome'),
    (item->>'duracaoMinutos')::integer,
    (item->>'preco')::numeric(10, 2),
    coalesce((item->>'ativo')::boolean, true),
    ordinality::integer
  from jsonb_array_elements(p_servicos) with ordinality as t(item, ordinality);

  insert into public.profissionais (
    barbearia_id,
    id,
    nome,
    ativo,
    ordem
  )
  select
    v_slug,
    btrim(item->>'id'),
    btrim(item->>'nome'),
    coalesce((item->>'ativo')::boolean, true),
    ordinality::integer
  from jsonb_array_elements(p_profissionais) with ordinality as t(item, ordinality);

  insert into public.usuarios_admin (
    barbearia_id,
    email,
    nome,
    senha_hash,
    papel,
    ativo
  )
  values (
    v_slug,
    v_email,
    btrim(p_admin_nome),
    btrim(p_admin_senha_hash),
    'dono',
    true
  );

  return query
  select
    b.id,
    b.slug,
    b.nome,
    b.subtitulo,
    b.logo_url,
    b.ficticia,
    b.notificacoes_ativas,
    b.ativa
  from public.barbearias b
  where b.id = v_slug;
end;
$$;

revoke all on function public.criar_barbearia_onboarding(
  text, text, text, text, text, text, integer, jsonb, jsonb, jsonb, text, text, text
) from public, anon, authenticated;

grant execute on function public.criar_barbearia_onboarding(
  text, text, text, text, text, text, integer, jsonb, jsonb, jsonb, text, text, text
) to service_role;

commit;
