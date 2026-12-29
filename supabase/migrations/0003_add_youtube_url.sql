-- Add optional YouTube video URL to dishes
alter table public.dishes
  add column if not exists youtube_url text;
