// Copyright (c) 2023-present VexFlow contributors: https://github.com/vexflow/vexflow/graphs/contributors
// MIT License
//
// Indexed tablature slides use the same measured label placement as hammer-ons and pull-offs.

import { BoundingBox } from './boundingbox';
import { TieNotes } from './stavetie';
import { TabNote } from './tabnote';
import { TabTie } from './tabtie';
import { Category } from './typeguard';
import { RuntimeError } from './util';

export class TabSlide extends TabTie {
  static override get CATEGORY(): string {
    return Category.TabSlide;
  }

  static get SLIDE_UP(): number {
    return 1;
  }

  static get SLIDE_DOWN(): number {
    return -1;
  }

  static createSlideUp(notes: TieNotes): TabSlide {
    return new TabSlide(notes, TabSlide.SLIDE_UP);
  }

  static createSlideDown(notes: TieNotes): TabSlide {
    return new TabSlide(notes, TabSlide.SLIDE_DOWN);
  }

  /**
   * @param notes is a struct of the form:
   *  {
   *    firstNote: Note,
   *    lastNote: Note,
   *    firstIndexes: [n1, n2, n3],
   *    lastIndexes: [n1, n2, n3]
   *  }
   * @param notes.firstNote the starting note of the slide
   * @param notes.lastNote the ending note of the slide
   * @param notes.firstIndexes specifies which string + fret positions of the TabNote are used in this slide. zero indexed.
   * @param notes.lastIndexes selects the arrival fret, which can have a different index in the destination chord.
   *
   * @param direction TabSlide.SLIDE_UP or TabSlide.SLIDE_DOWN
   */
  constructor(notes: TieNotes, direction?: number) {
    super(notes, 'sl.');

    // Determine the direction automatically if it is not provided.
    if (!direction && notes.firstNote && notes.lastNote) {
      const first = (notes.firstNote as TabNote).getPositions()[notes.firstIndexes![0]].fret;
      const last = (notes.lastNote as TabNote).getPositions()[notes.lastIndexes![0]].fret;
      direction = parseInt(String(first), 10) > parseInt(String(last), 10) ? TabSlide.SLIDE_DOWN : TabSlide.SLIDE_UP;
    }

    this.direction = direction ?? TabSlide.SLIDE_UP;
    this.renderOptions.cp1 = 11;
    this.renderOptions.cp2 = 14;
    this.renderOptions.yShift = 0.5;
  }

  /** A slide is a straight six-pixel diagonal across its string. Include the stroke at each endpoint. */
  override getRibbonBounds(): BoundingBox {
    this.synchronizeIndexes();
    const first = this.getFirstX(),
      last = this.getLastX();
    const ys = this.getFirstYs();
    const centers = this.notes.firstIndexes!.map((index) => ys[index] + this.renderOptions.yShift);
    const padding = (this.style?.lineWidth ?? 1) / 2;
    const top = Math.min(...centers) - 3 - padding;
    return new BoundingBox(
      Math.min(first, last) - padding,
      top,
      Math.abs(last - first) + 2 * padding,
      Math.max(...centers) + 3 + padding - top
    );
  }

  /**
   * @param params.firstX is specified in pixels.
   * @param params.lastX is specified in pixels.
   */
  override renderTie(params: {
    direction: number;
    firstX: number;
    lastX: number;
    lastYs: number[];
    firstYs: number[];
  }): void {
    if (params.firstYs.length === 0 || params.lastYs.length === 0) {
      throw new RuntimeError('BadArguments', 'No Y-values to render');
    }

    const ctx = this.checkContext();
    const firstX = params.firstX; // pixel units
    const firstYs = params.firstYs;
    const lastX = params.lastX; // pixel units

    const direction = params.direction;
    if (direction !== TabSlide.SLIDE_UP && direction !== TabSlide.SLIDE_DOWN) {
      throw new RuntimeError('BadSlide', 'Invalid slide direction');
    }

    const firstIndexes = this.notes.firstIndexes!;
    for (let i = 0; i < firstIndexes.length; ++i) {
      const slideY = firstYs[firstIndexes[i]] + this.renderOptions.yShift;

      if (isNaN(slideY)) {
        throw new RuntimeError('BadArguments', 'Bad indexes for slide rendering.');
      }

      ctx.beginPath();
      ctx.moveTo(firstX, slideY + 3 * direction);
      ctx.lineTo(lastX, slideY - 3 * direction);
      ctx.closePath();
      ctx.stroke();
    }

    this.setRendered();
  }
}
