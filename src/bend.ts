// Copyright (c) 2023-present VexFlow contributors: https://github.com/vexflow/vexflow/graphs/contributors
// MIT License
// Finger bends on individual strings, with shared engraving geometry for the amount and contour.

import { BoundingBox } from './boundingbox';
import { Element, ElementStyle } from './element';
import { FontInfo } from './font';
import { bendAmount, copyBend, stringHeadIndex, TimedStringBend } from './guitargesture';
import { Metrics } from './metrics';
import { Modifier } from './modifier';
import { ModifierContextState } from './modifiercontext';
import { Note } from './note';
import { Category, isTabNote } from './typeguard';
import { RuntimeError } from './util';

export interface BendPhrase {
  x?: number;
  type: number;
  text: string;
  width?: number;
  drawWidth?: number;
}

/** Bend implements tablature bends. */
export class Bend extends Modifier {
  static override get CATEGORY(): string {
    return Category.Bend;
  }

  /** A vertical attack into an already raised pitch. */
  static readonly PREBEND = 2;
  /** Continue at the raised pitch before a release. */
  static readonly HOLD = 3;

  static get UP(): number {
    return 0;
  }

  static get DOWN(): number {
    return 1;
  }

  // Arrange bends in `ModifierContext`
  static format(bends: Bend[], state: ModifierContextState): boolean {
    if (!bends || bends.length === 0) return false;

    // Keep each chord together even when modifiers from simultaneous voices interleave.
    const chords = new Map<Note, Bend[]>();
    for (const bend of bends) {
      const note = bend.checkAttachedNote();
      const chord = chords.get(note) ?? [];
      chord.push(bend);
      chords.set(note, chord);
      if (isTabNote(note)) state.topTextLine = Math.max(state.topTextLine, note.leastString() - 1);
    }

    let width = 0;
    for (const [note, chord] of chords) {
      if (isTabNote(note)) {
        const positions = note.getPositions();
        // The upper string takes the inside curve. A lower string must pass to its right.
        chord.sort((a, b) => positions[a.checkIndex()].str - positions[b.checkIndex()].str);
      }
      for (const bend of chord) {
        bend.setXShift(width);
        width = bend.getWidth();
        bend.setTextLine(state.topTextLine);
      }
    }
    state.rightShift += width;
    state.topTextLine += 1;
    return true;
  }

  private timing?: TimedStringBend;

  /** Construct a single rise with optional hold and release. Phase ends are fractions of the host attack. */
  static timed(spec: TimedStringBend): Bend {
    const timing = copyBend(spec);
    const bend = new Bend([{ type: Bend.UP, text: bendAmount(timing) }]);
    bend.timing = timing;
    if (timing.labelFont) bend.setFont(timing.labelFont);
    else bend.updateWidth();
    return bend;
  }

  protected tap: string;
  protected phrase: BendPhrase[];
  /** Keep the author's fixed widths separate from those derived from the active font. */
  private readonly labels: { text: Element; autoWidth: boolean }[];

  protected styleLine: ElementStyle = Metrics.getStyle('Bend.line');

  /** Set the element style used for rendering the lines. */
  setStyleLine(style: ElementStyle): this {
    this.styleLine = style;
    return this;
  }

  /** Get the element style used for rendering the lines. */
  getStyleLine(): ElementStyle {
    return this.styleLine;
  }

  public renderOptions: {
    releaseWidth: number;
    bendWidth: number;
  };

  /**
   * Example of a phrase:
   * ```
   *    [{
   *     type: UP,
   *     text: "whole"
   *     width: 8;
   *   },
   *   {
   *     type: DOWN,
   *     text: "whole"
   *     width: 8;
   *   },
   *   {
   *     type: UP,
   *     text: "half"
   *     width: 8;
   *   },
   *   {
   *     type: UP,
   *     text: "whole"
   *     width: 8;
   *   },
   *   {
   *     type: DOWN,
   *     text: "1 1/2"
   *     width: 8;
   *   }]
   * ```
   */
  constructor(phrase: BendPhrase[]) {
    super();

    this.xShift = 0;
    this.tap = '';
    this.renderOptions = {
      bendWidth: 8,
      releaseWidth: 8,
    };

    this.phrase = phrase.map((phase) => ({ ...phase }));
    this.labels = phrase.map(({ text, width }) => ({
      text: new Element(Category.Bend).setText(text),
      autoWidth: width === undefined,
    }));

    this.updateWidth();
  }

  /** Invalidate spacing as well as the painted face, including changes through setFontSize(). */
  override setFont(font?: string | FontInfo, size?: string | number, weight?: string | number, style?: string): this {
    super.setFont(font, size, weight, style);
    for (const label of this.labels) label.text.setFont(this.fontInfo);
    return this.updateWidth();
  }

