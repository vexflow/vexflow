// Copyright (c) 2023-present VexFlow contributors: https://github.com/vexflow/vexflow/graphs/contributors
// MIT License
//
// StaveTie Tests

import { TestOptions, VexFlowTests } from './vexflow_test_helpers';

import { BoundingBox } from '../src/boundingbox';
import { BuilderOptions } from '../src/easyscore';
import { Factory } from '../src/factory';
import { Formatter } from '../src/formatter';
import { Stave } from '../src/stave';
import { StaveNote } from '../src/stavenote';
import { StaveTie } from '../src/stavetie';
import { Stem } from '../src/stem';
import { StemmableNote } from '../src/stemmablenote';
import { SVGContext } from '../src/svgcontext';
import { Voice } from '../src/voice';

const StaveTieTests = {
  Start(): void {
    QUnit.module('StaveTie');
    QUnit.test('Bounding box follows the drawn curves', boundingBox);
    QUnit.test('Bounding box of a tie with no indexes', emptyBoundingBox);
    const run = VexFlowTests.runTests;
    run('Simple StaveTie', simple);
    run('Dashed ties on selected heads', dashedPitchTies);
    run('Chord StaveTie', chord);
    run('Stem Up StaveTie', stemUp);
    run('No End Note With Clef', noEndNote1);
    run('Laissez vibrer on one chord head', localTies);
    run('No End Note', noEndNote2);
    run('No Start Note With Clef', noStartNote1);
    run('No Start Note', noStartNote2);
    run('Set Direction Down', setDirectionDown);
    run('Set Direction Up', setDirectionUp);
    run('Tie Algorithms', tieAlgorithms);
  },
};

/**
 * Used by the 7 tests below to set up the stave, easyscore, notes, voice, and to format & draw.
 */
function createTest(
  notesData: [string, BuilderOptions],
  setupTies: (f: Factory, n: StemmableNote[], s: Stave) => void
) {
  return (options: TestOptions) => {
    const factory = VexFlowTests.makeFactory(options, 300);
    const stave = factory.Stave();
    const score = factory.EasyScore();
    const notes = score.notes(notesData[0], notesData[1]);
    const voice = score.voice(notes);
    // const tickables = voice.getTickables(); // same as the notes that we passed in.

    setupTies(factory, notes, stave);

    factory.Formatter().joinVoices([voice]).formatToStave([voice], stave);
    factory.draw();
    options.assert.ok(true);
  };
}

const simple = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes) => {
  f.StaveTie({
    from: notes[0],
    to: notes[1],
    firstIndexes: [0, 1],
    lastIndexes: [0, 1],
  });
});

const chord = createTest(['(d4 e4 f4)/2, (cn4 f#4 a4)', { stem: 'down' }], (f, notes) => {
  f.StaveTie({
    from: notes[0],
    to: notes[1],
    firstIndexes: [0, 1, 2],
    lastIndexes: [0, 1, 2],
  });
});

const stemUp = createTest(['(d4 e4 f4)/2, (cn4 f#4 a4)', { stem: 'up' }], (f, notes) => {
  f.StaveTie({
    from: notes[0],
    to: notes[1],
    firstIndexes: [0, 1, 2],
    lastIndexes: [0, 1, 2],
  });
});

const noEndNote1 = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes, stave) => {
  stave.addEndClef('treble');
  f.StaveTie({
    from: notes[1],
    firstIndexes: [2],
    lastIndexes: [2],
    text: 'slow.',
  });
});

const noEndNote2 = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes) => {
  f.StaveTie({
    from: notes[1],
    firstIndexes: [2],
    lastIndexes: [2],
    text: 'slow.',
  });
});

const noStartNote1 = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes, stave) => {
  stave.addClef('treble');
  f.StaveTie({
    to: notes[0],
    firstIndexes: [2],
    lastIndexes: [2],
    text: 'H',
  });
});

const noStartNote2 = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes) => {
  f.StaveTie({
    to: notes[0],
    firstIndexes: [2],
    lastIndexes: [2],
    text: 'H',
  });
});

const setDirectionDown = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes) => {
  f.StaveTie({
    from: notes[0],
    to: notes[1],
    firstIndexes: [0, 1],
    lastIndexes: [0, 1],
    options: { direction: Stem.DOWN },
  });
});

