-- Ganê · sistema de pedidos por QR Code
-- Rode uma vez no Supabase: SQL Editor → New query → cole tudo → Run.
-- Pode rodar de novo sem problema (não apaga pedidos).

create table if not exists public.gane_pedidos (
  id         text primary key,
  numero     integer not null,
  nome       text not null,
  mesa       text not null default '',
  itens      jsonb not null,
  status     text not null check (status in ('novo', 'pronto', 'entregue', 'cancelado')),
  ativo      boolean not null default true,
  criado_em  bigint not null,
  pronto_em  bigint
);
create index if not exists gane_pedidos_ativos on public.gane_pedidos (numero) where ativo;

create table if not exists public.gane_config (
  chave text primary key,
  valor jsonb not null
);

create sequence if not exists public.gane_seq;

-- Próximo número de pedido (#1, #2, ...), sem repetir mesmo com vários convidados ao mesmo tempo.
create or replace function public.gane_proximo_numero()
returns bigint
language sql
security definer
set search_path = public
as $$ select nextval('public.gane_seq') $$;

-- "Novo evento": numeração volta para #1, fila limpa, pedidos ficam no histórico.
create or replace function public.gane_zerar()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform setval('public.gane_seq', 1, false);
  update public.gane_pedidos set ativo = false where ativo;
  delete from public.gane_config where chave = 'pausado';
end
$$;

-- Segurança: ninguém acessa direto pelo navegador. Só a API do site (chave secreta).
alter table public.gane_pedidos enable row level security;
alter table public.gane_config enable row level security;
revoke all on public.gane_pedidos, public.gane_config from anon, authenticated;
revoke all on sequence public.gane_seq from anon, authenticated;
revoke execute on function public.gane_proximo_numero(), public.gane_zerar() from public, anon, authenticated;
grant execute on function public.gane_proximo_numero(), public.gane_zerar() to service_role;
-- A API do site usa a chave secreta (papel service_role): precisa de acesso às tabelas.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.gane_pedidos, public.gane_config to service_role;
grant usage, select on sequence public.gane_seq to service_role;

notify pgrst, 'reload schema';
