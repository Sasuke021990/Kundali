# Illustration prompts for the pastel restyle

Twenty-two pictures, made on 18 December 2026 with the local ComfyUI and kept in
`mobile/assets/illustrations/` as WebP. This file records exactly how each was
made, so any one can be made again or matched by a new one.

## How they were made

- **Model:** Qwen Image 2.1 Turbo (`qwen_image_2.1_turbo_int8_convrot`), with the
  `qwen3vl_8b_int8_convrot` text encoder and `qwen_image_2.1_vae_bf16`, as in the
  saved workflow `qwen21TurboGenerate.json`.
- **Sampling:** SamplerCustom, euler, CFG 1, the turbo's eight-step sigma list
  `1.0, 0.978453, 0.95418, 0.926626, 0.89508, 0.845148, 0.704534, 0.414568, 0`.
- **Seed:** 424242 for every picture except `area-partnership`, which uses
  424243 (424242 gave the man a warmer skin than asked).
- **Size:** HD. Squares 1024 x 1024, scenes 1344 x 928.
- **Transparency:** Qwen Image 2.1 draws an alpha channel itself when the prompt
  is wrapped like this:
  `This is an RGBA format image with transparency. <prompt>. The image has an alpha channel and a transparent background.`
- **Prompt:** the wrapper, then the shared style, then either the people line or
  the nobody line, then the picture's own subject.
- **Saved:** PNG from ComfyUI, then WebP at quality 85 (alpha 90) for the app.
  The 22 come to about 3.6 MB.
- **Centred after saving:** each square picture is cropped to its subject and
  centred again. Round planets are sized by their solid body to 74% of the
  side inside a soft round edge (Surya and Rahu, square clouds when made, get
  the round edge first; Guru's body is found by its yellow, as its glow spreads
  sideways). Shani and Ketu fill 92% by their outline, the area pictures 94%,
  the welcome 96%. The wide scenes are left as made.

## Shared style

```
beautiful modern anime illustration, high quality anime background art, soft cel shading, delicate clean line art, dreamy pastel lighting with a soft glow, palette of lavender, peach, mint green, butter yellow and sky blue with deep indigo accents, gentle sparkles, elegant and charming, centred composition, no text, no letters, no watermark
```

## People line (pictures that show people)

```
young Indian adults in their twenties with fair skin and Indian features, expressive large anime eyes, graceful, modest Indian clothing such as kurta, saree and dupatta, small details like jasmine flowers in the hair, a small bindi and delicate gold jewellery
```

The first set said warm brown skin; every people picture was made again with
fair skin when the pictures began to follow the profile's sex.

## Man line (pictures of one man)

Used in place of the people line for the male area pictures, so the model draws
no flowers or bindi on him.

```
a young Indian man in his twenties with fair skin and Indian features, expressive large anime eyes, graceful, modest Indian clothing such as a kurta, no flowers in his hair, no bindi
```

## Richer style (the nine people pictures)

Added after the shared style for the nine people pictures, which were made
again to be more magical:

```
magical atmosphere, rich detail, glowing rim light, cinematic composition, floating sparkles and fireflies, vivid yet soft pastel colours
```

## Nobody line (scenes, objects and planets)

```
no people, no person, no character, no face
```

Without the nobody line the model adds a young woman to scenes and planets.

## The pictures

### Welcome (first run)

Shown above the first-run form.

**`welcome.webp`** · 1024 x 1024 · people line · richer style · shown before any sex is known, so a couple
```
a young Indian man in a white kurta and a young Indian woman in a coral kurta with a mint dupatta, meditating side by side on a soft floating cloud, eyes closed and serene smiles, a huge glowing full moon behind them, stars joined into the shape of a lotus in the sky, small glowing diyas floating in the air
```

### Tab headers (scenes)

Shown at the top of Today, Future and Match.

**`today.webp`** · 1344 x 928 · nobody line
```
a breathtaking calm sunrise landscape, a warm golden sun rising over soft rolling mint green hills, glowing pastel clouds, a pink lotus on still water reflecting the light, inside a soft rounded frame shape
```

**`future.webp`** · 1344 x 928 · nobody line
```
a calm night scene inside a soft rounded frame shape, a glowing crescent moon, three small pastel planets and twinkling stars above soft lavender clouds, deep indigo sky, a few tiny glowing diya lamps floating like lanterns
```

**`match.webp`** · 1344 x 928 · people line · richer style
```
a young Indian couple sitting together on a swing hanging from a glowing crescent moon among the stars, she in a lavender saree with jasmine in her hair, he in a mint kurta, a delicate thread of tiny glowing stars joining their hands, paper lanterns floating below in the night sky
```

### Life areas (tiles)

One per area card on the Life tab. Self, Career and Health come in a male and a
female version; the Life tab shows the one that matches the shown profile's sex.

