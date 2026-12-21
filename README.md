# Neon Air Hockey

Open `index.html` to play. It is one self-contained file (it needs internet for Three.js, fonts and online rooms).

**Playing a friend online:** you both need the game open. Send them `index.html`, or put it on any
static host and share the link. One player creates a room, the other types the 6-digit code.

**Changing the game:** edit the files in `src/`, then run `python3 build.py` to rebuild `index.html`.

- `src/game.js`: the game (arenas, physics, opponent, power-ups, multiplayer)
- `src/style.css`, `src/game.html`: menus and HUD
- `src/art/`: the arena paintings

**Shop:** prices, names and rarities are in `src/skins.json`; the pictures are in `src/art/skins/`.
Drop odds are in `RAR` and match rewards in `finish()`, both in `src/game.js`.
`tools/skins/` holds the 3D models the skin pictures were rendered from (not needed to play or build).

## Goal animations
The shop has an Animations tab: 24 goal effects (Common to Ultra) that play when you score. They are defined in `CELS` in `src/game.js` as small particle recipes, and the same recipe draws the shop preview. Mallet skins also get a glowing aura and sparks that grow with rarity.
