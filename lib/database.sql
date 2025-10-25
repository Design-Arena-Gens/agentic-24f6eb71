-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Pages table
create table pages (
  id uuid default uuid_generate_v4() primary key,
  title text not null default 'Untitled',
  icon text,
  parent_id uuid references pages(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Blocks table
create table blocks (
  id uuid default uuid_generate_v4() primary key,
  page_id uuid references pages(id) on delete cascade not null,
  type text not null default 'paragraph',
  content jsonb not null default '{}'::jsonb,
  "order" integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table pages enable row level security;
alter table blocks enable row level security;

-- Pages policies
create policy "Users can view their own pages"
  on pages for select
  using (auth.uid() = user_id);

create policy "Users can insert their own pages"
  on pages for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own pages"
  on pages for update
  using (auth.uid() = user_id);

create policy "Users can delete their own pages"
  on pages for delete
  using (auth.uid() = user_id);

-- Blocks policies
create policy "Users can view blocks of their pages"
  on blocks for select
  using (
    exists (
      select 1 from pages
      where pages.id = blocks.page_id
      and pages.user_id = auth.uid()
    )
  );

create policy "Users can insert blocks to their pages"
  on blocks for insert
  with check (
    exists (
      select 1 from pages
      where pages.id = blocks.page_id
      and pages.user_id = auth.uid()
    )
  );

create policy "Users can update blocks of their pages"
  on blocks for update
  using (
    exists (
      select 1 from pages
      where pages.id = blocks.page_id
      and pages.user_id = auth.uid()
    )
  );

create policy "Users can delete blocks of their pages"
  on blocks for delete
  using (
    exists (
      select 1 from pages
      where pages.id = blocks.page_id
      and pages.user_id = auth.uid()
    )
  );

-- Indexes
create index pages_user_id_idx on pages(user_id);
create index pages_parent_id_idx on pages(parent_id);
create index blocks_page_id_idx on blocks(page_id);
create index blocks_order_idx on blocks("order");

-- Updated at trigger
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_pages_updated_at before update on pages
  for each row execute procedure update_updated_at_column();

create trigger update_blocks_updated_at before update on blocks
  for each row execute procedure update_updated_at_column();