  /** Set horizontal shift in pixels. */
  override setXShift(value: number): this {
    this.xShift = value;
    this.updateWidth();
    return this;
  }

  setTap(value: string): this {
    this.tap = value;
    return this;
  }

  getTextHeight(): number {
    return Math.max(0, ...this.labels.map((label) => label.text.getHeight()));
  }

  /** Keep the arrow on the exact rise fraction. Reserve overhangs outside the clock, including late peaks. */
  private timedSpacing(timing: TimedStringBend) {
    const width = this.labels[0].text.getWidth();
    const extent = Math.max(48, width + 18);
    const offset = (extent * timing.rise[0]) / timing.rise[1];
    const inset = Math.max(0, width / 2 + 2 - offset);
    const overhang = Math.max(0, offset + width / 2 + 6 - extent);
    return { extent, inset, width: inset + extent + overhang };
  }

  /** Recalculate width. */
  protected updateWidth(): this {
    if (this.timing) {
      this.setWidth(this.xShift + this.timedSpacing(this.timing).width);
      return this;
    }

    let totalWidth = 0;
    for (let i = 0; i < this.phrase.length; ++i) {
      const bend = this.phrase[i];
      if (!this.labels[i].autoWidth && bend.width !== undefined) {
        totalWidth += bend.width;
      } else {
        const additionalWidth = bend.type === Bend.UP ? this.renderOptions.bendWidth : this.renderOptions.releaseWidth;

        bend.width = Math.max(additionalWidth, this.labels[i].text.getWidth()) + 3;
        bend.drawWidth = bend.width / 2;
        totalWidth += bend.width;
      }
    }

    this.setWidth(totalWidth + this.xShift);
    return this;
  }

  /** Place the upper edge above the selected chord, including an up-stem on a pitched stave. */
  private placement() {
    const note = this.checkAttachedNote();
    const index = this.checkIndex();
    if (
      this.timing &&
      (isTabNote(note)
        ? note.getPositions()[index]?.str !== this.timing.string
        : !this.timing.drawOnStaff || stringHeadIndex(note, this.timing.string) !== index)
    )
      throw new RuntimeError('BadArguments', 'Attach the timed bend to its authored string.');
    const start = note.getModifierStartXY(Modifier.Position.RIGHT, index);
    start.x += 3;
    start.y += 0.5;
    const stave = note.checkStave();
    const spacing = stave.getSpacingBetweenLines();
    let top = Math.min(...note.getYs());
    if (!isTabNote(note)) {
      top = Math.min(top, stave.getYForLine(0));
      if (note.hasStem()) top = Math.min(top, note.getStemExtents().topY);
    }
    const annotationY = top - (this.textLine + 1) * spacing - 1;
    const bendHeight = annotationY + 4;
    return { start, annotationY, bendHeight };
  }

  /** Resolve each phase once against the same measured extent for layout and drawing. */
  private phasePositions(startX: number, timing: TimedStringBend) {
    const { extent, inset } = this.timedSpacing(timing);
    const left = startX + this.xShift + inset;
    const phaseX = ([n, d]: readonly [number, number]) => left + (extent * n) / d;
    const peak = phaseX(timing.rise);
    const held = timing.hold ? phaseX(timing.hold) : peak;
    const end = timing.release ? phaseX(timing.release) : undefined;
    return { left, peak, held, end };
  }

  /** Measured amount for a timed bend. Available after formatting, before either backend draws. */
  getLabelBounds(): BoundingBox | undefined {
    if (!this.timing) return undefined;
    const { start, annotationY } = this.placement();
    const { peak } = this.phasePositions(start.x, this.timing);
    const label = this.labels[0].text;
    return label.getTextInk(peak - label.getWidth() / 2, annotationY);
  }

  /** Keep the contour and amount separate so adjoining technique labels can use the space beside the peak. */
  getTimedInkParts(): BoundingBox[] {
    if (!this.timing) return [];
    const { start, bendHeight } = this.placement();
    const { left, peak, held, end } = this.phasePositions(start.x, this.timing);
    const padding = (this.styleLine.lineWidth ?? 1) / 2;
    const minX = Math.min(left, peak - 4) - padding;
    const maxX = Math.max((end ?? peak) + 4, held) + padding;
    return [
      new BoundingBox(minX, bendHeight - padding, maxX - minX, start.y - bendHeight + 2 * padding),
      this.getLabelBounds()!,
    ];
  }

