-- Up Migration

-- The audio an administrator validated for a track, at each music provider
-- (#166): { "spotify": "<track id>", "appleMusic": "<song id>" }. A provider
-- left out is looked up by title and performers when a session is built.
alter table "track" add column "audioIds" jsonb default '{}'::jsonb not null check (jsonb_typeof("audioIds") = 'object');
