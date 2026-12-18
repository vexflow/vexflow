// Copyright (c) 2023-present VexFlow contributors: https://github.com/vexflow/vexflow/graphs/contributors
// MIT License
// Text annotations with independently overridable horizontal and vertical layout.
import { Font } from './font';
import { Metrics } from './metrics';
import { Modifier, ModifierPosition } from './modifier';
import { ModifierContextState } from './modifiercontext';
import { Stave } from './stave';
import { Stem } from './stem';
import { StemmableNote } from './stemmablenote';
import { Tables } from './tables';
import { Category, isStemmableNote, isTabNote } from './typeguard';
import { log, RuntimeError } from './util';

// eslint-disable-next-line
function L(...args: any[]) {
  if (Annotation.DEBUG) log('VexFlow.Annotation', args);
}

export enum AnnotationHorizontalJustify {
  LEFT = 1,
  CENTER = 2,
  RIGHT = 3,
  CENTER_STEM = 4,
}

export enum AnnotationVerticalJustify {
  TOP = 1,
  CENTER = 2,
  BOTTOM = 3,
  CENTER_STEM = 4,
}

/**
 * Annotations are modifiers that can be attached to
 * notes.
 *
 * See `tests/annotation_tests.ts` for usage examples.
 */
export class Annotation extends Modifier {
  /** To enable logging for this class. Set `VexFlow.Annotation.DEBUG` to `true`. */
  static DEBUG: boolean = false;

  /** Annotations category string. */
  static override get CATEGORY(): string {
    return Category.Annotation;
  }

  /** Text annotations can be positioned and justified relative to the note. */
  static HorizontalJustify = AnnotationHorizontalJustify;

  static HorizontalJustifyString: Record<string, number> = {
    left: AnnotationHorizontalJustify.LEFT,
    right: AnnotationHorizontalJustify.RIGHT,
    center: AnnotationHorizontalJustify.CENTER,
    centerStem: AnnotationHorizontalJustify.CENTER_STEM,
  };

  static VerticalJustify = AnnotationVerticalJustify;

  static VerticalJustifyString: Record<string, number> = {
    above: AnnotationVerticalJustify.TOP,
    top: AnnotationVerticalJustify.TOP,
    below: AnnotationVerticalJustify.BOTTOM,
    bottom: AnnotationVerticalJustify.BOTTOM,
    center: AnnotationVerticalJustify.CENTER,
    centerStem: AnnotationVerticalJustify.CENTER_STEM,
  };

  // Use the same padding for annotations as note head so the
  // words don't run into each other.
  static get minAnnotationPadding(): number {
    return Metrics.get('NoteHead.minPadding');
  }
  /** Arrange annotations within a `ModifierContext` */
  static format(annotations: Annotation[], state: ModifierContextState): boolean {
    if (!annotations || annotations.length === 0) return false;
    let leftWidth = 0;
    let rightWidth = 0;
    let maxLeftGlyphWidth = 0;
    let maxRightGlyphWidth = 0;
    for (let i = 0; i < annotations.length; ++i) {
      const annotation = annotations[i];
      // Text height is expressed in fractional stave spaces.
      const textLines = (2 + annotation.getLayoutHeight()) / Tables.STAVE_LINE_DISTANCE;
      let verticalSpaceNeeded = textLines;

      const note = annotation.checkAttachedNote();
      const glyphWidth = note.getGlyphWidth();
      // An annotation that doesn't report its width leaves the spacing around its note alone.
      if (annotation.getReportWidth()) {
        // Get the text width from the font metrics.
        const textWidth = annotation.getWidth() + 2 * annotation.connectorPadding;
        if (annotation.horizontalJustification === AnnotationHorizontalJustify.RIGHT) {
          maxLeftGlyphWidth = Math.max(glyphWidth, maxLeftGlyphWidth);
          leftWidth = Math.max(leftWidth, textWidth) + Annotation.minAnnotationPadding;
        } else if (annotation.horizontalJustification === AnnotationHorizontalJustify.LEFT) {
          maxRightGlyphWidth = Math.max(glyphWidth, maxRightGlyphWidth);
          rightWidth = Math.max(rightWidth, textWidth);
        } else {
          leftWidth = Math.max(leftWidth, textWidth / 2) + Annotation.minAnnotationPadding;
          rightWidth = Math.max(rightWidth, textWidth / 2);
          maxLeftGlyphWidth = Math.max(glyphWidth / 2, maxLeftGlyphWidth);
          maxRightGlyphWidth = Math.max(glyphWidth / 2, maxRightGlyphWidth);
        }
      }

      const stave: Stave | undefined = note.getStave();
      const stemDirection = note.hasStem() ? note.getStemDirection() : Stem.UP;
      let stemHeight = 0;
      let lines = 5;

      if (isTabNote(note)) {
        if (note.renderOptions.drawStem) {
          const stem = (note as StemmableNote).getStem();
          if (stem) {
            stemHeight = Math.abs(stem.getHeight()) / Tables.STAVE_LINE_DISTANCE;
          }
        } else {
          stemHeight = 0;
        }
      } else if (isStemmableNote(note)) {
        const stem = note.getStem();
        if (stem && note.getNoteType() === 'n') {
          stemHeight = Math.abs(stem.getHeight()) / Tables.STAVE_LINE_DISTANCE;
        }
      }
      if (stave) {
        lines = stave.getNumLines();
      }

      if (annotation.verticalJustification === this.VerticalJustify.TOP) {
        let noteLine = note.getLineNumber(true);
        if (isTabNote(note)) {
          noteLine = lines - (note.leastString() - 0.5);
        }
        if (stemDirection === Stem.UP) {
          noteLine += stemHeight;
        }
        const curTop = noteLine + state.topTextLine + 0.5;
        if (curTop < lines) {
          annotation.setTextLine(lines - noteLine);
          verticalSpaceNeeded += lines - noteLine;
          state.topTextLine = verticalSpaceNeeded;
        } else {
          annotation.setTextLine(state.topTextLine);
          state.topTextLine += verticalSpaceNeeded;
        }
      } else if (annotation.verticalJustification === this.VerticalJustify.BOTTOM) {
        let noteLine = lines - note.getLineNumber();
        if (isTabNote(note)) {
          noteLine = note.greatestString() - 1;
        }
        if (stemDirection === Stem.DOWN) {
          noteLine += stemHeight;
        }
        const curBottom = noteLine + state.textLine + 1;
        if (curBottom < lines) {
          annotation.setTextLine(lines - curBottom);
          verticalSpaceNeeded += lines - curBottom;
          state.textLine = verticalSpaceNeeded;
        } else {
          annotation.setTextLine(state.textLine);
          state.textLine += verticalSpaceNeeded;
        }
      } else {
        annotation.setTextLine(state.textLine);
      }
    }
    const rightOverlap = Math.min(
      Math.max(rightWidth - maxRightGlyphWidth, 0),
      Math.max(rightWidth - state.rightShift, 0)
    );
    const leftOverlap = Math.min(Math.max(leftWidth - maxLeftGlyphWidth, 0), Math.max(leftWidth - state.leftShift, 0));
    state.leftShift += leftOverlap;
    state.rightShift += rightOverlap;
    return true;
  }

