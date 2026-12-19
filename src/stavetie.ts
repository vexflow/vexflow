// Copyright (c) 2023-present VexFlow contributors: https://github.com/vexflow/vexflow/graphs/contributors
//
// Measures and draws indexed pitch ties, including partial ties and dashed editorial arcs.

import { BoundingBox } from './boundingbox';
import { Element } from './element';
import { Note } from './note';
import { ribbonParts } from './phraseribbon';
import { Category, isStaveNote } from './typeguard';
import { RuntimeError } from './util';

// For backwards compatibility with 3.0.9, firstNote and/or lastNote can be undefined or null.
// We prefer undefined instead of null.
// However, some of our test cases used to pass in null, so maybe there is client code relying on it.
export interface TieNotes {
  /** Local reach in pixels for a laissez vibrer tie on one outgoing pitched head. */
  laissezVibrer?: number;
  firstNote?: Note | null;
  lastNote?: Note | null;
  firstIndexes?: number[];
  lastIndexes?: number[];
}

export class StaveTie extends Element {
  static override get CATEGORY(): string {
    return Category.StaveTie;
  }

  public renderOptions: {
    cp1: number; // Curve control point 1
    cp2: number; // Curve control point 2
    shortTieCutoff: number; // below this we use short control points
    cp1Short: number;
    cp2Short: number;
    firstXShift: number;
    lastXShift: number;
    tieSpacing: number;
    textShiftX: number;
    yShift: number;
  };

  // notes is initialized by the constructor via this.setNotes(notes).
  protected notes!: TieNotes;

  protected direction?: number;

  /**
   * @param notes is a struct that has:
   *
   *  {
   *    firstNote: Note,
   *    lastNote: Note,
   *    firstIndexes: [n1, n2, n3],
   *    lastIndexes: [n1, n2, n3]
   *  }
   *
   * @param text
   */
  constructor(notes: TieNotes, text = '') {
    super();
    this.setNotes(notes);
    this.text = text;
    this.renderOptions = {
      cp1: 8, // Curve control point 1
      cp2: 12, // Curve control point 2
      shortTieCutoff: 10,
      cp1Short: 2,
      cp2Short: 8,
      textShiftX: 0,
      firstXShift: 0,
      lastXShift: 0,
      yShift: 7,
      tieSpacing: 0,
    };
  }

  /**
   * Returns either the direction explicitly set with setDirection, or
   * a logical direction based on lastNote or firstNote.
   */
  getDirection(): number {
    if (this.direction !== undefined && this.direction !== null) {
      return this.direction;
    } else if (this.notes.lastNote) {
      return this.notes.lastNote.getStemDirection();
    } else if (this.notes.firstNote) {
      return this.notes.firstNote.getStemDirection();
    } else {
      return 0;
    }
  }

  setDirection(direction: number): this {
    this.direction = direction;
    return this;
  }

  /**
   * Set the notes to attach this tie to.
   *
   * @param {!Object} notes The notes to tie up.
   */
  setNotes(notes: TieNotes): this {
    if (!notes.firstNote && !notes.lastNote) {
      throw new RuntimeError('BadArguments', 'Tie needs to have either firstNote or lastNote set.');
    }

    if (notes.laissezVibrer !== undefined) {
      const index = notes.firstIndexes?.[0] ?? 0;
      if (
        !Number.isFinite(notes.laissezVibrer) ||
        notes.laissezVibrer <= 0 ||
        !notes.firstNote ||
        !isStaveNote(notes.firstNote) ||
        notes.firstNote.isRest() ||
        notes.lastNote ||
        (notes.firstIndexes && notes.firstIndexes.length !== 1) ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= notes.firstNote.getKeys().length
      ) {
        throw new RuntimeError(
          'BadArguments',
          'A laissez vibrer tie needs one outgoing pitched head and a positive reach.'
        );
      }
    }

    if (!notes.firstIndexes) {
      notes.firstIndexes = [0];
    }
    if (!notes.lastIndexes) {
      notes.lastIndexes = [0];
    }

    if (notes.firstIndexes.length !== notes.lastIndexes.length) {
      throw new RuntimeError('BadArguments', 'Tied notes must have same number of indexes.');
    }

    this.notes = notes;
    return this;
  }

  /**
   * @return {boolean} Returns true if this is a partial bar.
   */
  isPartial(): boolean {
    return !this.notes.firstNote || !this.notes.lastNote;
  }

