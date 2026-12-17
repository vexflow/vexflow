// Continuous guitar marks use the same physical strings, clocks and event IDs on screen and on paper.

/** Exercise both render contexts, including the actual drawing calls made by each retained layout. */
function checkSpans(backend) {
  const VF = VexFlow;
  const guitar = new VF.FrettedInstrument();
  const open = (str, duration = 'q') => guitar.attack([{ str, fret: 0 }], duration);
  const dyad = (fret, duration = 'w') =>
    guitar.attack(
      [
        { str: 3, fret },
        { str: 2, fret: 12 - fret },
      ],
      duration
    );
  const near = (x, y) => Math.abs(x - y) < 0.001;
  function expect(ok, message) {
    if (!ok) throw new Error(backend + ': ' + message);
  }

  // Identical attacks on the two staves have independent notation IDs.
  function staff(id, measures, drawStem = false) {
    const tab = id === 'tab';
    return {
      id,
      kind: tab ? 'tab' : 'stave',
      measures: measures.map((notes, i) => ({
        clef: tab ? 'tab' : 'treble',
        time: '4/4',
        voices: [
          {
            notes: notes.map((pair, j) => ({
              id: id + i + j,
              ...(tab ? { tab: pair.tab, drawStem } : { note: pair.note }),
            })),
          },
        ],
      })),
    };
  }

  function compose(staves, spans, force = true) {
    const target = document.createElement(backend === 'Canvas' ? 'canvas' : 'div');
    target.id = 'score';
    document.body.replaceChildren(target);
    const factory = new VF.Factory({ renderer: { elementId: 'score', width: 640, height: 1050 } });
    const spec = {
      sheet: { x: 12, y: 12, width: 600, rowGap: 28 },
      staves,
      continuous: {
        spans,
        verticalSpacing: force ? 'profile' : 'envelope',
        boundaries: force && staves[0].measures.length > 1 ? [{ measure: 2, breakBefore: 'force' }] : [],
      },
    };
    const composition = factory.EasyScore().compose(spec);
    const layout = composition.sheet.getContinuousLayout();
    const ctx = factory.getContext(),
      labels = [],
      lines = [],
      circles = [];
    let pen;
    function record(method, visitor) {
      const draw = ctx[method].bind(ctx);
      ctx[method] = (...args) => {
        visitor(...args);
        return draw(...args);
      };
    }
    record('fillText', (text) => labels.push(text));
    record('moveTo', (x, y) => {
      pen = { x, y };
    });
    record('lineTo', (x, y) => lines.push({ start: pen, x, y }));
    record('arc', (x, y, r) => circles.push({ x, y, r }));
    function draw(width = 600) {
      ctx.clear();
      labels.length = lines.length = circles.length = 0;
      composition.sheet.setWidth(width);
      factory.draw({ retain: true });
      expect(!layout.diagnostics.length, JSON.stringify(layout.diagnostics));
      return new VF.ScoreNavigation(composition, spec.staves);
    }
    return { factory, spec, composition, draw, labels, lines, circles, fragments: layout.fragments };
  }

  function printed(spec, id) {
    const host = document.createElement('div');
    document.body.append(host);
    const book = new VF.Publication(spec).render(host, { staves: [id], systemBreaks: [2] });
    const pages = book.pages.map((p) => JSON.parse(p.svg.querySelector('metadata').textContent));
    host.remove();
    return {
      spans: pages.flatMap((p) => p.spans),
      text: pages.flatMap((p) => p.text),
      events: pages.flatMap((p) => p.events),
    };
  }

  const positions = [
    { str: 3, fret: 5 },
    { str: 2, fret: 7 },
  ];
  const tie = {
    kind: 'tie',
    id: 'held',
    from: 'g00',
    to: 'g10',
    bend: { semitones: 2, rise: [1, 2], hold: [1, 4], release: [3, 4], labelFont: { size: 12 } },
  };
  const held = [[dyad(5)], [guitar.attack([...positions].reverse(), 'w')]];
  const ring = { kind: 'letRing', id: 'ring', from: 'tab00', to: 'tab03' };
  const mute = { kind: 'palmMute', id: 'mute', from: 'g00', to: 'g10', strings: [6] };

  function checkHairpins() {
    const halves = [
      [open(6, 'h'), open(2, 'h')],
      [open(6, 'h'), open(2, 'h')],
    ];
    for (const drawStem of [false, true]) {
      const wedges = ['crescendo', 'diminuendo'].map((kind, i) => ({
        id: kind,
        kind,
        from: 'tab00',
        to: 'tab10',
        side: i ? 'below' : 'above',
        niente: true,
      }));
      const scene = compose([staff('tab', halves, drawStem)], wedges, drawStem);
      for (const width of drawStem ? [600] : [600, 155, 600]) {
        scene.draw(width);
        for (const wedge of wedges) {
          const pieces = scene.fragments.filter((f) => f.id === wedge.id);
          expect(pieces.length === (drawStem || width === 155 ? 2 : 1), 'hairpin reflow');
          if (pieces.length === 2) expect(near(pieces[0].progress[1], pieces[1].progress[0]), 'continuous aperture');
          const closed = pieces[wedge.kind === 'crescendo' ? 0 : pieces.length - 1].nienteTip;
          expect(pieces.filter((f) => f.nienteTip).length === 1 && closed, 'one closed tip');
          expect(
            scene.circles.filter((c) => near(c.x, closed.x) && near(c.y, closed.y)).length === 1,
            'one drawn circle'
          );
          if (drawStem) {
            const { topY, baseY } = scene.composition.getNote('tab00').getStemExtents();
            const f = pieces[0];
            expect(
              f.above ? f.y1 + f.space * 0.55 < Math.min(topY, baseY) : f.y1 - f.space * 0.55 > Math.max(topY, baseY),
              'wedge clears stem'
            );
          }
        }
      }
      const print = printed(scene.spec, 'tab');
      expect(
        print.spans.length === 4 && print.spans.every((s) => s.part === 'first' || s.part === 'last'),
        'printed wedges'
      );
    }
  }

  function checkBends() {
    const timing = { string: 3, semitones: 2, rise: [1, 3], hold: [3, 4], release: [1, 1] };
    const paired = guitar.bentAttack(positions, 'w', timing);
    expect(
      !new VF.StaveNote(paired.note).getModifiers().length && new VF.TabNote(paired.tab).getModifiers().length === 1,
      'paired bend draws once'
    );
    const solo = guitar.bentAttack(positions, 'w', { ...timing, drawOnStaff: true });
    const single = compose([staff('g', [[solo]])], []);
    single.draw();
    const bent = single.composition.getNote('g00');
    const modifier = bent.getModifiers().find((m) => m instanceof VF.Bend);
    expect(
      modifier.getIndex() === 0 && single.labels.filter((s) => s === 'full').length === 1,
      'one selected pitched bend'
    );
    expect(VF.measureEngraving(modifier).parts.length === 2, 'measured bend and amount');

    const release = compose([staff('g', held), staff('tab', held)], [tie]);
    const reading = release.draw();
    const [rise, fall] = release.fragments;
    expect(
      rise.bend.peakX && !rise.bend.releaseX && !fall.bend.peakX && fall.bend.releaseX,
      'one rise and a later release'
    );
    expect(rise.fromHead === 0 && fall.toHead === 1 && fall.strings[0] === 3, 'selected string after chord reorder');
    expect(near(rise.bend.stringY, release.composition.getNote('g00').getYs()[0]), 'rise on selected pitch');
    const arrival = release.composition.getNote('g10').getTieRightX();
    expect(near((fall.bend.releaseX - arrival) / (fall.bend.right - arrival), 1 / 3), 'release timing');
    expect(
      reading.events.some((e) => e.label.includes('Sustain and release tied string 3')),
      'spoken release'
    );
    const part = printed(release.spec, 'g');
    expect(part.spans[1].toHead === 1 && part.text.filter((s) => s === 'full').length === 1, 'printed bend');
  }

  function checkLetRing() {
    const arpeggio = [[5, 4, 3, 2].map((str) => open(str)), [open(6), open(5), open(4), open(3)]];
    const sustain = compose(
      [staff('g', arpeggio), staff('tab', arpeggio)],
      [
        ring,
        { ...ring, id: 'across', from: 'g00', to: 'g11', strings: [4, 3] },
        { ...ring, id: 'one', from: 'tab10', to: 'tab10' },
      ]
    );
    const nav = sustain.draw();
    expect(nav.events.length === 16 && nav.events.every((e) => e.duration === '1/4'), 'untouched written quarters');
    for (const f of sustain.fragments) {
      const hooks = sustain.lines.filter(
        (l) =>
          l.start &&
          near(l.start.x, f.x2) &&
          near(l.x, f.x2) &&
          near(l.start.y, f.y1 - 0.5 * f.space) &&
          near(Math.abs(l.y - l.start.y), f.space * 0.6)
      );
      expect(hooks.length === (f.to ? 1 : 0), 'hook only at cutoff');
      if (f.to === 'tab03')
        expect(
          near(f.x2, sustain.composition.getNote(f.to).checkStave().getNoteEndX() - f.space * 0.35),
          'let ring to barline'
        );
      if (f.to === 'tab10')
        expect(near(f.x2, sustain.composition.getNote('tab11').getTieLeftX() - f.space * 0.25), 'one-note cutoff');
    }
    const ringing = printed(sustain.spec, 'g');
    expect(
      ringing.spans.length === 2 && ringing.spans[1].to === 'g11' && ringing.spans[0].strings.join() === '4,3',
      'let-ring identity'
    );
    expect(ringing.text.filter((t) => t.startsWith('let ring')).length === 1, 'one let-ring instruction');
  }

  function checkPalmMute() {
    const bass = guitar.attack(
      [
        { str: 6, fret: 4 },
        { str: 2, fret: 5 },
      ],
      'h'
    );
    const muted = compose(
      [
        staff('g', [
          [bass, open(2, 'h')],
          [bass, open(2, 'h')],
        ]),
      ],
      [mute]
    );
    const mutedNav = muted.draw();
    expect(
      muted.labels.filter((text) => text === 'P.M. 6').length === 1 && muted.fragments.length === 2,
      'one numbered mute'
    );
    expect(muted.fragments[1].x2 < muted.composition.getNote('g11').getTieLeftX(), 'next note clear');
    expect(mutedNav.events[2].label.includes('Last palm-muted attack on string 6'), 'spoken mute');
    expect(printed(muted.spec, 'g').spans[1].to === 'g10', 'printed mute');
  }

  function checkSlurs() {
    const slurs = ['H', 'P'].map((text, i) => ({
      id: text,
      kind: 'slur',
      from: 'g00',
      to: 'g10',
      text,
      fromHead: i,
      toHead: i,
      labelFontSize: 12,
    }));
    const pair = compose([staff('g', [[dyad(5)], [dyad(7)]])], slurs);
    const arcs = pair.draw();
    expect(
      pair.fragments.length === 4 && pair.fragments.filter((f) => f.slurLabel).length === 2,
      'one label per broken slur'
    );
    expect(pair.fragments[0].above !== pair.fragments[1].above, 'opposite chord heads');
    for (const f of pair.fragments.slice(0, 2)) {
      const b = f.slurLabel.bounds;
      expect(pair.labels.filter((label) => label === f.id).length === 1, 'single rendered letter');
      expect(arcs.hitTest(b.x + b.w / 2, b.y + b.h / 2)?.id === f.id, 'selectable slur label');
    }
    const instructions = printed(pair.spec, 'g').spans;
    expect(
      instructions.filter((f) => f.text).length === 2 && instructions[1].fromHead === 1,
      'printed chord-head labels'
    );
    const beamed = compose(
      [staff('g', [[5, 7, 5, 7, 5, 7, 5, 7].map((n) => dyad(n, '8'))])],
      [
        { ...slurs[0], to: 'g01', side: 'above' },
        { ...slurs[1], from: 'g01', to: 'g02', side: 'above', halfDashed: true },
      ],
      false
    );
    const beam = beamed.factory.Beam({ notes: [0, 1, 2, 3].map((i) => beamed.composition.getNote('g0' + i)) });
    for (const width of [600, 380, 600]) {
      beamed.draw(width);
      for (const f of beamed.fragments) {
        const b = f.slurLabel.bounds;
        expect(
          beam
            .getStripBounds()
            .every(
              (strip) =>
                strip.x + strip.w < b.x || strip.x > b.x + b.w || strip.y > b.y + b.h || strip.y + strip.h < b.y
            ),
          'label clears beam'
        );
      }
    }
  }

  function checkInvalidSelections() {
    for (const bad of [
      { ...mute, strings: [1] },
      { ...mute, strings: [3, 3] },
      { ...mute, strings: [] },
      { ...tie, string: 3, toHead: 0 },
      { ...tie, string: 1 },
      { ...ring, from: 'g00', to: 'g10', strings: [1] },
    ]) {
      let code;
      try {
        compose([staff('g', held)], [bad]);
      } catch (e) {
        code = e.code;
      }
      expect(code === 'BadContinuousScore', 'invalid string selection: ' + JSON.stringify(bad));
    }
  }

  checkHairpins();
  checkBends();
  checkLetRing();
  checkPalmMute();
  checkSlurs();
  checkInvalidSelections();
}

/** The web qualification task runs this on Chromium, Firefox and WebKit. */
export async function testGuitarSpans(page) {
  for (const backend of ['SVG', 'Canvas']) await page.evaluate(checkSpans, backend);
}
