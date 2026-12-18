# Illustration prompts for the pastel restyle

Nineteen pictures, made on 18 December 2026 with the local ComfyUI and kept in
`mobile/assets/illustrations/` as WebP. This file records exactly how each was
made, so any one can be made again or matched by a new one.

## How they were made

- **Model:** Qwen Image 2.1 Turbo (`qwen_image_2.1_turbo_int8_convrot`), with the
  `qwen3vl_8b_int8_convrot` text encoder and `qwen_image_2.1_vae_bf16`, as in the
  saved workflow `qwen21TurboGenerate.json`.
- **Sampling:** SamplerCustom, euler, CFG 1, the turbo's eight-step sigma list
  `1.0, 0.978453, 0.95418, 0.926626, 0.89508, 0.845148, 0.704534, 0.414568, 0`.
- **Seed:** 424242 for every picture.
- **Size:** HD. Squares 1024 x 1024, scenes 1344 x 928.
- **Transparency:** Qwen Image 2.1 draws an alpha channel itself when the prompt
  is wrapped like this:
  `This is an RGBA format image with transparency. <prompt>. The image has an alpha channel and a transparent background.`
- **Prompt:** the wrapper, then the shared style, then either the people line or
  the nobody line, then the picture's own subject.
- **Saved:** PNG from ComfyUI, then WebP at quality 85 (alpha 90) for the app.
  The 19 come to about 3.2 MB.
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
young Indian adults in their twenties with warm brown skin and Indian features, expressive large anime eyes, graceful, modest Indian clothing such as kurta, saree and dupatta, small details like jasmine flowers in the hair, a small bindi and delicate gold jewellery
```

## Nobody line (scenes, objects and planets)

```
no people, no person, no character, no face
```

Without the nobody line the model adds a young woman to scenes and planets.

## The pictures

### Welcome (first run)

Shown above the first-run form.

**`welcome.webp`** · 1024 x 1024 · people line
```
a graceful young Indian woman with long flowing dark hair with jasmine flowers, eyes gently closed and a serene smile, sitting cross-legged in meditation, wearing a coral kurta with gold embroidery, mint green trousers and a light dupatta, a glowing crescent moon and small stars floating around her, soft lavender and peach clouds behind her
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

**`match.webp`** · 1344 x 928 · people line
```
a young Indian couple sitting side by side on a soft cloud, she in a lavender saree with jasmine in her hair, he in a mint kurta, looking up at the night sky, a thin line of tiny glowing stars joining them, a gentle crescent moon above
```

### Life areas (tiles)

One per area card on the Life tab.

**`area-self.webp`** · 1024 x 1024 · people line
```
a young Indian man with wavy dark hair sitting cross-legged with one hand on his heart, eyes closed and a calm smile, wearing a white kurta, small sparkles around him, soft mint green clouds behind
```

**`area-money.webp`** · 1024 x 1024 · nobody line
```
a small neat stack of shiny gold coins beside a brass kalash pot with a young green plant growing from it, a few orange marigold flowers, soft butter yellow clouds behind
```

**`area-home.webp`** · 1024 x 1024 · nobody line
```
a small cosy Indian house with a rounded roof and a warm lit window, a tulsi plant in a clay pot by the door, a colourful rangoli pattern on the doorstep and a glowing diya, soft peach clouds behind
```

**`area-partnership.webp`** · 1024 x 1024 · people line
```
a young Indian man in a pale mint kurta and a young Indian woman in a soft yellow saree with jasmine in her hair, standing side by side under a starry pastel sky, both looking up together at one bright shining star, warm and hopeful mood, soft pink clouds behind
```

**`area-career.webp`** · 1024 x 1024 · people line
```
a confident young Indian woman in a smart powder blue kurta with a laptop bag on her shoulder, seen from behind and slightly to the side, climbing up a short staircase of rounded steps, one foot on the next step, moving upwards towards a small glowing flag at the top of the stairs, soft powder blue clouds behind
```

**`area-health.webp`** · 1024 x 1024 · people line · added with the Health area
```
a young Indian woman with a long dark braid doing a gentle morning stretch at sunrise, both arms raised softly overhead, eyes closed and a calm happy smile, wearing a comfortable sage green kurta and soft cream trousers, standing barefoot on a small rolled-out yoga mat, a soft glowing rising sun behind her, a few fresh green leaves and small sparkles floating around her, soft light green clouds behind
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
