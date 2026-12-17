-- Permite limpar celulares antigos (tokens inválidos) da tabela
drop policy if exists "tokens_delete_all" on public.push_tokens;
create policy "tokens_delete_all" on public.push_tokens for delete to authenticated using (true);
