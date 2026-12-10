// Pitched notation, duration, rhythm, and note-level modifiers.
import { example as e, number, select, setup, staff, text } from './helpers.mjs';

const group = 'Notes & rhythm';
export const notes = [
  e(
    'notes',
    'Notes & stems',
    group,
    'Create notes from pitch and duration strings. Adjust stem direction.',
    'StaveNote Stem Flag EasyScore',
    staff(
      'score.notes(params.phrase, { stem: params.stem })',
      '// Edit the first /q or /8 in the Phrase control to move the next attack.'
    ),
    [
      text('phrase', 'Phrase', 'C5/q, D5/8, E5, G5/q, E5'),
      select('stem', 'Stem direction', 'auto', ['auto', 'up', 'down']),
    ],
    'EasyScore uses scientific pitch names. /q, /8, and /h select quarter, eighth, and half notes. Omitted durations carry forward.'
  ),
  e(
    'rests',
    'Rests',
    group,
    'Compare whole, half, quarter, eighth, and sixteenth rests.',
    'StaveNote EasyScore',
    staff(
      "score.notes('B4/w/r, B4/h/r, B4/q/r, B4/8/r, B4/16/r')",
      '// Remove /r from one entry to see a B with the same duration as the rest.'
    )
  ),
  e(
    'chords',
    'Chords & seconds',
    group,
    'Stack pitches and inspect how adjacent noteheads shift to avoid one another.',
    'StaveNote NoteHead',
    staff(
      'score.notes(params.phrase, { stem: params.stem })',
      '// Put two neighboring pitches inside the same parentheses and look for the displaced head.'
    ),
    [
      text('phrase', 'Chords', '(C4 E4 G4)/q, (D4 E4 F4), (C5 D5 E5), (G4 B4 D5)'),
      select('stem', 'Stems', 'up', ['up', 'down']),
    ]
  ),
  e(
    'noteheads',
    'Notehead shapes',
    group,
    'Compare cross, diamond, triangle, and square noteheads.',
    'StaveNote NoteHead',
    staff(
      "['c/4', 'd/4', 'e/4', 'f/4'].map(key => score.make.note({ keys: [key + '/' + params.shape], duration: 'q' }))",
      '// The suffix after the octave selects the head shape. Remove it to compare a normal head.'
    ),
    [
      select('shape', 'Shape', 'DI', ['DI', 'X0', 'X1', 'X2', 'T0', 'S1'], {
        DI: 'Diamond',
        X0: 'Whole-note cross',
        X1: 'Half-note cross',
        X2: 'Filled cross',
        T0: 'Open triangle',
        S1: 'Open square',
      }),
    ]
  ),
  e(
    'dots',
    'Dotted notes',
    group,
    'Render single and double augmentation dots beside noteheads.',
    'Dot StaveNote',
    staff(
      "score.notes('C5/q., D5/8, E5/q.., G5/16')",
      '// One dot adds half the original duration. A second adds another quarter of the original.'
    )
  ),
  e(
    'beams',
    'Beams',
    group,
    'Group eighth notes under a beam. Edit pitches to change its slope.',
    'Beam StemmableNote',
    staff('score.notes(params.phrase)', '// Automatic stems are resolved for the complete group.\nscore.beam(notes);'),
    [text('phrase', 'Eighth notes', 'C5/8, D5, E5, G5, A5, G5, E5, D5')]
  ),
  e(
    'beamed-tuplets',
    'Beamed tuplets',
    group,
    'Keep all seven stems on the same side of a 7:4 beam, including when pitches cross the middle line.',
    'Tuplet Beam EasyScore Formatter',
    `${setup}
const phrase = params.phrase === 'ascending'
  ? 'C4/8, D4, E4, F4, G4, A4, B4'
  : 'A5/8, G5, F5, E5, D5, C5, A4';
const notes = score.notes(phrase);
score.tuplet(notes, { numNotes: 7, notesOccupied: 4, ratioed: true });
// EasyScore resolves the automatic stems for the complete beam.
score.beam(notes);
const details = params.spacing === 'proportional'
  ? { spacing: { mode: 'proportional', pixelsPerQuarter: 140 } }
  : {};
factory.System({ x: 30, y: 65, width: width - 60, details })
  .addStave({ voices: [score.voice(notes, { time: '2/4' })] }).addClef('treble');
factory.draw();`,
    [
      select('phrase', 'Phrase', 'ascending', ['ascending', 'descending']),
      select('spacing', 'Spacing', 'proportional', ['proportional', 'engraving']),
    ],
    'Compare the seven stems as the melody crosses the middle line. They share one beam direction.'
  ),
  e(
    'tuplets',
    'Tuplets',
    group,
    'Fit a group of notes into a different rhythmic span.',
    'Tuplet',
    staff(
      "score.notes('C5/8, D5, E5, G5, E5, D5')",
      '// All six notes share the time selected by the Notes occupied control.\nfactory.Tuplet({ notes, options: { numNotes: 6, notesOccupied: params.occupied, ratioed: true, bracketed: true } });'
    ),
    [select('occupied', 'Notes occupied', 4, [2, 4, 8])]
  ),
  e(
    'grace',
    'Grace notes',
    group,
    'Toggle the slash on the two small notes before C. The slur still leads to C.',
    'GraceNote GraceNoteGroup',
    staff(
      "score.notes('C5/q, E5, G5, C6')",
      `// The small D and E lead into the first C. They belong to that note as a group.
const grace = ['d/5', 'e/5'].map(key => factory.GraceNote({ keys: [key], duration: '16', slash: params.slash === 'yes' }));
notes[0].addModifier(factory.GraceNoteGroup({ notes: grace, slur: true }), 0);`
    ),
    [select('slash', 'Slash', 'yes', ['yes', 'no'])]
  ),
  e(
    'accidentals',
    'Accidentals',
    'Marks & expression',
    'Attach a printed accidental to each note. The last sign is in parentheses.',
    'Accidental',
    staff(
      "score.notes('C5/q, D5, E5, F5')",
      `// Each head needs its own sign. Put parentheses around the last one as a reminder.
notes.forEach((note, index) => {
  const accidental = factory.Accidental({ type: params.type });
  if (index === 3) accidental.setAsCautionary();
  note.addModifier(accidental, 0);
});`
    ),
    [select('type', 'Accidental', '#', ['#', 'b', 'n', '##', 'bb'])]
  ),
  e(
    'microtones',
    'Microtonal accidentals',
    'Marks & expression',
    'Explore quarter-tone and other microtonal pitch marks.',
    'Accidental',
    staff(
      "score.notes('C5/q, D5, E5, F5')",
      "// Each sign is a different accidental glyph. Attach one per note to compare their shapes.\n['+', '++', 'db', 'bbs'].forEach((type, i) => notes[i].addModifier(factory.Accidental({ type }), 0));"
    )
  ),
  e(
    'articulations',
    'Articulations',
    'Marks & expression',
    'Small marks describe the attack and length of a note.',
    'Articulation',
    staff(
      "score.notes('C5/q, D5, E5, G5')",
      '// Attach a fresh mark to head zero of each note so it follows that note when spaced.\nnotes.forEach(note => note.addModifier(factory.Articulation({ type: params.type, position: params.position }), 0));'
    ),
    [
      select('type', 'Articulation', 'a.', ['a.', 'a-', 'a>', 'a^', 'a@a', 'a@u'], {
        'a.': 'Staccato',
        'a-': 'Tenuto',
        'a>': 'Accent',
        'a^': 'Marcato',
        'a@a': 'Fermata above',
        'a@u': 'Fermata below',
      }),
      select('position', 'Position', 'above', ['above', 'below']),
    ]
  ),
  e(
    'ornaments',
    'Ornaments',
    'Marks & expression',
    'Attach turns, mordents, trills, and other ornaments to notes.',
    'Ornament',
    staff(
      "score.notes('C5/q, D5, E5, G5')",
      '// A trill or turn belongs to one note. Give each note its own ornament.\nnotes.forEach(note => note.addModifier(factory.Ornament(params.type), 0));'
    ),
    [
      select('type', 'Ornament', 'tr', [
        'tr',
        'mordent',
        'mordentInverted',
        'turn',
        'turnInverted',
        'upprall',
        'doit',
        'fall',
      ]),
    ]
  ),
  e(
    'tremolo',
    'Tremolo',
    'Marks & expression',
    'Repeated strokes across a stem indicate rapid repetition.',
    'Tremolo',
    staff(
      "score.notes('C5/h, E5, G5')",
      '// Change the stroke count to change the subdivision shown on each stem.\nnotes.forEach(note => note.addModifier(new VF.Tremolo(params.strokes), 0));'
    ),
    [number('strokes', 'Strokes', 3, 1, 4)]
  ),
  e(
    'fingering',
    'Fingerings',
    'Marks & expression',
    'Place a finger number beside each pitch of a chord.',
    'FretHandFinger',
    staff(
      "score.notes('(C5 E5 G5)/h, (D5 F5 A5)')",
      "// Match each finger number to its own head in the chord using the same index.\nnotes.forEach(note => ['1', '3', '5'].forEach((number, i) => note.addModifier(factory.Fingering({ number, position: params.position }), i)));"
    ),
    [select('position', 'Position', 'left', ['left', 'right', 'above', 'below'])]
  ),
  e(
    'parentheses',
    'Parentheses',
    'Marks & expression',
    'Parenthesize a pitch to indicate an optional or editorial note.',
    'Parenthesis',
    staff(
      "score.notes('C5/q, D5, E5, G5')",
      '// Mark just the second and fourth notes as optional.\nVF.Parenthesis.buildAndAttach([notes[1], notes[3]]);'
    )
  ),
];
