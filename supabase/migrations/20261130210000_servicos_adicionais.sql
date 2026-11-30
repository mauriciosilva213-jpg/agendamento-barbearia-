insert into servicos (id, nome, duracao_minutos, preco, ativo) values
  ('svc-corte-maquina', 'Corte com Máquina', 30, 35, true),
  ('svc-pezinho', 'Pezinho', 15, 15, true),
  ('svc-reflexo', 'Reflexo', 60, 90, true),
  ('svc-nevou-corte', 'Nevou + Corte', 90, 120, true),
  ('svc-cafanhaque', 'Cafanhaque', 30, 25, true),
  ('svc-pigmentacao-colorida', 'Pigmentação Colorida', 45, 80, true)
on conflict (id) do nothing;
