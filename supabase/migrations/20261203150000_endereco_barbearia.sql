-- Endereço da barbearia exibido na tela de agendamento, editável apenas pelo administrador.

alter table public.configuracao
  add column if not exists endereco text not null
  default 'Rua Assembléia de Deus, 55, Núcleo Rua 3 A, Volta Redonda RJ, 27273-200, Brasil';
