-- Ganê · migração 02: eventos, código de 3 letras e WhatsApp do convidado.
-- Rode uma vez no Supabase: SQL Editor → New query → cole tudo → Run.

alter table public.gane_pedidos add column if not exists evento   text not null default 'padrao';
alter table public.gane_pedidos add column if not exists codigo   text;
alter table public.gane_pedidos add column if not exists telefone text not null default '';
alter table public.gane_pedidos add column if not exists avisado_whats boolean not null default false;
alter table public.gane_pedidos alter column numero drop not null;

-- O mesmo código de 3 letras não se repete entre pedidos em aberto do mesmo evento.
create unique index if not exists gane_pedidos_codigo_ativo on public.gane_pedidos (evento, codigo) where ativo;
create index if not exists gane_pedidos_evento_ativos on public.gane_pedidos (evento, criado_em) where ativo;

-- "Encerrar evento": limpa a fila daquele evento (pedidos ficam no histórico).
create or replace function public.gane_encerrar(p_evento text)
returns void
language sql
security definer
set search_path = public
as $$ update public.gane_pedidos set ativo = false where ativo and evento = p_evento $$;
revoke execute on function public.gane_encerrar(text) from public, anon, authenticated;
grant execute on function public.gane_encerrar(text) to service_role;

-- Fotos dos produtos e itens enviadas pelo painel /admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gane', 'gane', true, 2097152, array['image/png', 'image/webp', 'image/jpeg'])
on conflict (id) do nothing;

-- Novo status "preparando" (quadro Kanban do garçom).
alter table public.gane_pedidos drop constraint if exists gane_pedidos_status_check;
alter table public.gane_pedidos add constraint gane_pedidos_status_check
  check (status in ('novo', 'preparando', 'pronto', 'entregue', 'cancelado'));

notify pgrst, 'reload schema';
