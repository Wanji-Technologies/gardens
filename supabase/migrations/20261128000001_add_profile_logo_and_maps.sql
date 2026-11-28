alter table public.site_settings
  add column if not exists logo_url text,
  add column if not exists logo_path text;

alter table public.venues
  add column if not exists google_maps_embed_url text;
