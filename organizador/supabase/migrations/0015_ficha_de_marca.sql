-- Ficha de marca por cliente: colores, tipografías, tono, palabras a evitar, hashtags, contacto, links y fechas propias
alter table public.spaces add column if not exists brand jsonb not null default '{}'::jsonb;
alter table public.spaces drop constraint if exists spaces_brand_size;
alter table public.spaces add constraint spaces_brand_size check (pg_column_size(brand) < 20000);
