-- Ordem de exibição do catálogo. Sem isso, editar um serviço pode mudar a posição dele na tela.
-- Itens novos entram com 100 e aparecem depois dos iniciais, em ordem alfabética.

alter table servicos add column if not exists ordem integer not null default 100;
alter table profissionais add column if not exists ordem integer not null default 100;

update servicos set ordem = v.ordem
from (values
  ('svc-corte-masculino', 1),
  ('svc-barba', 2),
  ('svc-corte-barba', 3),
  ('svc-sobrancelha', 4),
  ('svc-pigmentacao', 5),
  ('svc-corte-maquina', 6),
  ('svc-pezinho', 7),
  ('svc-reflexo', 8),
  ('svc-nevou-corte', 9),
  ('svc-cafanhaque', 10),
  ('svc-pigmentacao-colorida', 11)
) as v(id, ordem)
where servicos.id = v.id;

update profissionais set ordem = v.ordem
from (values
  ('pro-joao', 1),
  ('pro-carlos', 2),
  ('pro-pedro', 3)
) as v(id, ordem)
where profissionais.id = v.id;
