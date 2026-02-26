create extension if not exists "pgcrypto";

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Nowa rozmowa',
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "Users can read own conversations"
on public.conversations
for select
using (auth.uid() = user_id);

create policy "Users can insert own conversations"
on public.conversations
for insert
with check (auth.uid() = user_id);

create policy "Users can read own messages"
on public.messages
for select
using (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = auth.uid()
  )
);

create policy "Users can insert own messages"
on public.messages
for insert
with check (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = auth.uid()
  )
);

insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false)
on conflict (id) do nothing;

create policy "Users can upload own files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can read own files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text
);
