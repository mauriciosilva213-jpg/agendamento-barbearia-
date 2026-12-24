-- Chave Pix de cada profissional para repasse assistido de comissões (QR Code / Copia e Cola)

create table if not exists public.profissionais_pix (
  barbearia_id text not null references public.barbearias(id) on delete cascade,
  profissional_id text not null,
  chave_pix text not null,
  atualizado_em timestamptz not null default now(),
  primary key (barbearia_id, profissional_id),
  constraint profissionais_pix_chave_preenchida check (char_length(btrim(chave_pix)) > 0)
);

alter table public.profissionais_pix enable row level security;

grant select, insert, update, delete on table public.profissionais_pix to service_role;
