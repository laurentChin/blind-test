-- Up Migration

-- Themes (#143): a set of tracks an administrator puts together in the
-- backstage, to build the playlist of a session from. A track holds no
-- provider identifier: its title, performers and year are what the audio is
-- looked up with at the provider the player chose, and it can belong to
-- several themes. A theme's illustration is the id of one of the client's
-- design-system images (ImageTheme), not a URL.
create table "theme" ("id" uuid default pg_catalog.gen_random_uuid() not null primary key, "name" text not null check (length(trim("name")) > 0), "illustration" text, "authorId" uuid not null references "user" ("id"), "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "track" ("id" uuid default pg_catalog.gen_random_uuid() not null primary key, "title" text not null check (length(trim("title")) > 0), "performers" text[] not null check (cardinality("performers") > 0), "year" integer not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, unique ("title", "performers", "year"));

create table "theme_track" ("themeId" uuid not null references "theme" ("id") on delete cascade, "trackId" uuid not null references "track" ("id") on delete cascade, "addedAt" timestamptz default CURRENT_TIMESTAMP not null, primary key ("themeId", "trackId"));

create index "theme_authorId_idx" on "theme" ("authorId");
create index "theme_track_trackId_idx" on "theme_track" ("trackId");
