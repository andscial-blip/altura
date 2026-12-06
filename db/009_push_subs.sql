-- 009: abbonamenti dei dispositivi alle notifiche push. Applicata in produzione il 6 dic 2026.
create table if not exists sport.push_subs (endpoint text primary key, p256dh text not null, auth text not null, label text, created_at timestamptz not null default now(), last_ok timestamptz);
alter table sport.push_subs enable row level security;
drop policy if exists sport_app_all on sport.push_subs;
create policy sport_app_all on sport.push_subs to sport_app using (true) with check (true);
grant select, insert, update, delete on sport.push_subs to sport_app;
revoke all on sport.push_subs from anon, authenticated;
