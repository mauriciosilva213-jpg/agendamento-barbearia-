-- Portfólio de cortes exibido na vitrine pública de cada barbearia.
create table if not exists public.portfolio_cortes (
  id text primary key,
  barbearia_id text not null references public.barbearias(id) on delete cascade,
  servico_id text,
  titulo text not null default '',
  imagem_path text not null,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  constraint portfolio_cortes_imagem_preenchida check (char_length(btrim(imagem_path)) > 0)
);

create index if not exists idx_portfolio_cortes_barbearia_ordem
  on public.portfolio_cortes (barbearia_id, ordem, criado_em);

alter table public.portfolio_cortes enable row level security;

grant select, insert, update, delete on table public.portfolio_cortes to service_role;

-- Bucket público para leitura das fotos; uploads só pelo servidor (service_role).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
