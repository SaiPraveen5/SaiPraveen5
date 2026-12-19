-- Run this SQL in Supabase Dashboard -> SQL Editor.
-- Public visitors can submit a message. They cannot read, update, or delete messages.
create table if not exists public.portfolio_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 1 and 3000),
  created_at timestamptz not null default now()
);

alter table public.portfolio_messages enable row level security;

revoke all on table public.portfolio_messages from anon, authenticated;
grant insert (name, email, message) on public.portfolio_messages to anon, authenticated;

drop policy if exists "Allow public contact form submissions" on public.portfolio_messages;
create policy "Allow public contact form submissions"
on public.portfolio_messages
for insert
to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 100
  and char_length(trim(email)) between 3 and 254
  and char_length(trim(message)) between 1 and 3000
);