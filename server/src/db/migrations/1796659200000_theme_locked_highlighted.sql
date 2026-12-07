-- Up Migration

-- Themes on the public side (#147). A locked theme only plays its own tracks;
-- an unlocked one can be topped up from the music provider's search for its
-- name. A highlighted theme is shown among "Thèmes à la une".
alter table "theme" add column "locked" boolean default false not null, add column "highlighted" boolean default false not null;