const setDirectionUp = createTest(['(cb4 e#4 a4)/2, (d4 e4 f4)', { stem: 'down' }], (f, notes) => {
  f.StaveTie({
    from: notes[0],
    to: notes[1],
    firstIndexes: [0, 1],
    lastIndexes: [0, 1],
    options: { direction: Stem.UP },
  });
});

function tieAlgorithms(options: TestOptions): void {
  const factory = VexFlowTests.makeFactory(options, 300);
  const stave = factory.Stave();
  const score = factory.EasyScore();
  const [n0, n1] = score.notes('(c4 e4 g4)/2, (c4 e4 g4)', { stem: 'up' });
  const voice = score.voice([n0, n1]);
  const tie1 = factory.StaveTie({
    from: n0,
    to: n1,
    firstIndexes: [0],
    lastIndexes: [0],
  });
  const tie2 = factory.StaveTie({
    from: n0,
    to: n1,
    firstIndexes: [1, 2],
    lastIndexes: [1, 2],
    options: { direction: Stem.DOWN },
  });
  factory.Formatter().joinVoices([voice]).formatToStave([voice], stave);
  factory.draw();
  options.assert.equal(tie1.getDirection(), Stem.UP);
  options.assert.equal(tie2.getDirection(), Stem.DOWN);
  options.assert.ok(tie1.getFirstX() < tie1.getLastX());
  n1.setStemDirection(Stem.DOWN);
  options.assert.equal(tie1.getDirection(), Stem.DOWN);
  options.assert.equal(tie2.getDirection(), Stem.DOWN);
}

/** The editorial tie and its solid control both belong to the lower note of each dyad. */
function dashedPitchTies(options: TestOptions): void {
  const f = VexFlowTests.makeFactory(options, 510, 155);
  for (const [bar, key] of ['e/4', 'g/4'].entries()) {
    const stave = f.Stave({ x: 10 + bar * 240, y: 15, width: 240 }).addClef('treble');
    const dyad = () => f.StaveNote({ keys: [key, 'b/4'], duration: 'h', stemDirection: 1 });
    const first = dyad(),
      last = dyad();
    const voice = f.Voice().addTickables([first, last]);
    f.Formatter().joinVoices([voice]).formatToStave([voice], stave);
    const tie = f.StaveTie({ from: first, to: last, firstIndexes: [0], lastIndexes: [0] }).setDirection(1);
    if (bar === 0) tie.setStyle({ lineDash: '4 3' });
    stave.draw();
    voice.draw(f.getContext(), stave);
    tie.drawWithStyle();
    options.assert.deepEqual(tie.getNotes().firstIndexes, [0], 'only the lower head starts a tie');
    options.assert.equal(voice.getTickables().length, 2);
    options.assert.ok(voice.isComplete());
    const path = tie.getSVGElement()?.querySelector('path');
    if (path) {
      const d = path.getAttribute('d') ?? '';
      options.assert.equal((d.match(/Q/g) ?? []).length, bar === 0 ? 1 : 2, 'open dashed arc or closed solid ribbon');
      if (bar === 0) options.assert.ok(getComputedStyle(path).strokeDasharray.includes('4'), 'stroke has visible gaps');
    }
  }
}

/** Keep the open end next to the chosen chord head, including after a width change. */
function localTies(options: TestOptions): void {
  const f = VexFlowTests.makeFactory(options, 600, 240);
  for (const [row, width] of [540, 290].entries()) {
    const stave = f.Stave({ x: 12, y: 12 + row * 110, width }).addClef('treble');
    const chord = () => f.StaveNote({ keys: ['d/4', 'a/4'], duration: 'q', stemDirection: 1 });
    const lower = chord(),
      rest = f.StaveNote({ keys: ['b/4'], duration: 'qr' }),
      upper = chord();
    const voice = f.Voice().addTickables([lower, rest, upper, f.StaveNote({ keys: ['b/4'], duration: 'qr' })]);
    f.Formatter().joinVoices([voice]).formatToStave([voice], stave);
    const down = f.StaveTie({ from: lower, firstIndexes: [0], options: { laissezVibrer: 18, direction: 1 } });
    const up = f.StaveTie({ from: upper, firstIndexes: [1], options: { laissezVibrer: 22, direction: -1 } });
    stave.draw();
    voice.draw(f.getContext(), stave);
    for (const [index, tie] of [down, up].entries()) {
      tie.drawWithStyle();
      const head = (index === 0 ? lower : upper).getHeadInk()[index];
      options.assert.equal(tie.getFirstX(), head.x + head.w, 'attached to the selected head');
      options.assert.equal(tie.getLastX() - tie.getFirstX(), index === 0 ? 18 : 22, 'free endpoint is local');
      options.assert.equal(tie.getBoundingBox().w, tie.getLastX() - tie.getFirstX(), 'layout bounds follow the arc');
      options.assert.deepEqual(tie.getNotes().lastIndexes, [index]);
    }
    options.assert.ok(down.getLastX() < rest.getNoteHeadBeginX(), 'rest on beat two clears the local tie');
    options.assert.ok(voice.isComplete());
    options.assert.equal(
      f.StaveTie({ from: lower }).getLastX(),
      stave.getTieEndX(),
      'ordinary partial tie reaches the edge'
    );
  }
}