  protected horizontalJustification: AnnotationHorizontalJustify;
  protected verticalJustification: AnnotationVerticalJustify;
  /** Optional absolute baseline for lyrics aligned across a stave or system. */
  protected textBaseline?: number;
  /**
   * Whether the text's width counts when notes are spaced.  When false, the annotation is drawn as
   * usual but `format` leaves it out of the note's left and right widths, so it doesn't push the notes
   * apart.  An annotation is sometimes a message to the player that starts at one note but runs past
   * it, such as "listen to violins" or "prepare mute change"; spacing the notes around it would pull
   * the measure out of shape.  Lyrics usually should be spaced around, which is the default.
   */
  protected reportWidth: boolean = true;

  /**
   * Annotations inherit from `Modifier` and is positioned correctly when
   * in a `ModifierContext`.
   * Create a new `Annotation` with the string `text`.
   */
  constructor(text: string) {
    super();

    this.text = text;
    this.horizontalJustification = AnnotationHorizontalJustify.CENTER;
    // warning: the default in the constructor is TOP, but in the factory the default is BOTTOM.
    // this is to support legacy application that may expect this.
    this.verticalJustification = AnnotationVerticalJustify.TOP;
  }

  /**
   * Set vertical position of text (above or below stave).
   * @param just value in `AnnotationVerticalJustify`.
   */
  setVerticalJustification(just: string | AnnotationVerticalJustify): this {
    this.verticalJustification = typeof just === 'string' ? Annotation.VerticalJustifyString[just] : just;
    return this;
  }

  /** Get the annotation's position relative to the note. */
  getVerticalJustification(): AnnotationVerticalJustify {
    return this.verticalJustification;
  }

  /**
   * Set whether the text's width counts when notes are spaced (default true).  With false, the
   * annotation doesn't widen the space around its note: for a message to the player that starts at the
   * note but isn't about it alone, such as "listen to violins".
   */
  setReportWidth(reportWidth: boolean): this {
    this.reportWidth = reportWidth;
    return this;
  }

  /** Whether the text's width counts when notes are spaced. */
  getReportWidth(): boolean {
    return this.reportWidth;
  }

  /**
   * Get horizontal justification.
   */
  getJustification(): AnnotationHorizontalJustify {
    return this.horizontalJustification;
  }

  /**
   * Set horizontal justification.
   * @param just value in `Annotation.Justify`.
   */
  setJustification(just: string | AnnotationHorizontalJustify): this {
    this.horizontalJustification = typeof just === 'string' ? Annotation.HorizontalJustifyString[just] : just;
    return this;
  }

  /** A phrase lane places this mark outside local tuplets. */
  phraseManaged = false;
  private layoutBaseline?: number;
  private connectorPadding = 0;

  /** Space reserved on both sides for a syllable connector during horizontal formatting. */
  setConnectorPadding(px: number): this {
    if (!Number.isFinite(px) || px < 0) throw new RangeError('Expected nonnegative connector padding.');
    this.connectorPadding = px;
    return this;
  }

