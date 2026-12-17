// Engrave structured guitar actions using native note modifiers on either backend.
import { Annotation } from './annotation';
import { Articulation } from './articulation';
import { Bend } from './bend';
import { GuitarStroke, stringHeadIndex } from './guitargesture';
import { Metrics } from './metrics';
import type { Note } from './note';
import { Stroke } from './strokes';
import { TremoloArm } from './tremoloarm';
import { isTabNote } from './typeguard';
import { RuntimeError } from './util';

/** Both arrow conventions describe the same order of physical strings. */
function printedStroke(stroke: GuitarStroke): number {
  const down = (stroke.direction === 'bass-to-treble') !== (stroke.arrows === 'hand');
  if (stroke.roll) return down ? Stroke.Type.RASGUEADO_DOWN : Stroke.Type.RASGUEADO_UP;
  return down ? Stroke.Type.BRUSH_DOWN : Stroke.Type.BRUSH_UP;
}

/** Attach native modifiers once, after a new note has initialized its heads or string positions. */
export function attachGuitarGestures(note: Note): void {
  for (const entry of note.notation) {
    const { stroke, bend, harmonic, tremoloArm } = entry;
    if (harmonic) {
      const index = isTabNote(note)
        ? note.getPositions().findIndex((p) => p.str === harmonic.string && Number(p.fret) === harmonic.fret)
        : stringHeadIndex(note, harmonic.string);
      if (index < 0 || (entry.index !== undefined && index !== entry.index))
        throw new RuntimeError('BadArguments', 'The harmonic must match the selected string and stopped fret.');
      // The harmonic circle remains on both views even if the touch instruction is printed just once.
      note.addModifier(new Articulation('ah'), index);
      if (entry.display !== false)
        note.addModifier(new Annotation('A.H. ◇ ' + harmonic.touch).setVerticalJustification('bottom'), index);
    }
    if (entry.display === false) continue;
    if (tremoloArm) note.addModifier(new TremoloArm(tremoloArm), 0);
    if (stroke) {
      note.addModifier(new Stroke(printedStroke(stroke), { allVoices: false }), 0);
      note.addModifier(
        new Annotation(stroke.finger + (stroke.golpe ? ' + golpe' : ''))
          .setFont(Metrics.getFontInfo('Annotation.guitarStroke'))
          .setVerticalJustification(Annotation.VerticalJustify.TOP),
        0
      );
    }
    if (bend && (isTabNote(note) || bend.drawOnStaff)) {
      const index = isTabNote(note)
        ? note.getPositions().findIndex((p) => p.str === bend.string)
        : stringHeadIndex(note, bend.string);
      if (index < 0 || (entry.index !== undefined && entry.index !== index))
        throw new RuntimeError('BadArguments', 'The bent string must match the selected head.');
      note.addModifier(Bend.timed(bend), index);
    }
  }
}
