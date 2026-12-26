# My little kitten

A lifelike 3D kitten that keeps you company, in the browser. Stroke it, talk to it, throw it some yarn, and watch what it's thinking.

![Marmalade, an orange tabby kitten, batting a ball of yarn](docs/yarn.webp)
![Juniper, a ragdoll kitten, among daisies in the sun](docs/meadow.webp)
![A kitten in a plaid cat bed in front of a log fire](docs/cabin.webp)
![Pebble, a gray kitten with green eyes](docs/gray.webp)
![Inky, a black kitten with copper-gold eyes](docs/black.webp)

![Waffles, a beagle puppy, and Marmalade, a kitten, nose to nose among daisies](docs/visit.webp)

## What you can do

- **Talk to it.** Type or speak. It purrs, trills or meows back, and a thought bubble shows what's on its mind.
- **Stroke it.** Drag over the fur and it leans in and purrs. Tap its nose for a boop.
- **Play.** Wave a feather wand for it to swat, throw a ball of yarn, or feed it a fish treat by hand. Hold the treat high and it stands up for it.
- **Call it over.** Tap the floor and it trots there.
- **Ask for tricks.** Two dozen, including walk, roll over, stretch, wash, pounce, knead, yawn, loaf, zoomies and sleep. Left alone, it chooses for itself.
- **Four kittens.** Marmalade, an orange tabby; Juniper, a ragdoll with blue eyes; Pebble, a plush gray with green eyes; and Inky, jet black with copper-gold eyes.
- **Invite a puppy.** Tap **Friend** and pick one of five from [My little puppy](https://github.com/markplaga/My-little-puppy). The kitten puffs up first, then sniffs noses, rubs against it, washes its ears, goes for its tail, plays tag and curls up beside it. They sort it out by themselves, or you can ask either one. Stroke the visitor, share the toys, or call it by name: “Waffles, roll over”.
- **Six places.** Lounge, log cabin, fireside, meadow, loft and a terrace in Venice. In the cabin the kitten has its own bed by the fire: it walks in, turns round and settles down to sleep. Tap the bed to send it there.
- **Your own light.** Time of day, sun direction, brightness, warmth and lamps.
- **Take its photo** with the camera button and save it.

It remembers you between visits, on your own device.

## Give one as a present

Add this to the address, and the kitten arrives in a white box tied with a red velvet ribbon, with a note:

```
#gift&to=Ann&from=Bo&note=Merry%20Christmas!&cat=ginger
```

`cat` can be `ginger`, `ragdoll`, `gray` or `black`. The words stay in the link and are not sent to the server.

## Run it

```
npm start     # then open http://localhost:8000
npm test      # runs every trick, five minutes of free play, the toys, the talk, all six places and a visiting puppy
```

There is no build step: the page is plain files. To put it online with GitHub Pages, open Settings, then Pages, and choose the `main` branch and the root folder.

## How it's made

- The kitten's body is a mathematical shape, turned into a mesh as the page loads and covered in up to 210,000 strands of fur: long guard hairs over soft curly down, gathered in small locks and lit like real hair.
- Movement comes from a skeleton with springs on every joint. The paws take real steps and stay put on the ground; nothing is a recorded animation.
- Purrs, meows and crunching are made live from scratch, with no recordings.
- As it loads, the page times itself and picks a level of detail the device can draw smoothly.
- In a Claude artifact, Claude can write the kitten's replies. Elsewhere it uses its own built-in ones, and what you type stays on your device. Speaking uses your browser's own speech recognition, which may send audio to the browser's maker.
- The fonts come from Google Fonts. Everything else is in this folder.

## Credits
- three.js 0.170 (MIT).
- Furniture, surfaces: Poly Haven, CC0, through the `fitout-assets` package.
- Surroundings: CC0 HDRIs through `@pmndrs/assets`; the city loft photo is the owner's own.
- The kitten, its rig, movement and sounds are made in code.
