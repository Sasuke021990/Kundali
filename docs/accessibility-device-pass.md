# Accessibility: the pass that needs a device

Everything a test can see is pinned in the suite. This file is the rest: the
checks that need a real phone, a real screen reader, and a person listening.

Nothing here has been done. The static audit that preceded it is recorded at
the end, so you know what is already covered and need not re-check it.

## Why a device is required

Three things no test in this repo can observe:

- **What a screen reader says.** The suite asserts that a role and a name
  exist. It cannot hear the order they are read in, whether two elements run
  together into one phrase, or whether a label matches what is on screen.
- **Layout under font scaling.** `jest-expo` renders at one text size. A row
  that fits at the default size can push its second column off the screen at
  the largest, and the suite renders both identically.
- **Focus.** Nothing in the suite models focus: not where it lands when a
  modal opens, not where it returns when one closes, not whether a gesture
  can reach an element at all.

## Setup

- iOS: Settings → Accessibility → VoiceOver. Add it to the Accessibility
  Shortcut (triple-click the side button) before you start, or you will be
  unable to navigate out of it comfortably.
- Android: Settings → Accessibility → TalkBack.
- Largest text: iOS Settings → Accessibility → Display & Text Size → Larger
  Text, with "Larger Accessibility Sizes" on and the slider at maximum.
  Android: Settings → Display → Font size, maximum.
- Dark mode: both platforms, Settings → Display.

Run the app with `npx expo start` from `mobile/` and open it on the device.
The emulator is not a substitute for VoiceOver or TalkBack behaviour, and no
emulator or `adb` is installed on the machine this audit ran on.

## 1. Heading navigation

Twelve card titles were made headings in this pass; two were deliberately
left as buttons.

- On each tab, use the rotor (iOS: rotate two fingers → Headings) or
  TalkBack's heading navigation and swipe through. Each card should announce
  once, by its own title.
- **Today's period card** and **the Future timeline** announce their titles as
  buttons, not headings, because the title is the glossary link. Confirm this
  is tolerable in use: a reader jumping by heading will skip those two cards
  entirely and must swipe to them.
- Confirm no heading is announced twice, and that the screen title is heard
  before the cards under it.

## 2. The glossary sheet

The sheet's backdrop and its tap-swallowing wrapper were taken out of the
accessibility tree in this pass, and the term being defined is now the
sheet's heading.

- Tap any underlined term. Confirm focus moves into the sheet rather than
  staying behind it.
- Confirm the sheet announces: the term, what it is, why it is here, and a
  close button — and nothing unlabelled between them.
- Close it. Confirm focus returns to the term you tapped, not to the top of
  the screen. **This is the most likely failure in this list**: RN's `Modal`
  does not restore focus on its own, and nothing in the code does it either.
- Repeat on Android, where `accessibilityViewIsModal` has no effect and the
  content behind the sheet may still be reachable by swipe.

## 3. The two role pickers on Match

`RolePicker`'s row was the only row in `mobile/src` with no wrap, no flex and
no `justifyContent`; it was given `flex: 1` in this pass. That fix is
unverified — the suite renders one text size.

- At the largest system text size, confirm both pickers are fully visible and
  that neither "The groom" nor "The bride" is clipped or pushed off screen.
- Confirm the selected role is announced as selected, not only coloured.
  Selection is carried by `accessibilityState={{ selected }}` and by an accent
  colour; a reader who cannot distinguish the colour depends entirely on the
  announcement.

## 4. Colour as the only cue

Several places mark a state with colour plus an accessibility state, which
covers a screen reader but not a sighted reader with low colour vision.
Confirm each is still legible in greyscale (iOS: Accessibility → Display &
Text Size → Colour Filters → Greyscale):

- the selected role on Match, and the selected profile in the switcher;
- the accent on an underlined glossary term — this is the only thing marking
  a word as tappable;
- the band word on an area card, and the verdict word on Today.

## 5. The charts

Both chart styles draw with `react-native-svg` and lay 12 labelled
`Pressable` overlays on top, each carrying its house label.

- Confirm each house announces once, with its house number and its contents —
  not as loose planet abbreviations with no house context. react-native-svg
  is not expected to expose its text nodes as accessibility elements, but this
  was not verifiable without a device and is worth hearing directly.
- Confirm the tap target for each house is reachable; they are sized
  `max(MIN_TAP, size / 8)` on the north chart and `max(MIN_TAP, size / 4)` on
  the south, so on a small screen the north chart's cells are the tighter of
  the two.

## 6. Dark mode and the largest text size, every screen

Walk all five tabs in both, including:

- the Chart tab's Ashtakavarga table, which is the widest content in the app;
- a koota row on Match, which carries a score, two values and a sentence;
- the profile form, whose date and place fields open native pickers.

## What the static audit already covers

Not worth re-checking by hand:

- Every `Pressable` in `mobile/src` carries `accessibilityRole`, and every one
  has `MIN_TAP` (44pt) as a minimum height, width, or both.
- Selection and expansion states are carried by `accessibilityState` wherever
  they exist (`ChoiceList`, `ProfileSwitcher`, `RolePicker`, `DashaTimeline`,
  `Button`).
- The expand and collapse hints on the dasha timeline, and the hint on every
  glossary term, are present.
- Decorative rules are `accessible={false}`.
- There are no images or icon-only controls anywhere in the app: every
  control has a text or an explicit label.
- Every interpreted term rendered on screen resolves to a glossary entry, and
  every one of the 48 entries is reachable from a rendered tree.
