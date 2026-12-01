-- Telefone de contato exibido na tela inicial, editável apenas pelo administrador.

alter table configuracao
  add column if not exists telefone_contato text not null default '+55 24 99841-9361';
