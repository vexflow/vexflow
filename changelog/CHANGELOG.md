# 5.12.0

- **Guitar parts.** Engrave timed bends and tied releases on a pitched staff. H and P appear on the selected slurs, and chromatic slides clear accidentals. String-specific palm muting and let-ring lines continue across system breaks. TAB accepts crescendo and diminuendo wedges, including niente tips. [Continuous layout](https://github.com/vexflow/vexflow/blob/5.12.0/docs/easyscore.md)
- **Fretted instruments.** Keep the stopped fret and touch point of an artificial octave harmonic on the same string. Describe a tremolo-arm motion with a signed pitch change, an instrument ID and exact timing. [Guitar notation](https://github.com/vexflow/vexflow/blob/5.12.0/docs/vf6/m8-guitar.md)
- **TAB lettering.** Hammer-ons, pull-offs and slides keep separate connectors. Matching techniques can share one label. The layout measures bend amounts in the selected font and keeps letters clear of nearby amounts and accents. For direct drawing, call `TabTie.layoutLabels()` after formatting. Factory and EasyScore handle this automatically.
- **Build tools.** Update semver, minimatch and glob. Use Grunt’s built-in file deletion and Node’s recursive copy for release tooling.
- Browse the [5.12.0 quality report](https://vexflow.com/reports/5.12.0/), [guide](https://vexflow.com/guide/) and [test gallery](https://vexflow.com/tests/).

# 5.11.0

- **Smaller npm download.** The production tarball is 2.33 MiB compressed, down from 11.24 MiB in 5.10.1. TypeScript declarations no longer repeat embedded font data. The tarball includes the production code, types, and license notices.
- **Choosing a bundle.** Use `vexflow/bravura` for standard notation with Bravura and both weights of Academico, `vexflow` for all six font faces, or `vexflow/core` to supply your own fonts. All three retain their CommonJS, ESM, and standalone script entry points. [Installation guide](https://vexflow.com/guide/#lesson/setup)
- **Debugging and examples.** If you used an npm CDN for debug builds, source maps, or demo pages, use the [hosted test gallery](https://vexflow.com/tests/) or [build the tagged source](https://github.com/vexflow/vexflow/blob/5.11.0/docs/build.md#browse-the-visual-tests). CI installs the packed artifact and verifies its exports, declarations, browser fonts, and 2.5 MiB compressed size budget.
- Browse the [features](https://vexflow.com/features/), [PDF editions](https://vexflow.com/pdfs/), [What's New?](https://vexflow.com/reports/whatsnew/), and [5.11.0 quality report](https://vexflow.com/reports/5.11.0/).

# 5.10.1

- **Slurs.** TAB slurs clear the first fret after a system break. Pitched slurs can try the opposite side in a crowded bar or find a nearby attachment when the score specifies a side. [A4 guitar part](https://github.com/vexflow/vexflow/issues/471#issuecomment-7120481849) · [Violin and piano examples](https://github.com/vexflow/vexflow/issues/473#issuecomment-7120483971)
- **Paired staves.** Harmony layout measures ordinary and grace TAB frets. Staff spacing accounts for facing tuplet numerals and brackets, and inward hairpins clear the notes along their own span. [Harmony](https://github.com/vexflow/vexflow/issues/472#issuecomment-7120482824) · [Tuplets](https://github.com/vexflow/vexflow/issues/476#issuecomment-7120486638) · [Hairpins](https://github.com/vexflow/vexflow/issues/475#issuecomment-7120485791)
- **Bar-edge directions.** Several directions at the same bar edge keep their written order and separate selection targets on screen and in printed parts. [Direction examples](https://github.com/vexflow/vexflow/issues/474#issuecomment-7120484886)
- Browse the [user guide](https://vexflow.com/guide/), [features](https://vexflow.com/features/), [test gallery](https://vexflow.com/tests/), [PDF editions](https://vexflow.com/pdfs/), [What's New?](https://vexflow.com/reports/whatsnew/), and [5.10.1 quality report](https://vexflow.com/reports/5.10.1/).

# 5.10.0

- **Score layout.** Fit staves and systems using the horizontal extent of their ink. Give headings, chord diagrams and swing equations measured space above an indented first system. Align verses, harmony and timed directions through reflow. [Layout guide](https://github.com/vexflow/vexflow/blob/5.10.0/docs/score-layout.md)
- **Notes and expression.** Keep beams and tuplets with their active voices, route slurs around chords and TAB frets, and attach fingerings and accidentals to individual pitches. Rolled chords now report the wave and arrowhead bounds before drawing. [Engraving examples](https://github.com/vexflow/vexflow/issues/457) · [Rolled chords](https://github.com/vexflow/vexflow/issues/467)
- **Parts and interaction.** Anchor an inline ossia or traditional pedal sign to a musical event. Track an individual head across notation, TAB and printed cues, and reuse typed-note engraving callbacks in an extracted part. [Selection examples](https://github.com/vexflow/vexflow/issues/465#issuecomment-7115615292)
- **Guide and tooling.** The guide now teaches EasyScore through a sequence of editable examples. The illustrated report restricts exhibit and source links, the standalone score reader packages its scripts as separate resources, and CI audits both dependency lockfiles.
- Browse the [user guide](https://vexflow.com/guide/), [features](https://vexflow.com/features/), [test gallery](https://vexflow.com/tests/), [PDF editions](https://vexflow.com/pdfs/), [What's New?](https://vexflow.com/reports/whatsnew/), and [5.10.0 quality report](https://vexflow.com/reports/5.10.0/).

# 5.9.0

- **Guitar and banjo.** Rotate chord frames, look up guitar voicings by chord symbol and tuning, and write for a five-string banjo with a short drone string. Half-step-down guitar tuning now gives E♭ on the open sixth string.
- **Instrument parts.** Print a concert harp’s seven-pedal setting or only the changes at an entrance. Show accordion reed registers, flute fingerings and moving trill keys. Align percussion sticking through system breaks and expand named Highland pipe ornaments into grace notes. [Harp lesson](https://vexflow.com/guide/#lesson/instrument-signs)
- **Pitch and early notation.** Place custom key signatures by written pitch and clef, select edition-specific makam signatures, and assign four-shape noteheads by scale degree. Engrave French and German lute tablature, four-line chant with square neumes, white mensural long values, interstaff Mensurstriche and Kievan half notes. [Historical notation lesson](https://vexflow.com/guide/#lesson/early-notation)
- Browse the [illustrated feature catalog](https://vexflow.com/features/), [user guide](https://vexflow.com/guide/), [test gallery](https://vexflow.com/tests/) and [PDF editions](https://vexflow.com/pdfs/). See [What's New?](https://vexflow.com/reports/whatsnew/) and the [5.9.0 quality report](https://vexflow.com/reports/5.9.0/).

# 5.8.0

- **Rhythm and parts.** Staves can follow independent meters across the same musical span. Tuplets can cross measure boundaries. Conductor scores can condense two players onto one stave, and quoted cues can transpose into the receiving instrument’s written key. Ossias can span several measures. [Continuous scores](../docs/vf6/m4.md) · [Parts and publication](../docs/vf6/m5.md)
- **Expression.** Engrave half-dashed slurs, wavy glissandi, French-style beams, flared hairpins, timed niente markings, parenthesized turns and pitched trills. Dashed ties and laissez vibrer ties attach to individual chord heads. [EasyScore](../docs/easyscore.md)
- **Notation.** Add dashed, dotted and double-heavy barlines, double-octave clefs, bracketed editorial accidentals, and shared accidentals at coincident unisons. Align stanza numbers and give figured-bass rows independent continuation lines. Guitar chord frames can show left-hand fingering, and tablature can place fingering and string numbers beside the fret. [Text and lyrics](../docs/text-and-lyrics.md)
- **Rendering safeguards.** SVG rendering filters script-capable attributes. Dashed-line drawing and beam slope fitting validate their inputs and bound the work they perform. [SVG attributes](https://github.com/vexflow/vexflow/pull/405) · [Dashed lines](https://github.com/vexflow/vexflow/pull/440) · [Beam slopes](https://github.com/vexflow/vexflow/pull/441)
- Explore the [user guide](https://vexflow.com/guide/), [test gallery with five refreshed demos](https://vexflow.com/tests/) and [PDF editions](https://vexflow.com/pdfs/). See the [5.8.0 quality report](https://vexflow.com/reports/5.8.0/) and [What's New?](https://vexflow.com/reports/whatsnew/).

# 5.7.0

- **Lead sheets and piano.** Chord symbols reserve space across barlines. Structured harmony transposes both the root and slash bass while preserving the quality. A beamed piano chord can split its heads between staves and share a single stem. [Harmony](../docs/chord-symbols.md#transposing-harmony) · [Sheet layout](../docs/sheets-and-themes.md)
- **Beams and tremolos.** Ordinary beams can cross a barline and split when the score wraps. Measured feathered beams fan left or right and retain the written rhythm. Alternating tremolos support one to four strokes between matching written quarter, half or whole notes. [Continuous scores](../docs/vf6/m4.md) · [Feathered beams](../docs/vf6/m8.md) · [Alternating tremolos](../docs/vf6/m6.md)
- **Expression and lyrics.** Niente hairpins carry a circle at the closed musical endpoint. A straight glissando can join selected chord heads across systems. Two syllables on one attack can share an undertie. [Continuous spans](../docs/vf6/m4.md) · [Lyric elision](../docs/text-and-lyrics.md#two-syllables-on-one-note)
- **Guitar.** A bend can rise on one string, hold through a tie and release on a later attack. [Guitar notation](../docs/vf6/m8-guitar.md)
- Try the [editable feathered beam](https://vexflow.com/guide/#playground/feathered-group). The [user guide](https://vexflow.com/guide/) now houses the former Explorer examples. Browse the [visual comparisons](https://github.com/vexflow/vexflow/issues/374) and [5.7.0 quality report](https://vexflow.com/reports/5.7.0/).

# 5.6.1

- TAB clefs now fit between the outer strings and center on the actual tablature stave. Four-string instruments use the four-string clef glyph. Numeric, common, and cut time signatures also center on the strings.
- The [user guide](https://vexflow.com/guide/) and [test gallery](https://vexflow.com/tests/) share the VexTab guide’s typography and colors. Their deployments reuse unchanged assets so browsers can keep them cached between releases.
- Browse the [PDF score library](https://vexflow.com/pdfs/), see the tablature changes in [What's New?](https://vexflow.com/reports/whatsnew/), or inspect the [5.6.1 code quality report](https://vexflow.com/reports/5.6.1/).

# 5.6.0

- Chord roots use 14 pt Academico, lyrics use 12 pt, and tab frets use 11 pt. Grace frets, stroke arrows, and technique labels have room around two-digit frets. See both arrow conventions in [Patio al alba](https://github.com/vexflow/vexflow/blob/5.6.0/tests/scores/falseta.js).
- EasyScore can tie a fret on a specific string across a system break and carry repeat endings into an extracted guitar part. Structured notes and rhythmic tab now engrave their written augmentation dots.
- Lead sheets preserve authored barlines and time-signature visibility in print. Rest ledger lines follow explicit rest positions, and rhythm slashes use Bravura’s stem anchors.
- Explore the [user guide](https://vexflow.com/guide/), [test gallery](https://vexflow.com/tests/), and [PDF score library](https://vexflow.com/pdfs/).
- See [What's New?](https://vexflow.com/reports/whatsnew/) and the [5.6.0 code quality report](https://vexflow.com/reports/5.6.0/).

# 5.5.0

- Preserve EasyScore note decorations in printed scores, parts, and cues with `PublicationOptions.noteHooks`. Invisible pointer targets no longer affect page breaks.
- Set the size of lyrics and other text on continuous spans with `labelFontSize`. The layout measures the label before choosing system breaks.
- Explore interactive guitar, jazz, percussion, and microtonal arrangements in the [test gallery](https://vexflow.com/tests/). The opening score features the first 24 bars of Chopin’s Ballade No. 3.
- Generate print editions of Petzold’s Minuet, Bach’s Fugue, and Chopin’s Ballade with `npm run pdf`. The generated PDF index links each score to its source.
- Read the [5.5.0 code quality report](https://vexflow.com/reports/5.5.0/).

# 5.4.0

- Lay out lyrics, curves, and markings across a system. Break continuous scores into systems, then paginate full scores and individual parts for print.
- Add instrument profiles and playable reference scores. The guitar studies show how to lay out bends, slides, and other gestures in tablature.
- Expose a renderer-independent score reader for accessible navigation. Qualify web rendering in Chromium, Firefox, and WebKit.
- Learn VexFlow through progressive, editable examples in the [user guide](https://vexflow.com/guide/). Browse the [visual tests and example scores](https://vexflow.com/tests/).
- Read [What's New?](https://vexflow.com/reports/whatsnew/) and the [5.4.0 code quality report](https://vexflow.com/reports/5.4.0/).

# 5.3.0

## Engraving

- Add score-local engraving profiles for SMuFL stem anchors, beam thickness, and clearance.
- Expose positioned glyph and beam bounds through `measureEngraving()`.
- Add opt-in optical spacing and contour-aware beam slopes. Improve beam clearance in multi-voice passages.
- Separate overlapping voices and altered unison noteheads, keeping accidentals, dots, and ledger lines with their notes.
- Improve grace-note spacing and slur endpoints. EasyScore can track accidentals in the order of before-graces, host notes, and after-graces.
- Let tuplets display a ratio independently of playback timing. Improve bracket clearance around ornaments and articulations.
- Correct slur opening directions and separate simultaneous guitar bends on different strings.

## Visual test gallery

- Open the gallery on a module index with nine example scores. Each score links to its live rendering and source.
- Load previews as readers move through the carousel. Run individual test modules from the index or the full suite at `tests/all.html`.

# 5.2.0

## EasyScore

- Add the first typed composition slice: `EasyScore.create()`, annotation/tie constructors, attachment, systems, styling, and drawing.
- Add pure notation parsing with source diagnostics and rollback for failed strict construction and measure requests.
- Apply native note options and voice modes, meter objects, resolution, and softmax settings.
- Support validated articulation aliases, codes, and glyphs. Unknown names no longer silently become staccato.
- Preserve legacy non-throwing parsing, custom builders, and commit hooks.
- Add a user guide, Explorer examples, feature coverage checklist, and native-rendering parity tests.
- Add score-local ID lookup and source provenance, with duplicate checks, rename tracking, and reset/rollback cleanup.
- Adopt native notes, modifiers, and standalone drawables with explicit roles and ownership checks.
- Select parsed notation from Explorer clicks without guessing ambiguous or stale editor locations.

- Add typed note sequences, percussion heads, native modifier helpers, and single-owner grace/subnote groups.
- Add pure extension validation, Sheet access, and synchronous construction batches.
- Preserve native dot and parenthesis fonts without requiring a browser document in Node.
- Add rhythm and relationship helpers, tablature and staff constructors, and structured composition with explicit responsive layout policies.
- Preserve clef state across composed key changes and resolve automatic stems for complete beam groups.

## Notation

- Add strict proportional spacing for shared rhythmic timelines.

## Interactive guide

- Add Quickstart, EasyScore, native API lessons, and an editable playground with bundled assets.
- Reuse the loaded VexFlow runtime and fonts across lesson and playground navigation.
- Add browser coverage for navigation, editing, exports, mobile layouts, and asset reuse.

## Development

- Add EasyScore consumer-package and declaration checks.
- Consolidate build, testing, release, and upload instructions.

# 5.1.2

## Notation

- Add opt-in chord-symbol kerning for Academico/Bravura and Petaluma Script/Petaluma.
- Support custom kerning profiles with shared Canvas/SVG positioning and stable script bounds.
- Add an Explorer comparison for chord kerning.

## Testing and deployment

- Add `npm run tests:upload` to publish the complete visual test gallery to `vexflow.com/tests/`.
- Bundle QUnit, the test library, source maps, and fonts with no runtime CDN dependency.
- Share the Explorer's verified upload path, immutable assets, and short HTML cache.
- Test the standalone gallery, filtering, and deployment behavior in CI.

## Security and tooling

- Update development dependencies and remove vulnerable transitive packages.
- Use argument arrays for release commands and reject invalid version inputs.
- Render uploaded font metadata as text instead of HTML.
- Update CI actions and pin Node 26.13.1. Use read-only permissions and audit dependencies in CI.

# 5.1.1

## Fixes and performance

- Cache repeated text measurements with bounded storage and clear cached metrics when fonts change.
- Keep copied metrics and styles independent without deep-cloning unrelated state.
- Document UTF-8 encoding in the HTML setup example.

## Explorer

- Use a compact layout with an 80% preview and the inspector beside the score.
- Add locally bundled CodeJar editing and Prism syntax highlighting.
- Format all examples consistently and add explanatory comments.
- Fix the keyboard shortcut regression test and isolate browser state between tests.

# 5.1.0

## Features

- Add `Sheet` and `EasyScore.measures()` for multi-measure scores that wrap to a chosen width.
- Add retained Factory drawing and inherited score styles for reflow and theme changes.
- Add portable SVG export with text and music glyphs converted to paths.
- Add separate text-font selection and explicit lyric baselines.
- Add optional repeat brackets, more key signatures, and tuplet label suffixes.
- Support longa, maxima, and 256th, 512th, and 1024th note durations.
- Add the VexFlow Explorer with editable examples, a glyph atlas, and visual inspection tools.

## Fixes

- Fix native ESM imports and package entry points.
- Correct accidental ordering across voices and rest collisions.
- Improve grace-note spacing, pedal placement, and ties near lyrics.
- Fix nested tuplet timing and refresh voice totals when durations change.
- Improve bounding boxes and keep repeated drawing stable.
- Correct stem placement on cross noteheads.
- Reject malformed durations, meters, and fractions. Protect Registry indexes from prototype-related keys.
- Update dependencies, including critical security fixes in development tooling.

## Upgrade notes

- `setTuplet()` now replaces existing tuplets. Use `addTuplet()` to stack them.
- `getTupletStack()` returns a readonly array in TypeScript. Use the tuplet methods to change it.
- `resetTuplet()` is deprecated. Use `removeTuplet()` or `clearTuplets()`.
- Text now prefers a text font. Call `setTextFonts()` after `setFonts()` to choose a custom face.
- Invalid inputs may now throw instead of being accepted. Layout fixes can change existing renderings.

## Development

- Add geometry, overlap, color, and image-difference regression checks.
- Add rendering benchmarks and update the Node/jsdom test setup.
- Keep explorer output and generated reports out of the npm package.

# 5.0.0

- `vex.ts` and `flow.ts` modules are merged into vexflow.ts, which exports the `VexFlow` class.

# 4.0.1

Detailed changes are listed on the wiki: https://github.com/0xfe/vexflow/wiki/Changelog-ver-4.0

## Features

- VexFlow is written in **TypeScript** with a ES6 target.
- Supports ES module in addition to CommonJS environments.
- Improved automatic layout of notes.
- Improved handling of music fonts and text fonts.
- Supports lazy loading of music fonts.
- Improved `setFont(...)` method in Element class.

## Breaking

- The tsconfig.json `compilerOptions.target` has been updated to ES6 / ES2015.
- `Stave.setNumLines(n: number)` requires a number. Previously, a string would also work. See: [stave.ts](https://github.com/0xfe/vexflow/blob/master/src/stave.ts) and [#1083](https://github.com/0xfe/vexflow/issues/1083).
- `Note.addModifier(modifier: Modifier, index?: number): this` now throws a RuntimeError if the parameters are reversed.
- `TickContext.getTickableForVoice(voiceIndex: number): Tickable` was previously named `getTickablesForVoice(voiceIndex: number): Note`. We removed the `s` because the method returns a single Tickable. You will need to update calls to this function if you are upgrading from a build from between April 2020 to August 2021.
- `Element` and its subclasses have a static `CATEGORY` string property, used by VexFlow internally to differentiate objects. This string has been standardized to be singular, with UpperCamelCase capitalization.
  - Examples:
    - `Accidental.CATEGORY` is now `'Accidental'` instead of `'accidentals'`.
    - `Modifier.CATEGORY` is now `'Modifier'` instead of `'none'`.
- **ChordSymbol**
  - `ChordSymbol.NO_TEXT_FORMAT` was previously named `ChordSymbol.NOTEXTFORMAT`.
  - `ChordSymbol.metrics` was previously named `ChordSymbol.chordSymbolMetrics`.
- `StaveNote.LEDGER_LINE_OFFSET` was previously named `StaveNote.DEFAULT_LEDGER_LINE_OFFSET`.
- **Fonts**

  - `TextFontMetrics` has been merged into `FontGlyph` due to substantial overlap.
  - `Flow.NOTATION_FONT_SCALE` was previously named `Flow.DEFAULT_NOTATION_FONT_SCALE`.
  - `setFont(...)` in `CanvasContext` and `SVGContext` previously took arguments: `family`, `size`, `weight`. The `weight` argument allowed strings like `'italic bold'`. This no longer works, and `'italic'` must now be passed into the `style` argument.

- **Build Process**
  - Gruntfile environment variable `VEX_DEVTOOL` was previously named `VEX_GENMAP`. This environment variable sets the [webpack devtool configuration option](https://webpack.js.org/configuration/devtool/).

# 3.0.9 / 2020-04-21

- Support [Bravura](https://github.com/steinbergmedia/bravura), the reference font for [Standard Music Font Layout](https://w3c.github.io/smufl/latest/index.html).

# 1.2.84 / 2017-08-01

- `Accidental.ApplyAccidentals()` no longer breaks on `Notes` that ignore ticks (ie: `TimeSigNote`)
- `Accidental.applyAccidentals()` now applies accidentals to `GraceNotes`
- Fix a `BoundingBox#mergeWith` case when one box contains another
- Fix blurry canvas rendering on retina screens
- Rebuild noteheads after `StaveNote#setKeyLine` is called
- Ensure `StaveNote.extraLeftPx` and `StaveNote.extraRightPx` get recalculated in `StaveNote#reset`
- `Factory` exposes a lot more elements -- **API is subject to change**
- `Factory` constructor `options.renderer.selector` renamed to `options.renderer.elementId` to more appropriately reflect the what the string represents
- Sori and koron microtonal accidentals have been added
- Tests have been refactored to use `Factory` and `EasyScore`
- The font transformation tool (`transform.html`) has been refactored, and generates a font by combining both the `Gonville` and `Microtonal` fonts.
