# ProjectUltra for creators

ProjectUltra is a TypeScript toolkit for making a turn-based party RPG with real-time bullet dodging. It includes a playable original short chapter, *Borrowed Tomorrow*. The sample interface and story currently use Simplified Chinese.

## Play

Download and unzip the source archive. Open **adventure.html** to play or **index.html** to test encounters and individual waves. Each page embeds the game, artwork, font and synthesized audio. Sound starts after your first key press or tap. If your browser blocks local pages, use the development server below.

- Use the arrows or WASD to move. Z confirms, advances dialogue or times an attack. X cancels, runs on the map and slows movement during a wave. C opens the inventory. Press P to pause, M to mute or F for fullscreen.
- `攻击` attacks, `行动` interacts, `魔法` casts a spell, `道具` uses an item, `饶恕` spares an opponent and `防御` defends. Pick one command per active hero. During a gravity wave, press Up or Z to jump.
- Travel east through the market and into the tower. Pass below the first column and above the second. At the boss, try `倾听` once, then `回应` twice. Survive the wave and choose `回应`, `饶恕` and `防御`. After the dialogue, interact with the star to the east.
- In story mode, press 1 to save and 2 to load. Settings let you select one of three slots and export or import a JSON save. Save files store the start of a battle. Browser storage is specific to your browser and site.

## Make a chapter

Install Node.js 22.18+ and run these commands in the project root.

```sh
npm ci
npm run dev
```

Use [the test page](http://localhost:5173/) or [the standalone game](http://localhost:5173/adventure.html). Refresh after editing.

1. Edit [title.json](../src/example/title.json), then give your story a new `id` in [project.ts](../src/example/project.ts) so your progress is stored separately. Change the first line of the `guide` NPC. Launch story mode and press Z.
2. Edit the heroes, skills, enemies and shops in the same file. For new patterns, use [waves.ts](../src/example/waves.ts). Select the encounter in the footer and choose the third tab. X cycles waves.
3. Open [vault.json](../src/example/vault.json) in Tiled. This finite orthogonal map uses an object layer for collision, NPCs, entrances and exits. The sample draws its own background. Map object names resolve to scripts in [chapter.ts](../src/example/chapter.ts).
4. Add a `scene` ID to any line and register its tracks in [scenes.ts](../src/example/scenes.ts). Keep game progress and rewards on the dialogue event so skipping the cutscene is safe.
5. Run `npm run build` and share **adventure.html**. Edits to generated HTML will be overwritten.

The platform-independent rules are in [src/engine](../src/engine). [src/player](../src/player) handles Canvas, keyboard, touch and Web Audio. The logical size is 768 × 432. The default UI supports one to three heroes and one to three enemies. Replace the hooks in [main.ts](../src/main.ts) to draw your own world.

Run `npm run validate` to check story links, `npm test` for regressions, `npm run smoke` with Chromium for browser tests, and `npm run docs` to rebuild the API manual. Set `CHROME_PATH` for custom Chromium locations. `npm pack` produces an installable ESM library with TypeScript declarations. Import game logic from `project-ultra` and the optional browser runtime from `project-ultra/player`.

Original code, example artwork and music use the [MIT license](../LICENSE). The bundled [Fusion Pixel Font](../src/fonts/OFL.txt) and [its notices](../src/fonts/LICENSES) follow their respective font licenses. Check the rights for any assets you add before publishing.