  /**
   * @param params.firstX is specified in pixels.
   * @param params.lastX is specified in pixels.
   */
  private *tieCurves(params: {
    direction: number;
    firstX: number;
    lastX: number;
    lastYs: number[];
    firstYs: number[];
  }) {
    if (params.firstYs.length === 0 || params.lastYs.length === 0) {
      throw new RuntimeError('BadArguments', 'No Y-values to render');
    }

    let cp1 = this.renderOptions.cp1;
    let cp2 = this.renderOptions.cp2;

    if (Math.abs(params.lastX - params.firstX) < this.renderOptions.shortTieCutoff) {
      // do not get super exaggerated curves for very short ties
      cp1 = this.renderOptions.cp1Short;
      cp2 = this.renderOptions.cp2Short;
    }

    const firstXShift = this.renderOptions.firstXShift;
    const lastXShift = this.renderOptions.lastXShift;
    const yShift = this.renderOptions.yShift * params.direction;

    // setNotes(...) verified that firstIndexes and lastIndexes are not undefined.
    // As a result, we use the ! non-null assertion operator here.

    const firstIndexes = this.notes.firstIndexes!;

    const lastIndexes = this.notes.lastIndexes!;
    for (let i = 0; i < firstIndexes.length; ++i) {
      const cpX = (params.lastX + lastXShift + (params.firstX + firstXShift)) / 2;
      // firstY and lastY are specified in pixels.
      const firstY = params.firstYs[firstIndexes[i]] + yShift;
      const lastY = params.lastYs[lastIndexes[i]] + yShift;

      if (isNaN(firstY) || isNaN(lastY)) {
        throw new RuntimeError('BadArguments', 'Bad indexes for tie rendering.');
      }

      const topControlPointY = (firstY + lastY) / 2 + (cp1 + this.layoutRise) * params.direction;
      const bottomControlPointY = (firstY + lastY) / 2 + (cp2 + this.layoutRise) * params.direction;

      yield {
        x1: params.firstX + firstXShift,
        x2: params.lastX + lastXShift,
        firstY,
        lastY,
        cpX,
        topControlPointY,
        bottomControlPointY,
      };
    }
  }

  private layoutRise = 0;

  /** Fit the tied head pairs together without changing their pitch or authored offsets. */
  setLayoutRise(rise: number): void {
    this.layoutRise = rise;
  }

  hasManualControls(): boolean {
    const { cp1, cp2, cp1Short, cp2Short } = this.renderOptions;
    return cp1 !== 8 || cp2 !== 12 || cp1Short !== 2 || cp2Short !== 8;
  }

  getRouteParts(): BoundingBox[] {
    this.synchronizeIndexes();
    const ribbons = this.tieCurves({
      firstX: this.getFirstX(),
      lastX: this.getLastX(),
      firstYs: this.getFirstYs(),
      lastYs: this.getLastYs(),
      direction: this.getDirection(),
    });
    const parts: BoundingBox[] = [];
    for (const r of ribbons) {
      const start = { x: r.x1, y: r.firstY },
        end = { x: r.x2, y: r.lastY };
      parts.push(
        ...ribbonParts(
          [start, { x: r.cpX, y: r.topControlPointY }, end],
          [start, { x: r.cpX, y: this.style?.lineDash ? r.topControlPointY : r.bottomControlPointY }, end],
          this.style?.lineDash ? (this.style.lineWidth ?? 1) / 2 : 0
        )
      );
    }
    return parts;
  }

  /** Conservative convex hull of filled ribbons, excluding optional tie text. */
  getRibbonBounds(): BoundingBox {
    this.synchronizeIndexes();
    const curves = this.tieCurves({
      firstX: this.getFirstX(),
      lastX: this.getLastX(),
      firstYs: this.getFirstYs(),
      lastYs: this.getLastYs(),
      direction: this.getDirection(),
    });
    let box: BoundingBox | undefined;
    for (const { x1, x2, firstY, lastY, topControlPointY, bottomControlPointY } of curves) {
      const edge = this.style?.lineDash ? topControlPointY : bottomControlPointY;
      const padding = this.style?.lineDash ? (this.style.lineWidth ?? 1) / 2 : 0;
      const top = Math.min(firstY, lastY, topControlPointY, edge) - padding;
      const bottom = Math.max(firstY, lastY, topControlPointY, edge) + padding;
      const part = new BoundingBox(Math.min(x1, x2) - padding, top, Math.abs(x2 - x1) + 2 * padding, bottom - top);
      box = box ? box.mergeWith(part) : part;
    }
    return box ?? new BoundingBox(this.getFirstX(), this.getFirstYs()[0], 0, 0);
  }

