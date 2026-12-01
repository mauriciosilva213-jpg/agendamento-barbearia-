-- Permite excluir profissionais que não tenham agendamentos vinculados.
-- A chave estrangeira em agendamentos(profissional_id) continua protegendo o histórico.

drop trigger if exists profissionais_sem_exclusao on profissionais;