**`area-self-male.webp`** · 1024 x 1024 · man line · richer style
```
a young man sitting cross-legged on a giant floating pink lotus over a still lake at dawn, one hand on his heart, eyes closed and a calm smile, a soft golden aura around him, wearing a white kurta and a cream shawl, fireflies and mint green mist around him
```

**`area-self-female.webp`** · 1024 x 1024 · people line · richer style
```
a young Indian woman sitting cross-legged on a giant floating pink lotus over a still lake at dawn, one hand on her heart, eyes closed and a gentle smile, a cream kurta with a mint green dupatta flowing in the breeze, jasmine flowers in her long braid, a soft golden aura, fireflies and mint green mist around her
```

**`area-money.webp`** · 1024 x 1024 · nobody line
```
a small neat stack of shiny gold coins beside a brass kalash pot with a young green plant growing from it, a few orange marigold flowers, soft butter yellow clouds behind
```

**`area-home.webp`** · 1024 x 1024 · nobody line
```
a small cosy Indian house with a rounded roof and a warm lit window, a tulsi plant in a clay pot by the door, a colourful rangoli pattern on the doorstep and a glowing diya, soft peach clouds behind
```

**`area-partnership.webp`** · 1024 x 1024 · people line · richer style · seed 424243
```
a young Indian couple on a rooftop at dusk strung with warm fairy lights, both with light fair complexions, the young man in a mint kurta pointing up at a shooting star, the young woman in a soft yellow saree with jasmine in her hair, her dupatta flowing in the breeze, both smiling with wonder, soft lavender evening light on their faces
```

**`area-career-female.webp`** · 1024 x 1024 · people line · richer style
```
a confident young Indian woman in a powder blue kurta with a laptop bag on her shoulder, seen from behind and slightly to the side, climbing glowing floating steps through pastel clouds, moving upwards to a golden flag on a small floating island at the top, sunrise rays and birds in flight
```

**`area-career-male.webp`** · 1024 x 1024 · man line · richer style
```
a confident young man in a sky blue kurta with a leather satchel on his shoulder, seen from behind and slightly to the side, climbing glowing floating steps through pastel clouds, looking up with a determined smile, moving upwards to a golden flag on a small floating island at the top, sunrise rays and birds in flight
```

**`area-health-female.webp`** · 1024 x 1024 · people line · richer style
```
a young Indian woman with a long dark braid doing a gentle morning stretch on a rooftop garden at sunrise, both arms raised softly overhead, eyes closed and a happy smile, a sage green kurta and cream trousers, tulsi plants and orange marigolds in clay pots, a brass water pot, butterflies and warm golden light
```

**`area-health-male.webp`** · 1024 x 1024 · man line · richer style
```
a young man doing a gentle morning stretch on the stone steps of a riverside ghat at sunrise, both arms raised softly overhead, eyes closed and a calm smile, a sage green kurta and cream trousers, birds flying over the river, soft mist on the water and warm golden light
```

### Planets

Used on the Life chapters and Shani cards. Each is a planet alone, never a figure.

**`planet-surya.webp`** · 1024 x 1024 · nobody line
```
the Sun alone as a beautiful glowing golden celestial disc with soft radiant rays and warm light, tiny sparkles around it
```

**`planet-chandra.webp`** · 1024 x 1024 · nobody line
```
the Moon alone as a beautiful glowing pale silver crescent with a soft lavender halo, tiny stars around it
```

**`planet-mangala.webp`** · 1024 x 1024 · nobody line
```
the planet Mars alone as a beautiful glowing coral red celestial orb with soft craters, tiny stars and stardust around it
```

**`planet-budha.webp`** · 1024 x 1024 · nobody line
```
the planet Mercury alone as a small beautiful glowing mint green celestial orb with soft swirls, tiny stars around it
```

**`planet-guru.webp`** · 1024 x 1024 · nobody line
```
the planet Jupiter alone as a large beautiful glowing butter yellow celestial orb with soft horizontal bands, tiny stars around it
```

**`planet-shukra.webp`** · 1024 x 1024 · nobody line
```
the planet Venus alone as a beautiful glowing pearl white and soft pink celestial orb with a gentle shine, tiny stars around it
```

**`planet-shani.webp`** · 1024 x 1024 · nobody line
```
the planet Saturn alone as a beautiful glowing celestial orb, deep blue violet surface with soft bands, a tilted shimmering lavender ring, tiny stars and stardust around it
```

**`planet-rahu.webp`** · 1024 x 1024 · nobody line
```
a beautiful solar eclipse alone, a dark indigo disc with a glowing lavender ring of light around its edge, tiny stars around it
```

**`planet-ketu.webp`** · 1024 x 1024 · nobody line
```
a beautiful glowing comet alone, a bright round head with a long soft curved peach and lavender tail, tiny stars around it
```
