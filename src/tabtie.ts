// Copyright (c) 2023-present VexFlow contributors: https://github.com/vexflow/vexflow/graphs/contributors
// MIT License
//
// ## Description
// Tablature ties carry technique letters between frets, including hammer-ons and pull-offs.

import type { Articulation } from './articulation';
import type { Bend } from './bend';
import { BoundingBox, Bounds } from './boundingbox';
import { Metrics } from './metrics';
import type { Note } from './note';
import { StaveTie, TieNotes } from './stavetie';
import { Category, isAnnotation, isCategory, isTabNote } from './typeguard';

/** A shared endpoint contributes its ink only once, even for a chord with several connectors. */
function endpointInk(notes: Iterable<Note>): Bounds[] {
  const boxes: Bounds[] = [];
  for (const note of notes) {
    for (const mark of note.getModifiers()) {
      if (isCategory<Bend>(mark, Category.Bend)) {
        const ink = mark.getTimedInkParts();
        if (ink.length) boxes.push(...ink);
        else {
          const labels = mark.getLabelBounds();
          if (labels) boxes.push(labels);
        }
      } else if (isCategory<Articulation>(mark, Category.Articulation)) boxes.push(mark.getInkBounds());
      else if (isAnnotation(mark)) boxes.push(mark.getTextInk(mark.computeX().x, mark.computeY().y));
    }
  }
  return boxes;
}

/** Raise only overlapping letters, leaving the default baseline on wide intervals. */
function liftLabel(label: Bounds, obstacles: readonly Bounds[]): number {
  const gap = 3;
  let lift = 0;
  // Visit the lowest edges first, so moving up can never re-enter an obstacle we already passed.
  const nearby = obstacles.filter((box) => label.x < box.x + box.w + gap && label.x + label.w + gap > box.x);
  for (const box of nearby.sort((a, b) => b.y + b.h - (a.y + a.h))) {
    if (label.y - lift >= box.y + box.h + gap || label.y + label.h - lift + gap <= box.y) continue;
    lift = label.y + label.h + gap - box.y;
  }
  return lift;
}

export class TabTie extends StaveTie {
  static override get CATEGORY(): string {
    return Category.TabTie;
  }

  static createHammeron(notes: TieNotes): TabTie {
    return new TabTie(notes, 'H');
  }

  static createPulloff(notes: TieNotes): TabTie {
    return new TabTie(notes, 'P');
  }

  private labelLift?: number;
  private sharedLabel = false;

  /** For direct drawing, call after each format with all the TAB connectors on a row. Factory does this automatically. */
  static layoutLabels(marks: readonly TabTie[], obstacles: readonly Bounds[] = []): void {
    const notes = new Set<Note>();
    const labels = [];
    for (const mark of marks) {
      mark.labelLift = undefined;
      mark.sharedLabel = false;
      if (!mark.text) continue;
      const { firstNote, lastNote, firstIndexes, lastIndexes } = mark.notes;
      if (firstNote) notes.add(firstNote);
      if (lastNote) notes.add(lastNote);
      const anchor = firstNote ?? lastNote!;
      const indexes = (firstNote ? firstIndexes : lastIndexes)!;
      const string = isTabNote(anchor) ? Math.min(...indexes.map((i) => anchor.getPositions()[i]?.str ?? 0)) : 0;
      labels.push({ mark, firstNote, lastNote, string });
    }
    if (!labels.length) return;

    // Work from the lower strings upwards. Equal labels between the same notes share ink, never a connector.
    const occupied = [...obstacles, ...endpointInk(notes)];
    const seen = new Map<Note | null, Map<Note | null, Set<string>>>();
    for (const { mark, firstNote, lastNote } of labels.sort((a, b) => b.string - a.string)) {
      const intervals = seen.get(firstNote ?? null) ?? new Map<Note | null, Set<string>>();
      seen.set(firstNote ?? null, intervals);
      const printed = intervals.get(lastNote ?? null) ?? new Set<string>();
      intervals.set(lastNote ?? null, printed);
      if (printed.has(mark.text)) {
        mark.sharedLabel = true;
        continue;
      }
      printed.add(mark.text);
      const { x, y } = mark.labelOrigin();
      const ink = mark.getTextInk(x, y);
      mark.labelLift = liftLabel(ink, occupied);
      occupied.push(ink.move(0, -mark.labelLift));
    }
  }

  /** The authored X shift is independent of the vertical clearance computed by layoutLabels(). */
  private labelOrigin(firstX = this.getFirstX(), lastX = this.getLastX()) {
    const note = this.notes.firstNote ?? this.notes.lastNote!;
    const x = (firstX + lastX - this.textMetrics.width) / 2 + this.renderOptions.textShiftX;
    const y = note.checkStave().getYForTopText() - 1;
    return { x, y };
  }

  /** A stand-alone connector also clears the amounts and accents on either end. */
  private labelPlacement(firstX?: number, lastX?: number) {
    const { x, y } = this.labelOrigin(firstX, lastX);
    if (this.labelLift !== undefined) return { x, y: y - this.labelLift };
    const { firstNote, lastNote } = this.notes;
    const notes = [firstNote, lastNote].filter((note): note is Note => !!note);
    return { x, y: y - liftLabel(this.getTextInk(x, y), endpointInk(notes)) };
  }

  /** Visible glyph bounds. A silent tie or a connector sharing its neighbor's sign has no label of its own. */
  getLabelBounds(): BoundingBox | undefined {
    if (!this.text || this.sharedLabel) return undefined;
    const { x, y } = this.labelPlacement();
    return this.getTextInk(x, y);
  }

  /** Full connector and label extent, available before drawing on SVG and Canvas. */
  override getBoundingBox(): BoundingBox {
    const ribbon = this.getRibbonBounds();
    const label = this.getLabelBounds();
    return label ? ribbon.mergeWith(label) : ribbon;
  }

  override renderTieText(firstX: number, lastX: number): void {
    if (!this.text || this.sharedLabel) return;
    const { x, y } = this.labelPlacement(firstX, lastX);
    const ctx = this.checkContext();
    ctx.save();
    this.renderText(ctx, x, y);
    ctx.restore();
  }

  /**
   * @param notes is a struct that has:
   *  {
   *    firstNote: Note,
   *    lastNote: Note,
   *    firstIndexes: [n1, n2, n3],
   *    lastIndexes: [n1, n2, n3]
   *  }
   *
   * @param text
   */
  constructor(notes: TieNotes, text?: string) {
    super(notes, text);
    // A one-letter tab technique has a distinct face from a written direction or a slide abbreviation.
    if (text && /^[a-z]$/i.test(text)) this.setFont(Metrics.getFontInfo('TabTie.techniqueLetter'));

    this.renderOptions.cp1 = 9;
    this.renderOptions.cp2 = 11;
    this.renderOptions.yShift = 3;

    this.direction = -1; // Tab tie's are always face up.
  }
}
