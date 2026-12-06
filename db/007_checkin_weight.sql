-- 007: pesata facoltativa nella domanda del mattino (una volta a settimana). Applicata in produzione il 6 dic 2026.
alter table sport.checkins add column if not exists weight_kg numeric(5,1) check (weight_kg is null or (weight_kg between 30 and 250));
alter table sport.checkins alter column feel drop not null;
