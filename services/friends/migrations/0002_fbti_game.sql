-- FBTI: game mode (scene cards), predicted choices, match rate, opt-in public name for the "knows you best" board.
ALTER TABLE profiles ADD COLUMN mode TEXT NOT NULL DEFAULT 'classic';
ALTER TABLE profiles ADD COLUMN choices TEXT;            -- JSON array of option indexes (game mode)
ALTER TABLE ratings ADD COLUMN choices TEXT;             -- the friend's guesses (game mode)
ALTER TABLE ratings ADD COLUMN match INTEGER;            -- % of guesses equal to the owner's choices
ALTER TABLE ratings ADD COLUMN public_name TEXT;         -- only if the friend chose to appear on the board
