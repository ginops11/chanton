-- Host-chosen letters that the draw skips. Existing rooms keep the old switch:
-- avoid_hard true stays on K, W, X and Ñ; false means every letter can appear.

alter table rooms
  add column if not exists excluded_letters jsonb not null default '["K","W","X","Ñ"]'::jsonb;

update rooms
   set excluded_letters = '[]'::jsonb
 where avoid_hard = false;
