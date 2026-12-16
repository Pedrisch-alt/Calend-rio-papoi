-- Permite que a função (agindo como o usuário logado) leia os celulares do casal
drop policy if exists "tokens_read_all" on public.push_tokens;
create policy "tokens_read_all" on public.push_tokens for select to authenticated using (true);
