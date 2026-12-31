<p align="center"><a href="https://leiaperch.github.io/encore-une/"><img src="docs/images/banner.jpg" alt="Encore Une ! title screen: Valentin holds a bucket of water while Alfred, red with anger, comes through the door" width="100%"></a></p>

<h1 align="center">Encore Une !</h1>

<p align="center">The parents are out. Alfred the butler is in charge. Poor Alfred.<br>
A 3D prank game for phones, in tribute to ONE (Amstrad CPC, 1986).<br>
<a href="https://leiaperch.github.io/encore-une/">Play in the browser</a> · <a href="README.fr.md">Lire en français</a></p>

You are Valentin. You pick up whatever lies around the house, set a trap on Alfred's path and get out of the way. He turns red and chases you. While he is still angry, each new prank is worth more, up to five times the points.

Your own traps work on you too.

| | |
|---|---|
| ![Alfred takes a cream pie in the living room](docs/images/pie.jpg) | ![Valentin explores the house at night with a torch](docs/images/night.jpg) |
| **By day**, a doll's house full of things to trip over. | **At night**, you only see what the torch lights. |

<p align="center">
<img src="docs/images/title-portrait.jpg" alt="Title screen in portrait" width="31%">
<img src="docs/images/workshop.jpg" alt="Alfred gets hit in the workshop" width="31%">
<img src="docs/images/bedroom.jpg" alt="Three floors of the house, with the bedroom in the middle" width="31%">
</p>

## What is in the game

- A house of 30 rooms, five levels over one weekend and an endless mode
- Three stars per level: a score to reach, a dare, and never getting caught
- Ten objects to lay, throw, balance on a door or slip onto an armchair
- Wardrobes to hide in, and stairs to escape by
- Portrait and landscape, touch and keyboard, with no connection needed

| Object | What it does to Alfred |
|---|---|
| Banana skin | He slides, sometimes right into the next trap |
| Rake | The handle does the rest |
| Bucket of water | Falls from a door and leaves a slippery puddle |
| Cream pie | He cannot see a thing |
| Glue | He stays put, which makes him a perfect target |
| Whoopee cushion | Needs an armchair, and some patience |

The others are the stool, the ball, the pebble and the marbles.

## 1986 mode

One option shows the house in big pixels, with the 27 colours of the Amstrad CPC.

![The same house in 1986 mode](docs/images/pixels-1986.jpg)

ONE was written by Gil Espeche at EH Services, which later became Titus. This game keeps the 30 rooms seen from the side, the ten numbered pockets and the butler who turns red. All the code, models and sounds were made again, and nothing comes from the original.

## Controls

| Action | Touch | Keyboard |
|---|---|---|
| Move | Tap a spot in the house, or use the arrows | ← → |
| Jump | Jump button | Space or ↑ |
| Take the stairs, hide, pick a trap back up | Red button | Enter or ↓ |
| Lay or throw an object | Tap its pocket | 1 to 0 |

The interface is in French.

## Run it

You only need Node 20 or later. There is nothing to install and no build step.

```bash
npm start
npm test
```

`npm start` prints an address you can also open on a phone connected to the same Wi-Fi. `npm test` checks the rules and lets a bot play every level.

## How it works

- [`src/game.js`](src/game.js) holds all the rules and knows nothing about the display.
- [`src/items.js`](src/items.js) and [`src/levels.js`](src/levels.js) hold the objects and the levels. That is where the difficulty is set.
- [`src/kit.js`](src/kit.js), [`src/perso.js`](src/perso.js) and [`src/maison.js`](src/maison.js) model the characters and the house in code, with three.js. No 3D file is loaded.
- [`src/audio.js`](src/audio.js) synthesises the music and the sound effects.
- [`tools/equilibre.js`](tools/equilibre.js) plays 60 games per level to measure the difficulty.

When you change a game file, raise `CACHE` in `sw.js` so that players get the new version.

## Build the Android app

```bash
npm run apk
```

You need the Android SDK. The APK lands in `android/app/build/outputs/apk/release/`, runs on Android 7 or later and asks for no internet access.

Without a key, the APK is signed with your machine's debug key. To use your own, create `android/cle.properties` with `fichier`, `alias` and `motdepasse`. Git ignores that file, so keep a copy elsewhere.

## Credits and rights

Game by Léïa Percherancier ([Altaxia](https://www.altaxia.fr)).

Music: *In the Hall of the Mountain King*, Edvard Grieg (public domain). 3D engine: three.js (MIT). Fonts: Spicy Rice and Grandstander (SIL Open Font License).

No open source licence. You are welcome to read the code; please ask before reusing it.