  /** An authored baseline always takes precedence over automatic phrase placement. */
  getTextBaseline(): number | undefined {
    return this.textBaseline;
  }
  setLayoutBaseline(y?: number): void {
    this.layoutBaseline = y;
  }

  /** Use an absolute text baseline. Pass undefined to restore automatic placement. */
  setTextBaseline(y?: number): this {
    if (y !== undefined && !Number.isFinite(y)) {
      throw new RuntimeError('BadArgument', 'Text baseline must be finite.');
    }
    this.textBaseline = y;
    return this;
  }

  /** Compute horizontal placement after formatting, without drawing or changing position. */
  computeX(): { x: number; textWidth: number } {
    const note = this.checkAttachedNote();
    const start = note.getModifierStartXY(ModifierPosition.ABOVE, this.index);
    const textWidth = this.getWidth();
    let x;

    if (this.horizontalJustification === AnnotationHorizontalJustify.LEFT) {
      x = start.x;
    } else if (this.horizontalJustification === AnnotationHorizontalJustify.RIGHT) {
      x = start.x - textWidth;
    } else if (this.horizontalJustification === AnnotationHorizontalJustify.CENTER) {
      x = start.x - textWidth / 2;
    } /* CENTER_STEM */ else {
      x = (note as StemmableNote).getStemX() - textWidth / 2;
    }

    return { x, textWidth };
  }

  /** Vertical space reserved for this annotation, in renderer pixels. */
  protected getLayoutHeight(): number {
    return Font.convertSizeToPixelValue(this.fontInfo.size);
  }

  /** Compute the text baseline after formatting. Subclasses may override just this axis. */
  computeY(): { y: number; textHeight: number } {
    const textHeight = this.getLayoutHeight();
    const baseline = this.textBaseline ?? this.layoutBaseline;
    if (baseline !== undefined) return { y: baseline, textHeight };
    const note = this.checkAttachedNote();
    const stemDirection = note.hasStem() ? note.getStemDirection() : Stem.UP;
    let y;

    let stemExt: Record<string, number> = {};
    let spacing = 0;
    const hasStem = note.hasStem();
    const stave = note.checkStave();

    // The position of the text varies based on whether or not the note
    // has a stem.
    if (hasStem) {
      stemExt = (note as StemmableNote).checkStem().getExtents();
      spacing = stave.getSpacingBetweenLines();
    }

    if (this.verticalJustification === AnnotationVerticalJustify.BOTTOM) {
      // Use the largest (lowest) Y value
      const ys: number[] = note.getYs();
      y = ys.reduce((a, b) => (a > b ? a : b));
      y += (this.textLine + 1) * Tables.STAVE_LINE_DISTANCE + textHeight;
      if (isTabNote(note)) {
        // The unplayed strings below the chord use the actual TAB spacing. Extra text rows still use text spacing.
        const unplayed = stave.getNumLines() - note.greatestString();
        y += unplayed * (stave.getSpacingBetweenLines() - Tables.STAVE_LINE_DISTANCE);
      }
      if (hasStem && stemDirection === Stem.DOWN) {
        y = Math.max(y, stemExt.topY + textHeight + spacing * this.textLine);
      }
    } else if (this.verticalJustification === AnnotationVerticalJustify.CENTER) {
      const yt = note.getYForTopText(this.textLine) - 1;
      const yb = stave.getYForBottomText(this.textLine);
      y = yt + (yb - yt) / 2 + textHeight / 2;
    } else if (this.verticalJustification === AnnotationVerticalJustify.TOP) {
      const topY = Math.min(...note.getYs());
      y = topY - (this.textLine + 1) * Tables.STAVE_LINE_DISTANCE;
      if (hasStem && stemDirection === Stem.UP) {
        // If the stem is above the stave already, go with default line width vs. actual
        // since the lines between don't really matter.
        // Tab articulations stack in actual string spaces, including above an up-stem.
        if (!isTabNote(note) && stemExt.topY < stave.getTopLineTopY()) spacing = Tables.STAVE_LINE_DISTANCE;
        y = Math.min(y, stemExt.topY - spacing * (this.textLine + 1));
      }
    } /* CENTER_STEM */ else {
      const extents = note.getStemExtents();
      y = extents.topY + (extents.baseY - extents.topY) / 2 + textHeight / 2;
    }

    return { y, textHeight };
  }

  /** Draw using the same positioning methods available to callers before rendering. */
  override draw(): void {
    const ctx = this.checkContext();
    const { x } = this.computeX();
    const { y } = this.computeY();
    this.setRendered();
    const clsAttribute = this.getAttribute('class');
    ctx.openGroup('annotation' + (clsAttribute ? ' ' + clsAttribute : ''), this.getAttribute('id'));

    L('Rendering annotation: ', this.text, x, y);
    this.x = x;
    this.y = y;
    this.renderText(ctx, 0, 0);
    this.drawPointerRect();
    ctx.closeGroup();
  }
}
