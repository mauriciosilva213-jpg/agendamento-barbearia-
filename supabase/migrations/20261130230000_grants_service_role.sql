-- O servidor da aplicação usa a chave secret (papel service_role) para ler e gravar.
-- Nas tabelas criadas pela migration inicial, o service_role ficou sem SELECT/INSERT/UPDATE,
-- então todas as consultas falhavam com "permission denied". Concedemos explicitamente.
-- RLS continua ativo: service_role ignora RLS por padrão, e anon/authenticated não mudam.

grant select, insert, update, delete on table servicos to service_role;
grant select, insert, update, delete on table profissionais to service_role;
grant select, insert, update, delete on table configuracao to service_role;
grant select, insert, update, delete on table expediente to service_role;
grant select, insert, update, delete on table agendamentos to service_role;
