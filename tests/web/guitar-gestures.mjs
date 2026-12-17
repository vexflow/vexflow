// Physical string selection, measured TAB labels, arm timing and octave-touch cues on both renderers.
import assert from 'node:assert/strict';

/** Capture the actual text and paths, including on Canvas where there is no SVG tree to inspect. */
function renderGestures(canvas) {
  const VF = VexFlow;
  const guitar = new VF.FrettedInstrument();
  const position = (str, fret) => ({ str, fret });
  const plain = (fret) => guitar.attack([position(1, fret)], 'q').tab;
  function compose(notes) {
    const host = document.createElement(canvas ? 'canvas' : 'div');
    host.id = 'gestures';
    document.body.replaceChildren(host);
    const score = VF.EasyScore.create({ renderer: { elementId: host.id, width: 840, height: 260 } });
    const composition = score.compose({
      sheet: { width: 340, x: 10, y: 14 },
      staves: [
        {
          id: 'tab',
          kind: 'tab',
          measures: [
            { time: '4/4', clef: 'tab', voices: [{ notes: notes.map((tab, i) => ({ id: 'abcd'[i], tab })) }] },
          ],
        },
      ],
    });
    const ctx = score.factory.getContext();
    const text = [],
      peaks = [],
      curves = [];
    const fill = ctx.fillText,
      quadratic = ctx.quadraticCurveTo,
      cubic = ctx.bezierCurveTo;
    ctx.fillText = function (value, x, y) {
      text.push({ value, x, y, width: this.measureText(value).width });
      return fill.call(this, value, x, y);
    };
    ctx.quadraticCurveTo = function (cx, cy, x, y) {
      peaks.push(x);
      return quadratic.call(this, cx, cy, x, y);
    };
    ctx.bezierCurveTo = function (...args) {
      curves.push(args);
      return cubic.apply(this, args);
    };
    function draw(width) {
      text.length = peaks.length = curves.length = 0;
      composition.sheet.setWidth(width);
      score.draw({ retain: true });
    }
    const ends = (from, to, i = 0, j = i) => ({
      firstNote: composition.getNote(from),
      lastNote: composition.getNote(to),
      firstIndexes: [i],
      lastIndexes: [j],
    });
    return { ctx, score, composition, ends, text, peaks, curves, draw };
  }

  // The incoming chord reverses its head order. P belongs above H even when created first.
  const pair = compose([
    guitar.attack([position(6, 3), position(4, 5)], 'h').tab,
    guitar.attack([position(4, 3), position(6, 5)], 'h').tab,
  ]);
  const pull = pair.score.make.tabTie(pair.ends('a', 'b', 1, 0), 'P');
  const hammer = pair.score.make.tabTie(pair.ends('a', 'b', 0, 1), 'H');
  const chord = [340, 680, 340].map((width) => {
    pair.draw(width);
    const upper = pull.getLabelBounds(),
      lower = hammer.getLabelBounds();
    return {
      gap: lower.y - upper.y - upper.h,
      x: upper.x,
      printed: pair.text.filter((t) => t.value === 'P' || t.value === 'H').map((t) => t.y),
      top: pull.getBoundingBox().y,
      ink: upper.y,
    };
  });
  const slides = [new VF.TabSlide(pair.ends('a', 'b', 0, 1)), new VF.TabSlide(pair.ends('a', 'b', 1, 0))];
  VF.TabTie.layoutLabels(slides);
  const slideGeometry = slides.map((mark) => [mark.getDirection(), !!mark.getLabelBounds(), mark.getRibbonBounds().y]);
  slides.forEach((mark) => mark.setContext(pair.ctx).draw());
  const partials = [
    new VF.TabTie({ firstNote: pair.composition.getNote('a') }, 'H'),
    new VF.TabTie({ lastNote: pair.composition.getNote('b') }, 'P'),
  ];
  VF.TabTie.layoutLabels(partials);

  const bend = (semitones, rise, extra = {}) =>
    guitar.bentAttack([position(1, 7)], 'q', { string: 1, semitones, rise, ...extra }).tab;
  const phrase = compose([bend(0.5, [1, 2]), plain(5), bend(1.5, [1, 3]), plain(5)]);
  const ties = ['P', 'H', 'P'].map((letter, i) => phrase.score.make.tabTie(phrase.ends('abc'[i], 'bcd'[i]), letter));
  const accent = new VF.Articulation('a>');
  phrase.composition.getNote('d').addModifier(accent, 0);
  const modifiers = ['a', 'c'].map((id) =>
    phrase.composition
      .getNote(id)
      .getModifiers()
      .find((m) => m instanceof VF.Bend)
  );
  const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
  const bends = [340, 750, 340].map((width) => {
    phrase.draw(width);
    return modifiers.every((mark, i) => apart(mark.getLabelBounds(), ties[i * 2].getLabelBounds()));
  });
  const styled = modifiers[1],
    before = styled.getWidth();
  styled.setFont('monospace', 24, 'bold');
  phrase.draw(800);
  const printed = phrase.text.find((t) => t.value === '1.5 st');
  const centered = phrase.peaks.some((x) => Math.abs(x - printed.x - printed.width / 2) < 1);
  const after = styled.getWidth();
  const clear = apart(styled.getLabelBounds(), accent.getInkBounds());
  // A descending numeral must not reach the arrow tip, even when switching faces on a retained score.
  styled.setFont('Georgia', 18, 'bold');
  phrase.draw(800);
  const [arrow, amount] = styled.getTimedInkParts();
  const compact = compose([
    bend(2, [1, 1]),
    plain(5),
    bend(1.5, [1, 3], { label: '¾', labelFont: { family: 'monospace', size: 16 } }),
    plain(5),
  ]);
  const compactTie = compact.score.make.tabTie(compact.ends('a', 'b'), 'P');
  compact.draw(340);
  const full = compact.composition
    .getNote('a')
    .getModifiers()
    .find((m) => m instanceof VF.Bend);
  // Existing phrases, including pre-bends, have a measured amount even without a phase clock.
  const legacy = compose([plain(7), plain(5), plain(7), plain(5)]);
  const prebend = new VF.Bend([
    { type: VF.Bend.PREBEND, text: '1.5 st' },
    { type: VF.Bend.DOWN, text: '' },
  ]);
  legacy.composition.getNote('a').addModifier(prebend, 0);
  const prePull = legacy.score.make.tabTie(legacy.ends('a', 'b'), 'P');
  legacy.draw(300);

  // A dip and return affect the whole instrument. A touch remains attached to its own selected string.
  const gesture = guitar.tremoloArm({ instrument: 'lead', semitones: -3, dip: [1, 2], hold: [3, 4], release: [1, 1] });
  const attack = guitar.attack([position(1, 5)], 'h').tab;
  const harmonic = guitar.attack([{ str: 2, fret: 7, touch: 19 }], 'h').tab;
  const marks = compose([{ ...attack, notation: [...attack.notation, gesture] }, harmonic]);
  marks.draw(520);
  const host = marks.composition.getNote('a'),
    arm = host.getModifiers().find((m) => m instanceof VF.TremoloArm);
  const bounds = arm.getBoundingBox();
  const cue = marks.composition
    .getNote('b')
    .getModifiers()
    .find((m) => m instanceof VF.Annotation);
  const bottom = host.checkStave().getBottomLineBottomY();
  return {
    chord,
    slideGeometry,
    slideCount: pair.text.filter((t) => t.value === 'sl.').length,
    partials: partials.every((mark) => Number.isFinite(mark.getLabelBounds().x)),
    bends,
    before,
    after,
    painted: printed.width,
    centered,
    clear,
    arrowGap: arrow.y - amount.y - amount.h,
    compact: compact.text.filter((t) => ['full', '¾'].includes(t.value)).map((t) => t.value),
    full: apart(full.getLabelBounds(), compactTie.getLabelBounds()),
    prebend: apart(prebend.getLabelBounds(), prePull.getLabelBounds()),
    cues: marks.text.filter((t) => t.value.startsWith('T.B.') || t.value.startsWith('A.H.')).map((t) => t.value),
    below: bounds.y > bottom && cue.getTextInk(cue.computeX().x, cue.computeY().y).y > bottom,
    phases: marks.curves.map((c) => [(c[4] - bounds.x) / bounds.w, c[5]]),
  };
}