  /** Draw the bend on the rendering context. */
  override draw(): void {
    const ctx = this.checkContext();
    const { start, annotationY, bendHeight } = this.placement();
    this.setRendered();
    const xShift = this.xShift;

    const renderBend = (x: number, y: number, width: number, height: number) => {
      const cpX = x + width;
      const cpY = y;

      this.applyStyle(ctx, this.styleLine);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cpX, cpY, x + width, height);
      ctx.stroke();
    };

    const renderRelease = (x: number, y: number, width: number, height: number) => {
      this.applyStyle(ctx, this.styleLine);
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.quadraticCurveTo(x + width, height, x + width, y);
      ctx.stroke();
    };

    const renderArrowHead = (x: number, y: number, direction: number) => {
      const width = 4;
      const yBase = y + width * direction;

      ctx.beginPath();
      ctx.moveTo(x, y); // tip of the arrow
      ctx.lineTo(x - width, yBase);
      ctx.lineTo(x + width, yBase);
      ctx.closePath();
      ctx.fill();
    };

    const renderText = (x: number, text: string) => {
      ctx.setFont(this.fontInfo);
      const renderX = x - ctx.measureText(text).width / 2;
      ctx.fillText(text, renderX, annotationY);
    };

    if (this.timing) {
      const { left, peak, held, end } = this.phasePositions(start.x, this.timing);
      renderBend(left, start.y, peak - left, bendHeight);
      renderArrowHead(peak, bendHeight, 1);
      const label = this.labels[0].text;
      label.renderText(ctx, peak - label.getWidth() / 2, annotationY);
      if (this.timing.hold) {
        ctx.beginPath();
        ctx.moveTo(peak, bendHeight);
        ctx.lineTo(held, bendHeight);
        ctx.stroke();
      }
      if (end !== undefined) {
        renderRelease(held, start.y, end - held, bendHeight);
        renderArrowHead(end, start.y, -1);
      }
      return;
    }

    let lastBend = undefined;
    let lastBendDrawWidth = 0;
    let lastDrawnWidth = 0;
    if (this.tap?.length) {
      const tapStart = this.checkAttachedNote().getModifierStartXY(Modifier.Position.CENTER, this.checkIndex());
      renderText(tapStart.x, this.tap);
    }

    for (let i = 0; i < this.phrase.length; ++i) {
      const bend = this.phrase[i];
      const drawWidth = (bend.drawWidth ?? 0) + (i === 0 ? xShift : 0);

      lastDrawnWidth = drawWidth + lastBendDrawWidth - (i === 1 ? xShift : 0);
      if (bend.type === Bend.UP) {
        if (lastBend && lastBend.type === Bend.UP) {
          renderArrowHead(start.x, bendHeight, +1);
        }

        renderBend(start.x, start.y, lastDrawnWidth, bendHeight);
      }

      if (bend.type === Bend.PREBEND || bend.type === Bend.HOLD) {
        this.applyStyle(ctx, this.styleLine);
        ctx.beginPath();
        ctx.moveTo(start.x, bend.type === Bend.PREBEND ? start.y : bendHeight);
        if (bend.type === Bend.PREBEND) ctx.lineTo(start.x, bendHeight);
        ctx.lineTo(start.x + lastDrawnWidth, bendHeight);
        ctx.stroke();
        if (bend.type === Bend.PREBEND) renderArrowHead(start.x, bendHeight, +1);
      }

      if (bend.type === Bend.DOWN) {
        if (lastBend && [Bend.UP, Bend.PREBEND, Bend.HOLD].includes(lastBend.type)) {
          renderRelease(start.x, start.y, lastDrawnWidth, bendHeight);
        }

        if (lastBend && lastBend.type === Bend.DOWN) {
          renderArrowHead(start.x, start.y, -1);
          renderRelease(start.x, start.y, lastDrawnWidth, bendHeight);
        }

        if (!lastBend) {
          lastDrawnWidth = drawWidth;
          renderRelease(start.x, start.y, lastDrawnWidth, bendHeight);
        }
      }

      renderText(start.x + lastDrawnWidth, bend.text);
      lastBend = bend;
      lastBendDrawWidth = drawWidth;
      lastBend.x = start.x;

      start.x += lastDrawnWidth;
    }

    if (!lastBend || lastBend.x === undefined) {
      throw new RuntimeError('NoLastBendForBend', 'Internal error.');
    }

    // Final arrowhead and text
    if (lastBend.type === Bend.UP) {
      renderArrowHead(lastBend.x + lastDrawnWidth, bendHeight, +1);
    } else if (lastBend.type === Bend.DOWN) {
      renderArrowHead(lastBend.x + lastDrawnWidth, start.y, -1);
    }
  }
}