  renderTie(params: { direction: number; firstX: number; lastX: number; lastYs: number[]; firstYs: number[] }): void {
    const ctx = this.checkContext();
    const clsAttribute = this.getAttribute('class');
    ctx.openGroup('stavetie' + (clsAttribute ? ' ' + clsAttribute : ''), this.getAttribute('id'));
    for (const { x1, x2, firstY, lastY, cpX, topControlPointY, bottomControlPointY } of this.tieCurves(params)) {
      ctx.beginPath();
      ctx.moveTo(x1, firstY);
      ctx.quadraticCurveTo(cpX, topControlPointY, x2, lastY);
      if (this.style?.lineDash) {
        ctx.save();
        this.applyStyle(ctx);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.quadraticCurveTo(cpX, bottomControlPointY, x1, firstY);
      ctx.closePath();
      ctx.fill();
    }
    this.drawPointerRect();
    ctx.closeGroup();
  }

  /**
   * @param firstX specified in pixels
   * @param lastX specified in pixels
   */
  renderTieText(firstX: number, lastX: number): void {
    const ctx = this.checkContext();
    const stave = this.notes.firstNote?.checkStave() ?? this.notes.lastNote?.checkStave();
    if (stave) {
      ctx.save();
      ctx.setFont(this.fontInfo);
      const centerX = (firstX + lastX - ctx.measureText(this.text).width) / 2;
      ctx.fillText(this.text, centerX + this.renderOptions.textShiftX, stave.getYForTopText() - 1);
      ctx.restore();
    }
  }

  /**
   * Returns the TieNotes structure of the first and last note this tie connects.
   */
  getNotes(): TieNotes {
    return this.notes;
  }

  /**
   * Returns the X position in pixels that the tie will be drawn starting from;
   * ideally from the firstNote, alternatively from the lastNote, or 0 if all else fails.
   */
  getFirstX(): number {
    const note = this.notes.firstNote;
    if (this.notes.laissezVibrer !== undefined && note && isStaveNote(note)) {
      const head = note.getHeadInk()[this.notes.firstIndexes![0]];
      return head.x + head.w + this.renderOptions.tieSpacing;
    }
    if (this.notes.firstNote) {
      return this.notes.firstNote.getTieRightX() + this.renderOptions.tieSpacing;
    } else if (this.notes.lastNote) {
      return this.notes.lastNote.checkStave().getTieStartX();
    } else {
      return 0;
    }
  }

  /**
   * Returns the X position in pixels that the tie will be drawn ending at;
   * ideally from the firstNote, alternatively from the lastNote, or 0 if all else fails.
   */
  getLastX(): number {
    if (this.notes.laissezVibrer !== undefined) return this.getFirstX() + this.notes.laissezVibrer;
    if (this.notes.lastNote) {
      return this.notes.lastNote.getTieLeftX() + this.renderOptions.tieSpacing;
    } else if (this.notes.firstNote) {
      return this.notes.firstNote.checkStave().getTieEndX();
    } else {
      return 0;
    }
  }

  /**
   * Get the Y positions of the places where a tie needs to be drawn starting from.
   */
  getFirstYs(): number[] {
    if (this.notes.firstNote) {
      return this.notes.firstNote.getYs();
    } else if (this.notes.lastNote) {
      return this.notes.lastNote.getYs();
    } else {
      return [0];
    }
  }

  /**
   * Get the Y positions of the places where a tie needs to be drawn ending at.
   */
  getLastYs(): number[] {
    if (this.notes.lastNote) {
      return this.notes.lastNote.getYs();
    } else if (this.notes.firstNote) {
      return this.notes.firstNote.getYs();
    } else {
      return [0];
    }
  }

  /**
   * If a tie has firstNote and not lastNote, or vice-versa, then their
   * firstIndexes and lastIndexes need to be equal to each other.
   *
   * Does nothing if both notes.firstNote and notes.lastNote are defined (or
   * if neither are)
   *
   * (Note that after doing so they share a common Array object, so any change
   * to one will affect the other; this behavior may change in a future release)
   */
  synchronizeIndexes(): void {
    if (this.notes.firstNote && this.notes.lastNote) {
      return;
    } else if (!this.notes.firstNote && !this.notes.lastNote) {
      return;
    } else if (this.notes.firstNote) {
      this.notes.lastIndexes = this.notes.firstIndexes;
    } else {
      // this.notes.lastNote defined, but not firstNote
      this.notes.firstIndexes = this.notes.lastIndexes;
    }
  }

  /**
   * The box of the curves the tie draws, excluding the optional tie text.  A tie with an end note, a
   * partial tie that runs to or from the stave edge, and a let-ring tie, which covers only the local
   * curve leaving its selected head, all take their box from the same route parts.  A tie with no
   * indexes draws no curves, so its box is getRibbonBounds()'s zero-size box at the tie's start.
   */
  override getBoundingBox(): BoundingBox {
    const parts = this.getRouteParts();
    if (parts.length === 0) return this.getRibbonBounds();
    return parts.reduce((box, part) => box.mergeWith(part));
  }

  override draw(): boolean {
    this.checkContext();
    this.setRendered();
    this.synchronizeIndexes();
    const firstX = this.getFirstX();
    const lastX = this.getLastX();
    this.renderTie({
      firstX,
      lastX,
      firstYs: this.getFirstYs(),
      lastYs: this.getLastYs(),
      direction: this.getDirection(), // note: not this.direction
    });

    this.renderTieText(firstX, lastX);
    return true;
  }
}
