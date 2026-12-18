# Profile sex and pictures that follow it

Date: 18 December 2026. Builds on the pastel restyle
(`2026-12-18-pastel-restyle-design.md`) and its pictures
(`2026-12-18-illustration-prompts.md`).

## Understanding summary

- **What:** a required Male / Female choice when a profile is made, saved with
  the profile. The single-person pictures follow the shown profile's sex: Self,
  Career and Health each come in a male and a female version.
- **Couples stay couples:** Partnership and Match show a man and a woman for
  everyone, and the welcome picture becomes a couple too.
- **Old profiles:** a profile saved before this has no sex; Today asks once,
  "Is Shashi male or female?", with two buttons.
- **Skin tone:** every people picture is made again as Indian with fair skin,
  in the same anime style, with richer, more magical scenes.
- **Why:** so the people in the pictures look like the person reading.
- **Non-goals:** the server never receives the sex; Match keeps its manual
  groom and bride; no reading or wording changes.

## Assumptions

- The sex is kept only on the phone, never sent to the server or logged.
- The phone's database gains one column; old profiles keep everything, with the
  sex empty until Today's question is answered.
- Switching the shown profile switches the pictures to that profile's sex.
- Nine pictures are made, with the same model, seed and style as before, and
  only after the user confirms. They add about 1 MB.

## Decision log

1. **Old profiles are asked once on Today** (chosen) over setting it only in Edit
   profile with female pictures meanwhile: one tap, and the app never guesses.
2. **The welcome picture is a couple** (chosen) over switching it as the form's
   choice is tapped, or keeping one woman: it is shown before any sex is known.
3. **Screens pick pictures by name** (chosen) over the picture component
   reading the shown profile itself: explicit, easy to test, and screens with no
   profile cannot trip over it.
4. **Until a sex is saved, Self, Career and Health show their icons** rather
   than a default sex's picture: the tiles already have this stand-in.
5. **The nine scenes are richer and more magical** at the user's request, with
   modest Indian clothing kept.
6. **Only Male and Female** are offered, as the user asked.

## Design

### 1. Saving the sex

- `Profile` gains `sex: 'male' | 'female' | null`; null only for profiles saved
  before this change.
- Database: schema version 2 adds a `sex TEXT` column to `profiles`. Existing
  rows keep their data with `sex` null.
- Form: a "Sex" row under Name with two pill buttons, Male and Female; the
  chosen pill is indigo, as Match's pickers. Required: Continue stays off until
  one is chosen. The check screen shows it back; editing shows the saved choice.
- Privacy: kept on the phone only; not in any chart request; never logged.
- Screen readers: each pill reads its word and announces when selected.

### 2. Asking old profiles once

- On Today, under the greeting, only when the shown profile's sex is null:
  "Is {name} male or female?", "It sets the pictures in the app.", and two pill
  buttons.
- A tap saves the sex on that profile alone (a new store action that leaves the
  saved chart as it is), the card goes, and the pictures switch at once.
- Each old profile is asked once, when it is shown. The question is on Today
  only.

### 3. The pictures

- Names: `area-self-male`, `area-self-female`, `area-career-male`,
  `area-career-female`, `area-health-male`, `area-health-female` replace the
  three single pictures. Money, Home, Partnership, Match, the welcome and the
  planets keep one name each. 22 names in all.
- `AREA_LOOK` names either one picture or a male and female pair;
  `areaPicture(area, sex)` returns the one to show, or null when the sex is not
  known, which leaves the tile's icon in place. The Life tab passes the shown
  profile's sex to its tiles and full cards.
- Shared style addition for these nine: magical atmosphere, rich detail,
  glowing rim light, cinematic composition, floating sparkles and fireflies,
  vivid yet soft pastel colours. The people line says fair skin in place of warm
  brown skin, and keeps Indian features and modest clothes.

| Picture | Scene |
|---|---|
| Self, male | A young man cross-legged on a giant floating lotus over a still lake at dawn, hand on heart, eyes closed, a soft golden aura, white kurta and cream shawl, fireflies and mint mist |
| Self, female | A young woman on a floating lotus at dawn, hand on heart, a gentle smile, a mint dupatta flowing, jasmine in her braid, fireflies and a soft aura |
| Career, female | A woman in a powder blue kurta with a laptop bag climbing glowing floating steps through pastel clouds to a golden flag on a small floating island, sunrise rays and birds |
| Career, male | The same, a young man in a sky blue kurta with a satchel, looking up with a determined smile |
| Health, female | A morning stretch on a rooftop garden at sunrise among tulsi, marigolds and a brass water pot, butterflies and golden light |
| Health, male | A gentle stretch on a riverside ghat at sunrise, sage green kurta, birds and soft mist over the river |
| Welcome | A young man and woman meditating side by side on a floating cloud, a huge glowing moon behind, stars forming a lotus, floating diyas |
| Partnership | A couple on a rooftop at dusk with fairy lights, he points to a shooting star, her dupatta flows, both smiling |
| Match | A couple on a crescent moon swing among the stars, a thread of tiny stars joining their hands, paper lanterns below |

- Each is centred after it is made, as the others are, and recorded in the
  prompts file.

### 4. Testing

- Database: version 1 moves to 2 keeping every profile with a null sex; a saved
  sex reads back; saving the sex alone keeps the saved chart.
- Form: Continue stays off until a sex is chosen; the chosen pill is selected;
  the check screen shows it; editing shows and keeps it.
- Today: the card shows only for a null sex and names the profile; Male saves
  and hides it; a profile with a sex never sees it.
- Pictures: every name has a file (22); `areaPicture` gives male, female or
  null; the Life tab shows male pictures for a male profile, female for female,
  icons for unknown, on tiles and full cards.
- Privacy: no chart request carries the sex.
- Existing sample profiles gain a sex; Asha is female.
- Full suite and type check before each commit; a sheet of the nine pictures
  sent for review. Not covered: the look on the phone.
