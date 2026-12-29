# Snacktopia: Later, Tater!

A cozy, very silly 3D food adventure by **Diego Danylov**. You are Tater, a wobbly potato with legs. Bonk giant angry meals, free the snack people from their lunchboxes and build them a village.

Play: https://game-snacktopia.vercel.app · All games: https://diego-games.vercel.app

## Run it

No build step. Serve the folder with any static server and open it:

```
npx serve .
```

## How it is made

three.js 0.170 (from a CDN) and plain ES modules. Main files in `js/`:

- `main.js` game loop, controls, camera, story; `world.js` island, sea, plants; `core.js` renderer, sky, light, post effects, sound
- `actors.js` characters; `moves.js` + `moves-data.js` body moves; `acts.js` things everybody does when nobody is in a hurry; `soft.js` bendy soft-body hats
- `village.js`, `homes.js`, `rooms.js` village and houses; `bosses.js`, `bosses2.js` meals that fight back; `missions.js`, `events.js`, `chaos.js` quests and trouble
- `parkour.js`, `levels.js`, `worlds.js` obstacle courses and toaster worlds
- `gfx.js` grass, footprints, birds, far lands; `fire.js` fire and heat; `hud.js` hearts, bag, quest cards

Add `?test` to the address to stop the loop and drive the game from `window.__s` (used by automated tests). `?from=store` adds an "All games" button to the pause menu.

## Credits

Game by Diego Danylov, built with Claude. Pictures and textures made in Google Flow. Body moves are based on Adobe Mixamo animations, turned into the game's own compact limb data; the original files are not part of this repo.