/** Read physical gestures back from the extracted SVG part and from the accessible event descriptions. */
function extractGestures() {
  const VF = VexFlow;
  const guitar = new VF.FrettedInstrument();
  const grip = [
    { str: 3, fret: 5 },
    { str: 2, fret: 7, touch: 19 },
  ];
  const paired = guitar.bentAttack(grip, 'h', { string: 3, semitones: 1, rise: [1, 2] });
  const arm = { instrument: 'lead', semitones: -2.5, dip: [1, 1] };
  const entry = guitar.tremoloArm(arm);
  arm.dip[0] = 0;
  const tab = guitar.attack(grip, 'h').tab;
  const other = guitar.attack([{ str: 1, fret: 3 }], 'w').tab;
  const source = {
    staves: [
      {
        id: 'lead',
        kind: 'tab',
        measures: [
          {
            voices: [
              {
                notes: [
                  { id: 'a', tab },
                  { id: 'b', tab: { ...tab, notation: [...tab.notation, entry] } },
                ],
              },
            ],
          },
        ],
      },
      { id: 'other', kind: 'tab', measures: [{ voices: [{ notes: [{ id: 'c', tab: other }] }] }] },
    ],
    continuous: {
      spans: [
        {
          id: 'sustain',
          kind: 'tie',
          from: 'a',
          to: 'b',
          string: 3,
          bend: { semitones: 2, rise: [1, 2], hold: [1, 3], release: [1, 1] },
        },
      ],
    },
  };
  const host = document.createElement('div');
  host.id = 'print';
  document.body.replaceChildren(host);
  const score = VF.EasyScore.create({ renderer: { elementId: host.id, width: 640, height: 480 } });
  const composition = score.compose(source);
  const readings = [480, 620].map((width) => {
    composition.sheet.setWidth(width).format();
    return new VF.ScoreNavigation(composition, source.staves).events.map((e) => e.label);
  });
  const parts = ['lead', 'other'].map((staff) => {
    host.replaceChildren();
    new VF.Publication(source).render(host, { staves: [staff] });
    return JSON.parse(host.querySelector('metadata').textContent);
  });
  const invalid = [
    () => guitar.attack([{ str: 2, fret: 7, touch: 18 }], 'q'),
    () => guitar.attack([{ str: 2, fret: 0, touch: 12 }], 'q'),
    () => guitar.tremoloArm({ ...arm, dip: [1, 2], release: [2, 4] }),
    () => guitar.tremoloArm({ ...arm, dip: [1, 1], instrument: '' }),
    () => guitar.tremoloArm({ ...arm, dip: [1, 1], semitones: 0 }),
    () => guitar.bentAttack(grip, 'q', { string: 2, semitones: -3, rise: [1, 1] }),
  ].map((call) => {
    try {
      call();
      return false;
    } catch (error) {
      return error.code;
    }
  });
  return {
    parts,
    readings,
    invalid,
    paired,
    down: new VF.FrettedInstrument('E/5,Bb/4,G/4,D/4,A/3,E/3').attack(grip, 'h').note.keys,
  };
}