/**
 * Every tie's bounding box is the box of the curves it draws: a tie between two notes (one curve per
 * tied head), a partial tie to the stave edge, and a partial tie from the stave edge.  The box spans
 * the tie's x range and the heads it joins, and is not the empty Element box at (0, 0).
 */
function boundingBox(assert: Assert): void {
  const ctx = new SVGContext(document.createElement('div'));
  const stave = new Stave(10, 40, 300).setContext(ctx);
  const chord = () => new StaveNote({ keys: ['c/4', 'e/4'], duration: 'q', stemDirection: 1 }).setStave(stave);
  const notes = [chord(), chord(), chord(), chord()];
  const voice = new Voice({ numBeats: 4, beatValue: 4 }).addTickables(notes);
  new Formatter().joinVoices([voice]).formatToStave([voice], stave);
  const ties: [string, StaveTie][] = [
    [
      'tie between two notes',
      new StaveTie({ firstNote: notes[0], lastNote: notes[1], firstIndexes: [0, 1], lastIndexes: [0, 1] }),
    ],
    ['tie to the stave edge', new StaveTie({ firstNote: notes[3], firstIndexes: [1] })],
    ['tie from the stave edge', new StaveTie({ lastNote: notes[2], lastIndexes: [0] })],
  ];
  for (const [name, tie] of ties) {
    tie.setContext(ctx).draw();
    const box = tie.getBoundingBox();
    const curves = tie.getRouteParts().reduce((all: BoundingBox, part) => all.mergeWith(part));
    assert.deepEqual(
      [box.x, box.y, box.w, box.h],
      [curves.x, curves.y, curves.w, curves.h],
      `${name}: the drawn curves`
    );
    const { firstXShift, lastXShift } = tie.renderOptions;
    assert.equal(box.x, tie.getFirstX() + firstXShift, `${name}: starts where the tie starts`);
    assert.equal(box.x + box.w, tie.getLastX() + lastXShift, `${name}: ends where the tie ends`);
    const ys = [...tie.getFirstYs(), ...tie.getLastYs()];
    const yShift = tie.renderOptions.yShift * tie.getDirection();
    assert.ok(box.h > 0, `${name}: has height`);
    assert.ok(
      ys.some((y) => y + yShift >= box.y && y + yShift <= box.y + box.h),
      `${name}: is beside the heads it ties`
    );
  }
}

/**
 * A tie with empty index arrays draws no curves.  Its box is the zero-size box at the tie's start
 * (getRibbonBounds' fallback) instead of throwing on an empty list of route parts.
 */
function emptyBoundingBox(assert: Assert): void {
  const ctx = new SVGContext(document.createElement('div'));
  const stave = new Stave(10, 40, 300).setContext(ctx);
  const notes = [0, 1].map(() => new StaveNote({ keys: ['c/4'], duration: 'h' }).setStave(stave));
  const voice = new Voice({ numBeats: 4, beatValue: 4 }).addTickables(notes);
  new Formatter().joinVoices([voice]).formatToStave([voice], stave);
  const tie = new StaveTie({ firstNote: notes[0], lastNote: notes[1], firstIndexes: [], lastIndexes: [] });
  tie.setContext(ctx).draw();
  assert.equal(tie.getRouteParts().length, 0, 'no curves are drawn');
  const box = tie.getBoundingBox();
  assert.deepEqual([box.w, box.h], [0, 0], 'the box has zero width and height');
  assert.deepEqual([box.x, box.y], [tie.getFirstX(), tie.getFirstYs()[0]], 'at the start of the tie');
}

VexFlowTests.register(StaveTieTests);
export { StaveTieTests };
