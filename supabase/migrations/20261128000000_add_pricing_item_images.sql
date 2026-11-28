alter table public.pricing_items
  add column if not exists image_url text,
  add column if not exists image_path text;
