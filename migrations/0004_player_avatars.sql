-- Each player can pick one of the 20 avatars. Only the avatar id is stored.
-- Nullable and without a default so existing players (and older clients that
-- don't send an avatar) keep working: the app shows a deterministic fallback.

alter table players
  add column if not exists avatar text;
