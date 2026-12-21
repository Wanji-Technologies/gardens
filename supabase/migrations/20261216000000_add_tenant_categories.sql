alter table public.tenants
  add column if not exists categories text[] not null default array['gardens']::text[];

update public.tenants
set categories = array['gardens']::text[]
where cardinality(categories) = 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tenants_categories_valid'
      and conrelid = 'public.tenants'::regclass
  ) then
    alter table public.tenants
      add constraint tenants_categories_valid
      check (
        cardinality(categories) > 0
        and categories <@ array['gardens', 'parks', 'recreation', 'hotels', 'event-venues', 'resorts']::text[]
      );
  end if;
end
$$;
