// Instrument-wide tremolo arm movement, measured as one below-staff annotation.
import { Annotation } from './annotation';
import { BoundingBox } from './boundingbox';
import { copyTremoloArm, TremoloArmGesture } from './guitargesture';

/** Center the signed amount over a contour that starts at the host attack. */
export class TremoloArm extends Annotation {
  private readonly gesture: TremoloArmGesture;
  /** Leave room for a ten-pixel dip, its arrowhead and a clear gap under the text. */
  private static readonly contourHeight = 20;

  constructor(gesture: TremoloArmGesture) {
    const arm = copyTremoloArm(gesture);
    super('T.B. ' + (arm.semitones > 0 ? '+' : '−') + Math.abs(arm.semitones) + ' st');
    this.gesture = arm;
    this.setVerticalJustification('bottom').setJustification('left');
  }

  /** Reserve a readable contour even with a short label or a small face. */
  override getWidth(): number {
    return Math.max(64, super.getWidth() + 6);
  }

  protected override getLayoutHeight(): number {
    return super.getLayoutHeight() + TremoloArm.contourHeight;
  }

  /** Stretch to the next attack in this voice or the barline, keeping the following note's left margin free. */
  private contourWidth(): number {
    const width = this.getWidth();
    if (!this.note?.preFormatted || !this.note.getStave()) return width;
    const tick = this.note.getTickContext();
    const voice = Object.entries(tick.getTickablesByVoice()).find(([, note]) => note === this.note)?.[0];
    if (voice === undefined) return width;
    let available = this.note.checkStave().getNoteEndX() - this.computeX().x;
    for (const later of tick.tContexts) {
      if (later.getTickID() <= tick.getTickID()) continue;
      const next = later.getTickablesByVoice()[voice];
      if (!next || next.shouldIgnoreTicks()) continue;
      available = Math.min(available, later.getX() - tick.getX() - later.getMetrics().totalLeftPx);
    }
    return Math.max(width, available - 8);
  }

  /** The annotation baseline is the bottom of the contour, including its arrow. */
  override getTextInk(x: number, y: number): BoundingBox {
    const height = this.getLayoutHeight();
    return new BoundingBox(x + this.xShift, y + this.yShift - height, this.contourWidth(), height);
  }

  override getBoundingBox(): BoundingBox {
    return this.getTextInk(this.computeX().x, this.computeY().y);
  }

  /** The horizontal coordinates use one clock for the dip, hold and optional return. */
  override draw(): void {
    const ctx = this.checkContext();
    const { x, y, w, h } = this.getBoundingBox();
    const { semitones, dip, hold, release } = this.gesture;
    const labelY = y + h - TremoloArm.contourHeight;
    const upper = labelY + 6,
      lower = labelY + 16;
    const startY = semitones < 0 ? upper : lower;
    const targetY = semitones < 0 ? lower : upper;
    const phaseX = ([n, d]: readonly [number, number]) => x + (w * n) / d;
    const targetX = phaseX(dip);
    const heldX = hold ? phaseX(hold) : targetX;
    const endX = release ? phaseX(release) : heldX;
    const endY = release ? startY : targetY;

    this.setRendered();
    ctx.openGroup('tremolo-arm', this.getAttribute('id'));
    ctx.save();
    ctx.setFont(this.fontInfo);
    ctx.fillText(this.text, x + (w - super.getWidth()) / 2, labelY);
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(x, startY);
    const middle = (x + targetX) / 2;
    ctx.bezierCurveTo(middle, startY, middle, targetY, targetX, targetY);
    if (hold) ctx.lineTo(heldX, targetY);
    if (release) {
      const returnMiddle = (heldX + endX) / 2;
      ctx.bezierCurveTo(returnMiddle, targetY, returnMiddle, startY, endX, startY);
    }
    ctx.moveTo(endX - 5, endY - 3);
    ctx.lineTo(endX, endY);
    ctx.lineTo(endX - 5, endY + 3);
    ctx.stroke();
    ctx.restore();
    this.drawPointerRect();
    ctx.closeGroup();
  }
}
