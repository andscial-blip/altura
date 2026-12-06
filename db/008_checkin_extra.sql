-- 008: diario esteso (energia, dolori, motivazione, alimentazione leggera, acqua) in un campo jsonb. Applicata in produzione il 6 dic 2026.
alter table sport.checkins add column if not exists extra jsonb not null default '{}'::jsonb;
