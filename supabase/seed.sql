-- RideMate · demo seed data
-- Safe to run multiple times; only inserts routes that do not exist yet.
-- Coordinates are approximate demo geometry (lng lat), not production routes.

set search_path = public, extensions;

insert into public.routes (name, region, distance_m, elevation_m, popularity, one_way, geom)
select
  'Lembang Loop',
  'Bandung Barat',
  68400,
  1240,
  12,
  false,
  ST_GeomFromText('LINESTRING(
    107.6175 -6.8120, 107.6210 -6.8180, 107.6260 -6.8240, 107.6300 -6.8300,
    107.6250 -6.8360, 107.6180 -6.8330, 107.6120 -6.8260, 107.6100 -6.8190,
    107.6130 -6.8130, 107.6175 -6.8120
  )', 4326)::geography
where not exists (select 1 from public.routes where name = 'Lembang Loop');

insert into public.routes (name, region, distance_m, elevation_m, popularity, one_way, geom)
select
  'Ciwidey Selatan',
  'Bandung Selatan',
  92100,
  1680,
  9,
  false,
  ST_GeomFromText('LINESTRING(
    107.4250 -7.0800, 107.4350 -7.0900, 107.4450 -7.1000, 107.4550 -7.1100,
    107.4650 -7.1200, 107.4750 -7.1300
  )', 4326)::geography
where not exists (select 1 from public.routes where name = 'Ciwidey Selatan');

insert into public.routes (name, region, distance_m, elevation_m, popularity, one_way, geom)
select
  'Pantai Pangandaran',
  'Pangandaran',
  184000,
  920,
  7,
  true,
  ST_GeomFromText('LINESTRING(
    108.4700 -7.6800, 108.4800 -7.6900, 108.4900 -7.7000, 108.5000 -7.7100,
    108.5100 -7.7200, 108.5200 -7.7300
  )', 4326)::geography
where not exists (select 1 from public.routes where name = 'Pantai Pangandaran');