/** Run through the shared guitar qualification page after the embedded fonts have loaded. */
export async function testGuitarGestures(page) {
  for (const canvas of [false, true]) {
    const data = await page.evaluate(renderGestures, canvas);
    const { chord, slideGeometry, phases } = data;
    assert.ok(
      chord.every((c) => c.gap >= 2.9 && c.printed.length === 2 && c.printed[0] < c.printed[1] && c.top === c.ink)
    );
    assert.deepEqual(chord[0], chord[2]);
    assert.ok(chord[1].x > chord[0].x);
    assert.deepEqual(
      slideGeometry.map(([direction, printed]) => [direction, printed]),
      [
        [1, true],
        [-1, false],
      ]
    );
    assert.ok(slideGeometry[0][2] > slideGeometry[1][2]);
    assert.equal(data.slideCount, 1);
    assert.ok(data.partials && data.bends.every(Boolean) && data.full && data.prebend);
    assert.ok(data.before < data.after && data.after >= data.painted && data.centered && data.clear);
    assert.ok(data.arrowGap >= 1.99);
    assert.deepEqual(data.compact, ['full', '¾']);
    assert.deepEqual(data.cues, ['T.B. −3 st', 'A.H. ◇ 19']);
    assert.ok(data.below);
    assert.equal(phases.length, 2);
    assert.ok(Math.abs(phases[0][0] - 0.5) < 1e-6 && Math.abs(phases[1][0] - 1) < 1e-6 && phases[0][1] > phases[1][1]);
  }
  const { parts, readings, invalid, paired, down } = await page.evaluate(extractGestures);
  assert.deepEqual(invalid, Array(6).fill('BadArguments'));
  assert.deepEqual(paired.note.keys, ['C/5', 'F#/6']);
  assert.deepEqual(down, ['C/5', 'F/6']);
  assert.deepEqual(paired.tab.positions, [
    { str: 3, fret: 5 },
    { str: 2, fret: 7 },
  ]);
  assert.deepEqual(readings[0], readings[1]);
  assert.match(readings[0].join(' '), /string 2, fret 7, touch 19/);
  assert.match(readings[0].join(' '), /lead, tremolo arm down 2.5 semitones by 1\/1/);
  assert.equal(parts[0].events.length, 2);
  const marks = parts[0].events[1].notation;
  assert.deepEqual(marks.find((e) => e.harmonic).harmonic, { string: 2, fret: 7, touch: 19 });
  assert.deepEqual(marks.find((e) => e.tremoloArm).tremoloArm, { instrument: 'lead', semitones: -2.5, dip: [1, 1] });
  assert.equal(parts[0].spans[0].bend.semitones, 2);
  assert.equal(parts[1].events.length, 1);
  assert.ok(!parts[1].events[0].notation.some((e) => e.tremoloArm || e.harmonic));
}
