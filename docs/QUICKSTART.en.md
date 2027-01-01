# ProjectUltra for creators

[简体中文](../README.md) · [日本語](QUICKSTART.ja.md) · [Overview and artwork](ABOUT.md#english) · [Downloads](https://github.com/ofxfxc/ProjectUltra/releases) · [API](API.md)

**ProjectUltra is an open-source TypeScript engine and visual editor for pixel RPGs.** Build a DELTARUNE-style fan game or an original adventure. Connect choices on the map to party commands, real-time bullet patterns and the people who return after a fight. Export a single HTML file with artwork, fonts and sound for offline play.

[Interactive introduction](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Intro.html) · [Play *A Stitch Short*](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.html) · [Edit a story](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [Get the TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.zip) · [MIT license](../LICENSE)

**On a phone** the D-pad stays in a cross in both orientations. To use a joystick, open **Settings → Touch movement**. During an editor playtest or in games without a title screen, use the selector above C, X and Z. Drag to move, lift to stop and use a second finger for actions.

[Download the offline creator kit](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-CreatorKit.zip). Extract the whole folder, open `index.html` and choose English. The launcher includes standalone stories, a map, character and battle editor, an asset library and ten editable sample games with TypeScript source. In the manual, press `/` to find an API, event or code file. Open **Guides** to change the interface language. Try searching for “state machines” or “camera” with `/`. The menu and search stay in English as you follow links. Most technical articles are in Chinese.

In the workshop, press F3 and open **Event reference**. Look up `menu:open`, click **Trace event**, then choose an attack in battle. The trace shows which command opened the target list. **Export counter** creates a readable module you can install from the local plugins panel. [Download a TypeScript plugin project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-plugin-starter.zip) to write your own.

![The Maestro's battle menu in English](images/english.png)

## A Stitch Short

[Play offline](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.html) · [Edit in Pocket Stage](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.zip) · [Art and patterns](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Needlework.zip) · [Tiled maps](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort-Tiled.zip)

Choose **New game** and press Z. In the title menu you can switch languages or change the music, sound effects and voice levels separately. Select **Continue → Save files** to bring a JSON save to another device. Load it into a matching game and plugin set, then save to a local slot. The original release keeps its first slot.

In Pocket Stage, use **Export → Title screen & files** to set up your cover, animation and save slots. The [optional practice room](../addons/rehearsal.mjs) lets players try the game's patterns at different speeds. After a run, press X to watch it, Z to take over or C to leave. Adding the plugin gives the game a separate save ID. [Guide and examples](OPENING.md)

For distribution, keep the internal review ZIP private. Open `Review.html` offline and choose English. Verify the exact web ZIP, compare an earlier manifest, then save your work to JSON. No record grants permission to distribute an asset.

Inch is a shadow ordering an umbrella for one. Ask her why before you go upstairs. Pick up the red thread at the bottom left. Talk to Tuft about **The missing inch**, listen to the end, then choose **Craft** and **Tie a clasp**. Press C and equip Roan with the slip clasp. Check the bridge upstairs. You can also leave the shop empty-handed and find another way across.

![A tilted arena with two tailors and a near miss](images/stitch-graze.png)

Select a target, then press **C** to inspect it. Have Roan **Hold the end** for Mr. Spool and Tin **Play scissors** with Scissorfin. Dodge the buttons. On the next turn choose **Slipknot** and **Snip the tail** in that order. Spare both tailors. Visit the roof at daybreak.

Run `npm run records:review -- --scope=engine` in the current source tree to make a private offline contribution sheet. Use `--scope=editor` for the editor. Switch the page to English, keep a JSON copy, and check changed files before carrying permissions forward.

From the current source tree, run `npm run export:game -- --draft=game.json` with your saved Pocket Stage JSON, or try `--example=AStitchShort` instead of `--draft`. Test `Play/index.html`. Compare the ZIP in `Upload` with `Internal/Review.html`. Keep the internal material private. After clearance, submit only the ZIP expected by the host. To include an inspected, redistributable module, repeat `--plugin=file.mjs` for each file. A plugin will run with the player page’s privileges.

To build a Windows or Linux test copy, use the [optional desktop tool](../desktop/README.md#english) from the current source tree with your player ZIP. Browser games need no desktop runtime.

In **Items & shops**, edit a topic and make a recipe depend on hearing it. Try leaving halfway through the conversation. [Lesson 11](STITCH.md) shows all three endings. Export the [web build](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort-Web.zip) separately from the private rights checklist. Keep the checklist and your editable draft out of the player download. [Publishing guide](PUBLISHING.md) · [Markets](MARKETS.md)

## Take over at a choice

[Download the five-route demo](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools-Demo.zip) · [Download the empty toolkit](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools.zip)

The [playtest tools](TOUR.md) work with the player HTML. Extract the archive, open `index.html` and choose **Open demo recorder** and **Try the sample**. Pick any sample route, replay to a marked frame, then press F7 to take over. F8 saves a frame. Keep the original game file with your route JSON. The recorder and the game have separate language settings. The five sample routes replay in Simplified Chinese. The last one runs through 23 turns and stops at the battle victory screen.

To build the demo archive, use the current source tree with Node.js 24, run `npm ci` and save the v0.21.0 player for *A Stitch Short* as `../game.html`. Run `npm run tools:pack -- --html=../game.html --stitch`. For an empty toolkit, use `npm run tools:pack`. The included release planner is in Simplified Chinese. Keep completed checklists private.

For timing data, use `npm run tour -- --html=../game.html --route=docs/tours/01-canopy.json --profile --peaks=8`. In `timings.html`, select English, group by state and select a peak frame. An extra replay captures those frames after measurement. Replace `--profile` with `--pace` to follow browser animation frames. Use `npm run bench:game` for separate scene measurements.

For visual regression tests run `npm run tour:compare -- --before=../old.html --after=../new.html --route=../route.json` on trusted local files. Keep the original recording with its original player. Open the new `compare-…/index.html` to review the first state change and compare marked frames with a slider or a pixel mask. Exit code 2 means differences were found. Audio, unmarked images and save contents need separate checks.

Use `--pace` to measure both callbacks and refresh intervals. Alternate builds and store several trials per side in separate folders with `--out=../old` or `--out=../new`. Run `npm run tour:study -- --before=../old --after=../new`. Open the generated `index.html` offline to compare per-run medians, ranges and individual stages. Both sides need the same browser version, recording mode, input trace and number of trials per route. Intervals use the preceding stage and can include capture and input overhead. Keep the original `timings.json` files for verification.

## Make one more stop

[Play One Stop Further](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther.html) · [Edit the TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther.zip) · [Art and patterns](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Duskwing.zip) · [Tiled maps](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther-Tiled.zip)

![Dusk at Platform Eight. The passenger with the lamp is still on the far right.](images/rail-start.png)

Move left to the train door. Press Z and choose **Hold the door**. Watch Rivet head for the signal while Lumen guides the last passenger. Board when the arrow returns. V changes the camera. The brake in the middle of the rear car starts a two-opponent encounter.

For a peaceful route, ask Pip to **Set watches** with Mr. Sharp and Rivet to **Fix punch** for Snips. Let Lumen defend. Next, have Pip **Borrow a minute** with Lumen while Rivet punches a nine. Spare both inspectors on turn three. Leave through the center door and look under the station clock.

Open **One Stop Further** in Pocket Stage to edit the [cast and spells](CREW.md), [routes and signals](ACTORS.md) or [layered scenery](BACKDROP.md). Each inspector has a different voice in the score and a different attack when alone. The [full lesson](ONE_STOP.md) covers all three endings. To practice shooting, import `07-void.chart.json` as a whole wave, then open `07-void.route.json`. The rehearsal panel compares your team’s result with the original.

## Take a paper fish home

[Play Whalelight Fair](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Whalelight.html) · [Open Pocket Stage](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [Editable project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Whalelight.zip) · [Sprites, patterns and no-hit routes](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-NightMarket.zip) · [Lesson 9 with screenshots](WHALELIGHT.md)

Walk right and press Z at the blue ticket booth. Try **Save them a seat** first. Turn back to the dumpling stall. Have Reed **Catch three** from Puff while Kit answers Clack with **Tap once**. On the next turn use **Share** and **Play along**. Spare both. Listen for the missing part if one performer leaves first.

Stand on the clogs and wait for Kit to cross to the paw prints. On stage, **Trace the cord**, **Free the tail**, then **Offer ticket** while Kit defends. Graze a paper fish on the first wave. Listen to Kit after the show. Choosing **Fold a paper boat** instead changes gravity and reverses the menu controls for a turn.

In Pocket Stage, open Whalelight Fair and select **Arrange & listen** in the first lineup. Select **Reply**, set **Otherwise** to 18%, audition it solo and apply. To reuse the fish, open the timeline and load `Patterns/07-estuary.chart.json`. Choose **Replace entire wave**, apply it, then use **Load run** with the matching `.route.json`. Switch writes start disconnected when you import. Pick a switch that fits your own story.

## Give a shadow the day off

[Play A Day Off](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-DayOff.html) · [Open Pocket Stage](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [Editable project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-DayOff.zip) · [Lesson 8 with screenshots](DAY_OFF.md)

Walk left, press Z at the lift and stand on the sun. Wait for Mica to reach the moon. Take the lift, then press V once to look straight down and join the two roofs. Cross the bridge.

- For a peaceful ending, choose **Untie knot** on Windfin and **Pull card** on Punchclock. Next turn use **Let it fly** and **Clock out**, then spare each in turn. Follow the names as the menus change.
- Sign the book on the last roof. To ride together, pick **I’ll follow you** and head right after Mica opens the gate. To see the other scene, offer to wait.
- In Pocket Stage open **A Day Off**. In the map atlas, find **Signals** and choose D. Open its writer to see the four conditions on the lift. Change the entry delay to 1500 ms. Step off the sun too early and the lift stays shut.
- Under the canvas, set **Event trace** to D. Start a fresh run and watch the frame that opens the lift. Step forward one frame, inspect the order of events, then use **Stop and edit** to find the source. These debug settings stay in the editor.

![Mica runs to the moon while Tang stays on the sun](images/day-follow.png)

## Play Tidefold

[Download the standalone game](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-tidefold.html) and select English. A letter with tomorrow’s postmark is waiting at the top of the lighthouse walk. Step on the diamond bell to turn the pier sideways. Hold ↑ and → to jump, release → over the first platform and repeat twice. Press ↓ to drop through a platform. V or the three tabs at the top switch between the overhead, side and perspective views of the same room.

Take the letter to Tock and choose **Mail it**. Watch the first and third attack lanes when the Return Stamp arrives. Press Z as each marker crosses its white line. Reach 100% Mercy on the stamp to restore the usual direction. After the fight, check what stayed on the pier. Use the star lantern on the left to save.

![Three attack lanes in Tidefold. The outer two run in reverse.](images/en-tide-strike.png)

To build your own scene, start with the [map and camera](../src/example/tide/fold.ts), [Ply’s decisions](../src/example/tide/messenger.ts) or [the stamp’s effect on the timing lanes](../src/example/tide/scene-post.ts). Follow `timing:chart` in the F3 event reference. The [chapter guide](TIDEFOLD.md) links each mechanic to its source.

## Try The Night Line

[Download the standalone short story](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-nightline.html). Open the HTML and choose English. Read the night log, then walk to the switchboard. Open **MERCY** first and watch what happens to **FLEE**. Pick **ACT → Patch in** and press Z or tap in time with the three rings. Two hits restore the missing command when the turn resolves. Watch what the post carrier does after the fight.

![Reel speaking with the party clear of the speech bubble](images/en-speech3.png)

To inspect the scene, open the [workshop](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-workshop.html) and press F3. Try short and long lines in the bubble designer, change the typeface, and export a local module. Only load plugins you trust. They execute JavaScript with the same permissions as the page. See the [sample modules](../addons), [event guide](EVENTS.md), [encounter source](../src/example/relay/encounter.ts) and [build options](BUILD.md).

## Make a short adventure in your browser

Download [Pocket Stage](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html), open it locally and choose **English** at the top. Everything works offline, including export. The editor starts with one pier, two heroes, a guide and one encounter. For a larger world, export the project and extend it in TypeScript.

### Rehearse a party turn

In the 0.17 editor, open **Party & magic** from Story or Battle. Set the party size to three. Teach the third member a healing spell for 16 TP, set HP to 50% and play the cast. Earlier members defend first. See [Party and magic](CREW.md) for shared statuses and the difference between a JSON draft and a playable build.

### Cut a film that remembers who made it home

[Play One More Frame](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneMoreFrame.html). Two tickets, seven seconds of home movie, one night before the cinema closes. Press Z at the ticket desk. Try making room for Seat Seven before you leave.

Open the same story in the editor. In the first encounter, change the outcome for just one opponent and visit the lobby again. [Lesson 7](FILM.md) · [TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneMoreFrame.zip) · [Portraits, sets and animation](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Cinema.zip)

### Bring an umbrella back through four rooms

In [The Weather Below](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow.html), someone calls from a drying yard to ask for five minutes of rain. Answer the phone and head right. Step on the red switch in the whale gallery, then go through the east door. Use Draw a cloud and defend. Next, Hum like rain and spare. Keep going right to find your caller.

In Pocket Stage, open the example and select the third prop in the old drying yard. Preview D and E. Give the umbrella to the other party member, then walk through a door. Edit the caller’s reply under Lines and choices. Change the weather triggered by E. Use the main playtest to check the story from the phone call.

[Lesson](WEATHER.md) · [Editable TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow.zip) · [Tiled world](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow-Tiled.zip) · [Art and animation](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Weather.zip)

### Let two performers react to each other

[Applause for Two](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo.html) opens in a puppet theatre. Walk up to the ticket machine. Choose the first ACT on Mr. Day and have your partner defend. Next turn choose the other ACT and Spare him. Watch Miss Moon change her pose and her attack. Repeat with Miss Moon and read the ticket by the stage. The bell to the left changes the opening wave.

![The two puppets appear in the same targeting list with separate HP, Mercy and state](images/duet-tired.png)

In Pocket Stage, open a copy. Under **Battle**, choose Miss Moon. Open **Formation & entrances** and set her delay to zero. Compare the timing. Try changing her reaction to her partner’s departure. Under **Actions & TP** you can move Spare to a later group and let another hero finish an ACT first. Drag an enemy on the appearance preview. The pointer and bubble move with the actor.

[Lesson](APPLAUSE.md) · [Editable TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo.zip) · [Five sprite sheets and cues](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Theatre.zip) · [Tiled map](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo-Tiled.zip)

### Let a character interrupt the menu

[To Me, All Grown Up](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ReturnPost.html) hides a letter in the attack menu. Stand in front of Iris, choose Attack and **wait**. When you hear the bell, press X. Draw a fish and have Ember defend. Hold Z during the light wave. Sign your name and spare the courier. Check the red postbox.

Open a copy in Pocket Stage → Story → Characters & sprites. Under Events, choose Aim attack and edit the cues on `guard`. The third frame rings the bell and switches on F. The Stop early on setting lets you cancel it before that frame. Try changing frame 2 to 750 ms. [Lesson](RETURN_POST.md) · [Sprites and events](ART.md) · [Art pack](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Iris.zip) · [Editable game](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ReturnPost.zip)

### Draw a bridge that remembers the first turn

In [A Bowl of Moonlight](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.html), a moth wants to carry the moon down a well. Before crossing either bridge, step on both plates on the south bank. Offer to help. Have Lan **Steady the bowl** while Ember defends. Next, **Point to the moon** and spare the moth. Walk back through the middle of the river. Look under the bowl.

In **Story**, find **A Bowl of Moonlight** and choose **Open example**. Under **Map → Ground**, select **After sparing** and expand **Preview lower signals**. Enable A, B and C. Turn on **Check routes**, then switch C off. The two bridges stay in place, but the shortcut disappears. Try removing the B condition from the second battle rule while keeping the first-turn check and A. Play from the start with only the west lamp lit.

[Get the TypeScript project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.zip) · [Get the Tiled map](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl-Tiled.zip). Extract both map files together and edit `ground.tmj`. Importing it back into this example replaces the ground and plates. Your characters, props and battle rules stay in the story.

### Make the map change a battle

[Play The Eighth Bell](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.html) or [download the source project](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.zip). First, walk left and pull the lever. When the flower lights up, talk to the bell keeper. Pick **ACT → Bell Moth → Tap seven times** and have the second hero defend. On turn two, try **Offer the eighth** and **SPARE**. Find the ticket on the right. Start over and walk straight to the keeper this time. Watch the command bar on turn two.

In Pocket Stage, **Story → Open example** opens a temporary copy. Save a draft before closing the tab. Your original story keeps its own edits, undo history and plugins.

1. In **Map → Objects**, inspect the lever and the ticket. In **Battle → Move rules**, find the rule that reads A and sends B. Change rule 3 to send B instead of D. Skip the lever, defend with both heroes on turn one, then spare the moth. Check the ticket and the coins. [Illustrated walkthrough in Chinese](EIGHTH_BELL.md)
2. In **Looks**, preview TP cost, target HP, mercy and tiredness, reverse the second attack lane and fit a speech bubble to a rule. Export a reusable style or a plugin.
3. In **Waves**, play the **No-hit demo** for the first wave. Pause and select the pickup at frame 138 under **Wave recording**. **Go to** shows the contact, **Source** focuses the cell that fired it. Try **½ s earlier → Take over** to play the last moments yourself. Download a recording to keep it after closing the tab.

### Make your first encounter

[Watch the 80-second lesson and get both editable drafts](lesson/README.md). Open `NightShift.json` for the full story in three languages, or `Lesson.json` to continue the video exercise. After importing, choose English again. Try taking over at frame 232 and changing just two cells to reverse the dodge.

1. In **Story**, write an opening line and press **Hear dialogue** to try the 16 voices. Open **After the battle** to write different lines for sparing and defeating the enemy.
2. In **Map**, choose **Patrol and chase on sight**. Drag the enemy or the turnaround point onto the ground. Choose **Test paths** to see your ally's trail and the enemy's field of view. Stay still at the default starting point to trigger a battle. When it ends, return to the guide.
3. In **Battle**, change the command names. For a peaceful ending, use the first ACT and have your ally defend. Next turn, spend 16 TP on the second ACT and have your ally spare.
4. In **Waves**, duplicate the first pattern, choose **Shield** and press **Use preset**. Try **No-hit demo**, seek to frame 133 and press **Take over**. Columns fire in order. In Shield mode the rows represent incoming directions. Edit a cell and use **Test wave** to play your version. Each encounter cycles through up to four waves.
5. Choose **Save draft** to keep every language in a JSON file. **Export** creates a playable HTML or a ZIP containing the game, TypeScript, fonts and a local copy of the engine. Only the selected language ships unless you include all three. Each language has its own text. No translation happens automatically.

Reopen the JSON or an HTML exported directly by Pocket Stage. Rebuilding the ZIP with `npm ci` and `npm run build` replaces its HTML. Keep `src/draft.json` to return to the editor and keep manual code changes in a separate directory. A new project has its own save ID. Browser storage only holds the last draft and can be cleared, so download a copy before switching devices.

## Play or inspect the demo

Download `adventure.html` for the story or `index.html` for the workshop. Open the downloaded file and choose English in settings. If your browser restricts local storage, use the development server below. The first key press or tap enables sound.

- Move with the arrow keys or WASD. Z confirms a choice, advances dialogue or times a strike. Hold X to run on the map or move slowly in battle. Tap X to cancel. C opens the bag, equipment and recruits. P pauses, M toggles sound and F toggles fullscreen. Touch controls and standard gamepads also work.
- In story mode, press 1 to save or 2 to load. Settings offer three slots and JSON export/import. Export before changing browsers or sites. A battle save restarts the encounter from its checkpoint.
- In the workshop, select an encounter below the canvas. Use the practice tab and `[` / `]` to cycle through waves. Press F3 to inspect collisions, slow down time, step a frame with N or record a wave. Export the replay as JSON to share a difficult dodge with another creator using the same build.
- Choose **No-hit demo** to watch any of the 45 practice entries. Drag the slider to pause. N advances one frame. Choose **Take over here** and press P to play from that instant. Your recording keeps all earlier inputs.
- Under **Try a translation**, export JSON, edit `locale` and the translations in `messages`, then choose **Preview JSON**. Keep the keys, variables and dialogue tags intact. **End preview** restores the previous dictionary. To ship a new language in the game and workshop pages, use `npm run locale -- check fr.json`, `npm run locale -- import fr.json` and `npm run build` in the engine repository.
- The Maestro can move or seal menu buttons. Look at the current icons before confirming. During waves you may need to jump against gravity, face a shield, charge a shot, dash, ride rails or illuminate targets. The heart's core takes damage. A heart-shaped flash signals a graze that can earn TP. F3 can show the actual collision radii.

<details>
<summary>Hints for a peaceful run</summary>

1. Talk to the Guide on the pier. Have Loy and Fei each choose ACT → Prismoth → Mimic. Miru can SPARE it in the same turn.
2. Head east through the market. Try Guide on each young moth and spare both. In the tower walk below the first column and above the next. At the Warden, use Listen, Reply, Reply. Survive the wave, then use Reply, SPARE and DEFEND. Check the star on the right.
3. In the station, Double check uses two actions. Spare the ticket punchers. Ring the low bell and then the high one. Look at the seats inside the train if you've recruited both species.
4. At the Maestro, aim for Ensemble on turn one. Follow with Duet and DEFEND. Try Duet and SPARE next. Skipping the seats changes the ending. The full [route tests](../tests/journey.test.mjs) cover all four endings in each language.

</details>

The optional `-resources.zip` includes 56 animated sprite sheets, 138 WAV files, input replays and translation templates. Extract it and open its `index.html` to preview the assets offline. See the [example adapter](../tools/resources/starter/moth.ts) and [setup instructions](../tools/resources/README.md).

### Test a phone layout

In exports from the current source tree, slide a thumb toward a corner of the D-pad for diagonal movement. Hold X with the other hand to run or to slow down during a wave. Slide back to the centre to stop. The controls move to the sides when space allows. Shorter views can display a single row of directions. Edit `src/page.html` and `src/touch.ts` in the exported project to change the layout and mapping. Keep `data-label` in sync for screen readers.

## Start a game

The `-starter.zip` release contains a tiny standalone project with its own playable `index.html`. Extract it, install Node.js 24 and run `npm ci` and `npm run dev` in that directory. To generate a new project from the engine repository, run the following instead.

```sh
npm ci
npm run create -- "../My World"
cd "../My World"
npm ci
npm run dev
```

Open [your game in English](http://127.0.0.1:5174/?lang=en). Edit [messages.ts](../starter/src/messages.ts) for dialogue, [project.ts](../starter/src/project.ts) for the map and combat, and [map.ts](../starter/src/map.ts) for map rendering. Try changing the gaps and velocity in `headwind`. Refresh the page to play your changes. Run `npm run build` and share the generated `index.html`.

## Write a TypeScript plugin

On the main branch run `npm ci`, then `npm run plugin`. In `dist/plugins` you will find a standalone module and a ZIP you can rebuild outside the repository. Load the module in the F3 workshop. Graze a bullet in the first free-movement wave, move away and press Z within three seconds to return. Incoming bullets still hit you along the way. [Modify the example](../addons/recall/README.md).

## Ship a game with plugins

Open the workshop and press F3. Load trusted, redistributable files from `Plugins/`. Select a starting point and export the game. The exported HTML contains the listed modules and uses separate saves for each set of plugin IDs. Test it offline. A combined example is in `Play/Nightline-plugins.html`.

In Pocket Stage, add scripts in the Export dialog. They ship in HTML and ZIP. The editor never runs them and JSON drafts omit them. Select them again when you reopen a draft. Scripts in a game have page permissions. Check the code and keep the required notices.

## Record a decision and try another ending

With Node.js 22.18+ in the current source checkout, run `npm ci` and `npm run recorder`. Open `dist/recorder.html` locally. Choose your own exported player HTML. Press **F7** to record, **F8** to label a frame before a choice, and **F7** to resume. Pause at the ending, save the route and export the album. Use **Resume here** to replay up to the choice and take control. The latest previous route can be downloaded before switching games, resetting or closing the page.

For offline checks, use `npm run tour -- --html=game.html --route=route.json` with Chromium installed. Add `--movie` for an MP4 with audio and chapters using FFmpeg. Keep the exact HTML and route together. Only open trusted files. Scripts run locally, and albums may contain spoilers or private information. The [source guide](TOUR.md) describes the format. Open the blank recorder or the five-route demo in the same release as your player.

Run `npm run tour:verify -- --html=game.html --route=one.json --route=two.json` to check several paths in fresh browser contexts. Open `index.html` in the new `verify-…` folder. Search for a room and open the matching captures. A path with no conditions is marked `observed`. An interrupted run retains its last frame and the next route starts independently.

### Replay the same choices in another language

With a checkout that includes `tour:translate`, save the matching **A Stitch Short** player as `shadow.html`. Use the [English table](tours/translations/en.json) to replay all five paths. Open the printed report, then follow the timeline to the first enemy wave. Use the second command for a portable recorder with the same routes.

```sh
npm run tour:verify -- --html=shadow.html --stitch --translation=docs/tours/translations/en.json --timeline --words
npm run recorder -- --html=shadow.html --stitch --translation=docs/tours/translations/en.json
```

For a new story, run `npm run tour:translate -- --route=one.json --route=two.json`. Save a copy of the template and fill in `captions` and `languages`. Map the initial language and each language reached through the settings menu. Keep the original keys. Pass the completed file with `--translation=english.json` to the same command to generate portable routes. This keeps your inputs and checks intact. Localize the game itself in your project. When speech lengths differ, wait for `{"until":{"stage":"wave"},"limit":520}` before moving.

Run `npm run tour:locales -- --report=dist/verify-AAA --report=dist/verify-BBB` with two or more actual report folders in the same route order, one per starting language. In the new `locales-…/index.html`, compare stills by step. A longer speech may change the frame number. Check the on-screen language and mark any wording or layout issue. Save all notes as JSON before closing. Reload it in the matching report, or export a filtered CSV for a translator. This command only reads existing reports.

To export stills from a reviewed run, use `npm run tour -- --html=game.html --reference=dist/verify-AAA/01 --shot-scale=3` with a real album directory. Supply a copy via `--route=selection.json` to change the captions and screenshots or stop earlier. Keep the same player, locale, inputs and conditions. The tool checks timings, state transitions and all original screenshots through the last retained step. See `reference.json` for the matches. A new shot has `original: null`. The byte comparison is sensitive to font and browser differences and skips audio.

## Work on the full example

Run `npm ci` and `npm run dev` at the repository root. Open [Pocket Stage](http://127.0.0.1:5173/maker.html?lang=en), the [workshop](http://127.0.0.1:5173/?lang=en), [story](http://127.0.0.1:5173/adventure.html?lang=en) or [debug build](http://127.0.0.1:5173/debug.html?lang=en). To refresh Pocket Stage after editing its source or the bundled engine, run `npm run maker` and reload the page.

| Task | A working example |
| --- | --- |
| Add a character, item or encounter | [Project](../src/example/project.ts) and [English messages](../src/example/locales/en.json) |
| Add a trigger or a chase | [Station map](../src/example/railway/station.json) and [scripts](../src/example/railway/chapter.ts) |
| Program enemies and hazards | [Strategy](../src/example/strategies.ts), [waves](../src/example/studies.ts) and [the hidden encounter](../src/example/angler/encounter.ts) |
| Animate a scene | [Cutscenes](../src/example/railway/scenes.ts) and [drawing hooks](../src/example/theme.ts) |
| Translate or add a language | [Localization](I18N.md) and [language tests](../tests/i18n.test.mjs) |

Run `npm run verify` with Chromium or Chrome installed. Set `CHROME_PATH` if necessary. To use the ESM library in another project, install the release tarball locally. Import the rules from `project-ultra`, Canvas and Web Audio from `project-ultra/player`, the sample theme from `project-ultra/kit`, pattern timelines from `project-ultra/chart` and validators from `project-ultra/author`. The 768 × 432 layout condenses party cards as the group grows and paginates long target lists.

ProjectUltra is an unofficial fan tool. Original code and content use the [MIT license](../LICENSE). See the [font license](../src/fonts/OFL.txt) and [notices](../src/fonts/LICENSES) before redistributing assets.
