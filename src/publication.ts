// Print-ready SVG pages over independent EasyScore views. Public dimensions are millimeters.
import type { Bounds } from './boundingbox';
import type { ContinuousRow } from './continuouslayout';
import type { CommitHook, EasyScoreComposition, EasyScoreCompositionSpec } from './easyscore';
import { Factory } from './factory';
import { Fraction } from './fraction';
import { collectHeads, HeadOccurrence, HeadOccurrenceIndex, placedHead } from './headoccurrences';
import { InkProfile } from './inkprofile';
import { Metrics } from './metrics';
import { Note } from './note';
import { paginate } from './pagebreaks';
import { markCondensedPlayers, PublicationCondense } from './publicationcondense';
import { CueBuilder, CueTransposition, writtenCue } from './publicationcue';
import {
  checkView,
  insetStaff,
  invalidPage,
  LocateSource,
  projectScore,
  PublicationRegion,
  PublicationView,
  restingMeasure,
  sourceLocator,
} from './publicationview';
import { Registry } from './registry';
import { SVGContext } from './svgcontext';
import type { SVGFont } from './svgexport';
import { Tables } from './tables';
import { TextNote } from './textnote';

export type { PublicationCondense } from './publicationcondense';
export type { CueTransposition } from './publicationcue';
export type { PublicationRegion, PublicationView } from './publicationview';

/** Paper, staff height (four spaces), margins, and inter-system gaps are measured in millimeters. */
export interface PublicationOptions extends PublicationView {
  /** Apply the source's EasyScore note decorations to every independently built part and cue. */
  noteHooks?: readonly CommitHook[];
  paper?: 'A4' | 'Letter' | { width: number; height: number };
  staffSize?: number;
  margins?: Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;
  title?: string;
  subtitle?: string;
  header?: string;
  footer?: string;
  pageNumbers?: boolean;
  systemGap?: number;
  maxExtraGap?: number;
  justifyLast?: boolean;
}

export interface PublicationDiagnostic {
  code: 'PageOverflow' | 'SystemOverflow' | 'TextOverflow' | 'ForbiddenTurn' | 'ExcludedAnchor' | 'Engraving';
  measures: number[];
  detail: string;
  page?: number;
}

export interface PublicationPage {
  svg: SVGSVGElement;
  number: number;
  /** Ink on this page, in physical millimeters from the top-left corner of its viewBox. */
  heads: HeadOccurrenceIndex;
  systems: { measures: number[]; x: number; y: number; width: number; height: number }[];
}

const NS = 'http://www.w3.org/2000/svg';
function node<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** Page area is physical. Scale only the score, so titles and margins retain their print size. */
function dimensions(o: PublicationOptions) {
  const paper = o.paper ?? 'A4';
  const size =
    typeof paper === 'object'
      ? paper
      : paper === 'A4'
        ? { width: 210, height: 297 }
        : paper === 'Letter'
          ? { width: 215.9, height: 279.4 }
          : invalidPage('Unknown paper size.');
  const margin = { top: 15, bottom: 15, left: 16, right: 16, ...o.margins };
  const staff = o.staffSize ?? 7,
    gap = o.systemGap ?? 6,
    extra = o.maxExtraGap ?? 12;
  if (
    [...Object.values(margin), gap, extra].some((n) => !Number.isFinite(n) || n < 0) ||
    [staff, size.width, size.height].some((n) => !Number.isFinite(n) || n <= 0)
  )
    invalidPage('Invalid print dimensions.');
  const width = size.width - margin.left - margin.right;
  if (width <= 0 || size.height <= margin.top + margin.bottom) invalidPage('Margins consume the paper.');
  return { ...size, margin, musicWidth: width, scale: staff / (4 * Tables.STAVE_LINE_DISTANCE), gap, extra };
}
type Size = ReturnType<typeof dimensions>;

/** The staging SVG must participate in browser font measurement, including for detached destinations. */
function compose(
  host: HTMLElement,
  spec: EasyScoreCompositionSpec,
  hooks: readonly CommitHook[] = [],
  transpose?: CueTransposition
) {
  const ctx = new SVGContext(host);
  const factory = new Factory({ renderer: { elementId: null, width: 1, height: 1 } }).setContext(ctx);
  const easyScore = factory.EasyScore(transpose ? { builder: new CueBuilder(factory, transpose) } : {});
  for (const hook of hooks) easyScore.addCommitHook(hook);
  const score = easyScore.compose(spec);
  return { ctx, factory, score };
}

interface RowDrawing {
  insetHeads: HeadOccurrence[];
  heads: HeadOccurrence[];
  profile?: InkProfile;
  insetProfile?: InkProfile;
  measures: number[];
  music: SVGGElement;
  top: number;
  bottom: number;
  left: number;
  right: number;
  restAtEnd: boolean;
  openingHeight: number;
  insetHeight: number;
  insets: SVGGElement;
  references: {
    kind: 'cue' | 'ossia';
    staff: string;
    measure: number;
    endMeasure?: number;
    label: string;
    events: ReturnType<typeof semanticEvents>;
  }[];
}

/** Preserve inherited renderer styles while moving actual graphics to their owning system. */
function musicGroup(svg: SVGSVGElement) {
  const g = node('g');
  for (const attr of Array.from(svg.attributes))
    if (!['width', 'height', 'style', 'viewBox', 'xmlns', 'id', 'pointer-events'].includes(attr.name))
      g.setAttribute(attr.name, attr.value);
  return g;
}

/** SVG text boxes include an entire music font's ascent. Use glyph ink to keep cues close to their notes. */
function inkBox(
  el: SVGGraphicsElement,
  context: CanvasRenderingContext2D,
  parts?: DOMRect[],
  ancestors?: DOMMatrix
): DOMRect | undefined {
  // Invisible pointer targets can extend well beyond a modifier's ink. They must not move notes to another system.
  if (el.getAttribute('opacity') === '0') return;
  const matrix = el.transform.baseVal.consolidate()?.matrix;
  const local = parts && matrix ? DOMMatrix.fromMatrix(matrix) : undefined;
  const transform = parts && local ? (ancestors?.multiply(local) ?? local) : ancestors;
  let box: DOMRect;
  if (el.tagName === 'g') {
    const children = Array.from(el.children).flatMap(
      (c) => inkBox(c as SVGGraphicsElement, context, parts, transform) ?? []
    );
    if (!children.length) return;
    const x = Math.min(...children.map((c) => c.x)),
      y = Math.min(...children.map((c) => c.y));
    box = new DOMRect(
      x,
      y,
      Math.max(...children.map((c) => c.right)) - x,
      Math.max(...children.map((c) => c.bottom)) - y
    );
  } else if (el.tagName === 'text') {
    const style = getComputedStyle(el);
    context.font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const m = context.measureText(el.textContent ?? '');
    box = new DOMRect(
      Number(el.getAttribute('x')) - m.actualBoundingBoxLeft,
      Number(el.getAttribute('y')) - m.actualBoundingBoxAscent,
      m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
      m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    );
  } else {
    // Some browser DOMs return an SVGRect with only x, y, width and height.
    const native = el.getBBox();
    box = new DOMRect(native.x, native.y, native.width, native.height);
  }
  if (![box.x, box.y, box.width, box.height].every(Number.isFinite)) invalidPage('Nonfinite SVG ink bounds.');
  if (parts && el.tagName !== 'g') parts.push(transform ? transformBox(box, transform) : box);
  return matrix ? transformBox(box, matrix) : box;
}

/** Transform all four corners, including rotated/scaled score glyphs. */
function transformBox(box: DOMRect, matrix: DOMMatrixReadOnly | SVGMatrix) {
  const corners = [
    [box.x, box.y],
    [box.right, box.y],
    [box.x, box.bottom],
    [box.right, box.bottom],
  ].map(([x, y]) => new DOMPoint(x, y).matrixTransform(matrix));
  const x = Math.min(...corners.map((p) => p.x)),
    y = Math.min(...corners.map((p) => p.y));
  return new DOMRect(x, y, Math.max(...corners.map((p) => p.x)) - x, Math.max(...corners.map((p) => p.y)) - y);
}

// Reported custom ink uses the source note's system even when it lies closer to a neighboring row.
function customInk(el: SVGGraphicsElement, score: EasyScoreComposition) {
  const index = el.getAttribute('data-engraving-mark');
  return index === null ? undefined : score.sheet.getEngravingMarks()[Number(index)];
}

/** Union painted and explicitly reported ink, allowing custom elements to reserve an invisible margin. */
function includeInk(box: DOMRect | undefined, bounds: Bounds): DOMRect {
  if (!box) return new DOMRect(bounds.x, bounds.y, bounds.w, bounds.h);
  const x = Math.min(bounds.x, box.x);
  const y = Math.min(bounds.y, box.y);
  return new DOMRect(x, y, Math.max(box.right, bounds.x + bounds.w) - x, Math.max(box.bottom, bounds.y + bounds.h) - y);
}

/** SVG glyphs can extend beyond a formatter envelope. Include both before breaking pages. */
function splitRows(
  svg: SVGSVGElement,
  rows: ContinuousRow[],
  score: EasyScoreComposition,
  profileWidth?: number
): RowDrawing[] {
  const result = rows.map((row) => ({
    profile: profileWidth ? new InkProfile(0, profileWidth) : undefined,
    insetProfile: profileWidth ? new InkProfile(0, profileWidth) : undefined,
    measures: row.measures,
    music: musicGroup(svg),
    top: row.y,
    bottom: row.y + row.height,
    left: row.x,
    right: row.x + row.width,
    heads: [] as HeadOccurrence[],
    insetHeads: [] as HeadOccurrence[],
    restAtEnd: restingMeasure(score, row.measures[row.measures.length - 1]),
    openingHeight: row.openingHeight ?? 0,
    insetHeight: 0,
    insets: node('g'),
    references: [],
  }));
  const edges = rows.slice(1).map((r, i) => (r.y + rows[i].y + rows[i].height) / 2);
  const directionRows = new Map<string, number>();
  rows.forEach((row, index) => {
    for (const m of row.measures)
      for (const note of score.notes[m - 1].flat(2))
        if (note instanceof TextNote && note.getDirectionAnchor()) directionRows.set(note.getAttribute('id'), index);
  });
  const context = document.createElement('canvas').getContext('2d')!;
  // Read ink while the whole drawing is mounted. Moving one node at a time during measurement forces browser reflow.
  const elements = Array.from(svg.children, (child) => {
    const el = child as SVGGraphicsElement;
    const parts = profileWidth ? ([] as DOMRect[]) : undefined;
    const mark = customInk(el, score);
    const ink = inkBox(el, context, parts);
    return { el, parts, mark, box: mark ? includeInk(ink, mark.bounds) : ink };
  });
  for (const { el, parts, mark, box } of elements) {
    if (!box) continue;
    const { top, bottom } = box;
    // Binary search matters on orchestral scores with thousands of glyph groups.
    let low = 0,
      high = edges.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if ((top + bottom) / 2 < edges[mid]) high = mid;
      else low = mid + 1;
    }
    const direction = el.getAttribute('data-direction-id');
    const row = result[mark?.row ?? (direction === null ? undefined : directionRows.get(direction)) ?? low];
    // A custom mark can reserve more clearance than its visible drawing occupies.
    if (mark) row.profile?.add(mark.bounds);
    row.top = Math.min(row.top, top);
    row.bottom = Math.max(row.bottom, bottom);
    row.left = Math.min(row.left, box.left);
    row.right = Math.max(row.right, box.right);
    // Headings stay above the first inset. Keep their profile separate from the translated notes.
    const profile = el.classList.contains('vf-score-opening') ? row.insetProfile : row.profile;
    parts?.forEach((b) => profile!.add({ x: b.x, y: b.y - 0.5, w: b.width, h: b.height + 1 }));
    row.music.append(el);
  }
  return result;
}

/** Page text is positioned from its actual font box, also when exported as outlines. */
function label(host: SVGElement, text: string, size: number) {
  const el = node('text', {
    'font-family': Metrics.getFontInfo('Annotation').family ?? 'Academico',
    'font-size': size + 'px',
    fill: 'black',
    stroke: 'none',
    x: 0,
    y: 0,
  });
  el.textContent = text;
  host.append(el);
  return { el, box: el.getBBox() };
}

/** Measure and place title, running furniture and page numbers before allocating music space. */
function furniture(host: SVGElement, size: Size, o: PublicationOptions, number: number) {
  const group = node('g', { 'data-page-furniture': '' });
  host.append(group);
  const { margin, musicWidth } = size;
  let y = margin.top;
  let overflow = false;
  function place(text: string, font: number, top: number, align: 'left' | 'center' | 'right') {
    const { el, box } = label(group, text, font);
    const x =
      margin.left +
      (align === 'center' ? (musicWidth - box.width) / 2 : align === 'right' ? musicWidth - box.width : 0);
    el.setAttribute('x', String(x - box.x));
    el.setAttribute('y', String(top - box.y));
    overflow ||= box.width > musicWidth;
    return box;
  }
  if (number === 1 && o.title) y += place(o.title, 7, y, 'center').height + 2;
  if (number === 1 && o.subtitle) y += place(o.subtitle, 4, y, 'center').height + 2;
  if (number > 1 && o.header) y += place(o.header, 3.5, y, 'left').height + 2;
  if (y !== margin.top) y += 3;
  let end = size.height - margin.bottom;
  if (o.footer || o.pageNumbers !== false) {
    const items = [];
    if (o.footer) items.push(place(o.footer, 3.3, 0, 'left'));
    if (o.pageNumbers !== false) items.push(place(String(number), 3.3, 0, 'right'));
    const h = Math.max(...items.map((b) => b.height));
    if (items.length > 1 && items[0].width + items[1].width + 2 > musicWidth) overflow = true;
    for (const el of Array.from(group.children).slice(-items.length)) {
      el.setAttribute('y', String(Number(el.getAttribute('y')) + end - h));
    }
    end -= h + 4;
  }
  if (end <= y) invalidPage('Title, margins and running furniture leave no music area.');
  return { group, top: y, height: end - y, overflow };
}

/** Engrave the portion of a reference staff that fits above one performing system. */
function addInsetFragment(
  host: HTMLElement,
  spec: EasyScoreCompositionSpec,
  hooks: readonly CommitHook[] | undefined,
  score: EasyScoreComposition,
  row: RowDrawing,
  region: PublicationRegion,
  measures: number[],
  diagnostics: PublicationDiagnostic[],
  locate?: LocateSource
) {
  const first = measures[0];
  const last = measures[measures.length - 1];
  const scale = region.scale ?? 0.7;
  const hosts = measures.map((m) => score.staves[m - 1][0]);
  const lastHost = hosts[hosts.length - 1];
  const width = lastHost.getX() + lastHost.getWidth() - hosts[0].getX();
  const gap = hosts.length > 1 ? hosts[1].getX() - hosts[0].getX() - hosts[0].getWidth() : 0;
  const quoted = insetStaff(
    spec.staves.find((s) => s.id === region.staff)!,
    first,
    last
  );
  // A quoted span survives only when its complete endpoints belong to this reference fragment.
  const within = (id?: string) => {
    if (!id || !locate) return false;
    const source = locate(id);
    return source.staff === region.staff && source.measure >= first && source.measure <= last;
  };
  if (spec.continuous?.textLanes === 'system') {
    // Rebuild only connectors whose destination survives this cue or ossia fragment.
    quoted.measures = quoted.measures.map((m) => ({
      ...m,
      verses: m.verses?.map((verse) => {
        const words = 'syllables' in verse ? verse.syllables : verse;
        const syllables = words.map((w) => (w.extendTo && !within(w.extendTo) ? { ...w, extendTo: undefined } : w));
        return 'syllables' in verse ? { ...verse, syllables } : syllables;
      }),
    }));
  }
  const insetSpec: EasyScoreCompositionSpec = {
    engraving: spec.engraving,
    spans: spec.spans?.filter((span) => within(span.from) && within(span.to)),
    crossMeasureSpans: spec.crossMeasureSpans,
    staves: [region.transpose ? writtenCue(quoted, region.transpose) : quoted],
    accidentals: region.transpose ? 'key-aware' : spec.accidentals,
    graceAccidentals: region.transpose ? 'ordered' : spec.graceAccidentals,
    sheet: { x: 0, y: 0, width: width / scale, measurePadding: 4, measureGap: Math.max(0, gap) / scale },
    // Keep the existing single-bar signature and spacing policy. A longer fragment shares one signature prefix.
    ...(hosts.length === 1 || spec.continuous?.textLanes === 'system'
      ? {
          continuous: {
            textLanes: spec.continuous?.textLanes,
            spans: spec.continuous?.spans?.filter((span) => within(span.from) && within(span.to)),
          },
        }
      : {}),
  };
  const inset = compose(host, insetSpec, hooks, region.transpose);
  if (hosts.length > 1) inset.score.sheet.alignToMeasures(hosts.map((s) => s.getWidth() / scale));
  inset.factory.draw();
  row.references.push({
    ...region,
    measure: first,
    ...(region.endMeasure !== undefined && { endMeasure: last }),
    events: measures.flatMap((measure, i) =>
      semanticEvents(inset.score, insetSpec, i + 1).map((event) => ({ ...event, measure }))
    ),
  });

  const music = musicGroup(inset.ctx.svg);
  while (inset.ctx.svg.firstChild) music.append(inset.ctx.svg.firstChild);
  inset.ctx.svg.append(music);
  let ink = inkBox(music, document.createElement('canvas').getContext('2d')!)!;
  for (const mark of inset.score.sheet.getEngravingMarks()) ink = includeInk(ink, mark.bounds);
  const wrap = node('g', { 'data-region': region.kind, 'data-source-staff': region.staff, 'data-measure': first });
  if (region.endMeasure !== undefined) wrap.setAttribute('data-end-measure', String(last));
  const insetY = row.openingHeight + row.insetHeight;
  wrap.setAttribute('transform', `translate(${hosts[0].getX()},${insetY})`);
  let captionHeight = 0;
  let right = ink.right * scale;
  if (first === region.measure) {
    const caption = label(inset.ctx.svg, region.label, 12);
    caption.el.setAttribute('y', String(-caption.box.y));
    wrap.append(caption.el);
    captionHeight = caption.box.height + 2;
    right = Math.max(right, caption.box.width);
  }
  music.setAttribute('transform', `translate(0,${captionHeight - ink.y * scale}) scale(${scale})`);
  if (right > width + 1 || inset.score.sheet.getRows().some((r) => r.overflow * scale > 1))
    diagnostics.push({ code: 'SystemOverflow', measures, detail: region.kind + ' exceeds its measure width.' });
  // Inset geometry uses the same translated and scaled origin as its parent SVG group.
  for (const head of collectHeads(inset.score, insetSpec.staves, { measureOffset: first - 1 })) {
    const placed = placedHead(head, hosts[0].getX(), insetY + captionHeight - ink.y * scale, scale);
    row.insetHeads.push({ ...placed, reference: region.kind, projection: true });
  }
  wrap.append(music);
  row.insets.append(wrap);
  row.insetProfile?.add({
    x: hosts[0].getX() + Math.min(0, ink.x * scale),
    y: insetY,
    w: right - Math.min(0, ink.x * scale),
    h: captionHeight + ink.height * scale,
  });
  row.insetHeight += captionHeight + ink.height * scale + 6;
  inset.ctx.svg.remove();
}

/** Split each region at the host system boundaries before measuring the page's vertical space. */
function addInsets(
  host: HTMLElement,
  spec: EasyScoreCompositionSpec,
  o: PublicationOptions,
  score: EasyScoreComposition,
  rows: RowDrawing[],
  diagnostics: PublicationDiagnostic[],
  locate?: LocateSource
) {
  for (const region of o.regions ?? []) {
    const end = region.endMeasure ?? region.measure;
    for (const row of rows) {
      const measures = row.measures.filter((m) => m >= region.measure && m <= end);
      if (measures.length) addInsetFragment(host, spec, o.noteHooks, score, row, region, measures, diagnostics, locate);
    }
  }
}

/** Keep page markup unique when a full score and a part containing the same notes share a DOM. */
let nextView = 0;
function scopeIds(root: SVGElement, prefix: string) {
  for (const [index, e] of Array.from(root.querySelectorAll('[id]')).entries()) {
    const id = e.id;
    e.setAttribute('data-vf-id', id);
    e.id = prefix + '-' + index;
  }
}

/** Public result uses the same SVGs for display, serialization and browser print/PDF. */
export class PublicationResult {
  constructor(
    readonly pages: PublicationPage[],
    readonly diagnostics: PublicationDiagnostic[],
    readonly paper: { width: number; height: number }
  ) {}

  /** Supply outline fonts for a portable standalone SVG, with per-page semantic metadata retained. */
  toSVG(pageNumber: number, fonts?: SVGFont[]): string {
    const page = this.pages[pageNumber - 1];
    if (!Number.isInteger(pageNumber) || !page) invalidPage('Unknown publication page.');
    return SVGContext.toSVG(page.svg, fonts);
  }

  /** A separate print document avoids inheriting the application's styles and external font dependencies. */
  toPrintHTML(fonts: SVGFont[]): string {
    if (!fonts?.length) invalidPage('Supply outline fonts for portable print.');
    if (this.diagnostics.some((d) => ['PageOverflow', 'TextOverflow', 'SystemOverflow'].includes(d.code)))
      invalidPage('Resolve publication overflow before printing.');
    const css = `@page{size:${this.paper.width}mm ${this.paper.height}mm;margin:0}html,body{margin:0}svg{display:block;break-after:page}svg:last-child{break-after:auto}`;
    return (
      '<!doctype html><html><head><meta charset="utf-8"><title>Score</title><style>' +
      css +
      '</style></head><body>' +
      this.pages.map((p) => this.toSVG(p.number, fonts)).join('') +
      '</body></html>'
    );
  }
}

/** Staff, source measure, voice and timed event position survive independent part projection. */
function semanticEvents(
  score: EasyScoreComposition,
  spec: EasyScoreCompositionSpec,
  measure: number,
  condense?: PublicationCondense
) {
  return score.notes[measure - 1].flatMap((voices, j) =>
    voices.flatMap((ticks, voice) => {
      const clock = new Fraction(0, 1);
      return ticks
        .filter((t) => !t.shouldIgnoreTicks())
        .flatMap((n, event) => {
          const direction = n instanceof TextNote && n.getDirectionAnchor();
          const onset = score.meterPositions?.get(n)?.onset.toString() ?? (direction ? clock.toString() : undefined);
          clock.add(n.getTicks());
          if (!(n instanceof Note) || n.headSource?.projection) return [];
          return [
            {
              id: n.getAttribute('id'),
              ...(n.headSource && { sourceEvent: n.headSource.event }),
              measure: score.meterPositions?.get(n)?.measure ?? measure,
              staff: condense?.players[0] === spec.staves[j].id ? condense.players[voice] : spec.staves[j].id,
              voice: condense?.players[0] === spec.staves[j].id ? 0 : voice,
              event: score.meterPositions?.get(n)?.event ?? event,
              ...(onset && { onset }),
              ...(direction && { text: n.getText(), anchor: direction }),
              keys: n.getKeys(),
              ...(n.notation.length && { notation: n.notation }),
              ticks: n.getTicks().toString(),
              rest: n.isRest(),
            },
          ];
        });
    })
  );
}

/** Measure running text at the same physical scale and with the same SVG styles used for the printed page. */
function pageSurface(host: HTMLElement, size: Size): SVGSVGElement {
  const svg = node('svg', {
    width: size.width + 'mm',
    height: size.height + 'mm',
    viewBox: `0 0 ${size.width} ${size.height}`,
    role: 'img',
  });
  host.append(svg);
  return svg;
}

/** Mount measured systems at the page planner's offsets and preserve their text and source identity. */
function buildPages(
  host: HTMLElement,
  size: Size,
  options: PublicationOptions,
  spec: EasyScoreCompositionSpec,
  score: EasyScoreComposition,
  measured: (RowDrawing & { height: number })[],
  breaks: ReturnType<typeof paginate>,
  diagnostics: PublicationDiagnostic[]
): PublicationPage[] {
  const uid = ++nextView;
  return breaks.map((b, index) => {
    const number = index + 1;
    const svg = pageSurface(host, size);
    svg.append(node('rect', { width: size.width, height: size.height, fill: 'white' }));
    const title = node('title');
    title.textContent = (options.title ?? 'Score') + ' · ' + number;
    svg.append(title);
    const f = furniture(svg, size, options, number);
    const heads: HeadOccurrence[] = [];
    const systems = b.offsets.map((offset, i) => {
      const r = measured[b.first + i];
      const x = size.margin.left + size.scale,
        y = f.top + offset;
      const group = node('g', {
        transform: `translate(${x},${y}) scale(${size.scale})`,
        'data-system': r.measures[0],
      });
      r.music.setAttribute('transform', `translate(0,${r.insetHeight - r.top})`);
      // Page coordinates include the actual page break, staff size, furniture and space reserved for insets.
      for (const head of [...r.heads, ...r.insetHeads]) {
        const inset = head.reference !== undefined;
        const originY = inset ? y : y + size.scale * (r.insetHeight - r.top);
        heads.push({
          ...placedHead(head, x, originY, size.scale),
          ...(inset && { staff: spec.staves[0].id }),
          system: b.first + i + 1,
          page: number,
          space: 'page-mm',
        });
      }
      if (r.openingHeight && r.insetHeight)
        r.music.querySelector('.vf-score-opening')?.setAttribute('transform', `translate(0,${-r.insetHeight})`);
      group.append(r.insets, r.music);
      svg.append(group);
      if (r.left < -1.001 || x + r.right * size.scale > size.width - size.margin.right + 0.001)
        diagnostics.push({
          code: 'SystemOverflow',
          page: number,
          measures: r.measures,
          detail: 'Ink outside the music width.',
        });
      return { measures: r.measures, x, y, width: (r.right - r.left) * size.scale, height: r.height };
    });
    const measures = systems.flatMap((s) => s.measures);
    const systemStarts = new Set(systems.map((s) => s.measures[0]));
    if (f.overflow)
      diagnostics.push({
        code: 'TextOverflow',
        page: number,
        measures,
        detail: 'Page furniture exceeds the margin.',
      });
    if (b.overflow > 0.00001)
      diagnostics.push({
        code: 'PageOverflow',
        page: number,
        measures,
        detail: `System exceeds music area by ${b.overflow.toFixed(2)} mm.`,
      });
    if (b.forbiddenTurn)
      diagnostics.push({
        code: 'ForbiddenTurn',
        page: number,
        measures: [measures[measures.length - 1]],
        detail: 'No feasible pagination avoids this turn.',
      });
    const metadata = node('metadata');
    metadata.textContent = JSON.stringify({
      page: number,
      measures,
      staves: spec.staves.map((s) => s.id),
      events: measures.flatMap((m) => semanticEvents(score, spec, m, options.condense)),
      regions: measured.slice(b.first, b.end).flatMap((row) => row.references),
      spans: score.sheet
        .getContinuousLayout()!
        .fragments.filter((f) => systemStarts.has(score.sheet.getContinuousLayout()!.rows[f.row].measures[0]))
        .map((f) => ({
          id: f.id,
          kind: f.kind,
          part: f.part,
          ...(f.strings && { strings: f.strings }),
          ...(f.from && { from: f.from, fromHead: f.fromHead }),
          ...(f.to && { to: f.to, toHead: f.toHead }),
          ...(f.slurLabel && { text: f.slurLabel.text }),
          ...(f.bend && { bend: f.bend.envelope }),
        })),
      text: Array.from(svg.querySelectorAll('text')).map((e) => e.textContent),
    });
    svg.append(metadata);
    scopeIds(svg, 'vf-pub-' + uid + '-' + number);
    return { number, svg, systems, heads: new HeadOccurrenceIndex(heads) };
  });
}

/** Attach one physical SVG per page. Render again with different options to build an independent part. */
export class Publication {
  constructor(private readonly source: EasyScoreCompositionSpec) {}

  render(target: HTMLElement, options: PublicationOptions = {}): PublicationResult {
    checkView(this.source, options);
    const size = dimensions(options);
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none';
    document.body.append(host);
    // Temporary native objects have source IDs that may already exist in the application's registry.
    const registry = Registry.getDefaultRegistry();
    Registry.disableDefaultRegistry();
    try {
      const diagnostics: PublicationDiagnostic[] = [];
      const locate =
        (options.staves || options.condense || options.regions?.length) &&
        (this.source.spans?.length ||
          this.source.continuous?.spans?.length ||
          this.source.continuous?.ossias?.length ||
          this.source.continuous?.tuplets?.length ||
          this.source.continuous?.splitChords?.length)
          ? sourceLocator(this.source, () => compose(host, this.source, options.noteHooks).score)
          : undefined;
      // A one-unit inset keeps edge strokes inside the requested margin.
      const width = size.musicWidth / size.scale - 2;
      const spec = projectScore(this.source, options, width, locate, (id, measures) =>
        diagnostics.push({ code: 'ExcludedAnchor', measures, detail: id })
      );
      const { ctx, factory, score } = compose(host, spec, options.noteHooks);
      if (options.condense)
        markCondensedPlayers(
          score,
          spec.staves.findIndex((s) => s.id === options.condense!.players[0]),
          options.condense
        );
      factory.draw();
      const layout = score.sheet.getContinuousLayout()!;
      for (const d of layout.diagnostics)
        diagnostics.push({
          code: d.code === 'RowOverflow' ? 'SystemOverflow' : 'Engraving',
          measures: d.measures,
          detail: d.source ? d.code + ' ' + d.source : d.code,
        });
      const passage = options.condense?.measures;
      const allRows = splitRows(
        ctx.svg,
        layout.rows,
        score,
        spec.continuous?.verticalSpacing === 'profile' ? spec.sheet?.width : undefined
      );
      for (const head of collectHeads(score, spec.staves, { players: options.condense?.players }))
        allRows[head.system - 1].heads.push(head);
      const rows = allRows.filter(
        (row) => !passage || (row.measures[0] >= passage[0] && row.measures[0] <= passage[1])
      );
      addInsets(host, this.source, options, score, rows, diagnostics, locate);
      const measured = rows.map((r) => {
        // Each system retains its full envelope at a page edge. Only neighbours on the same page share space.
        r.insetProfile?.include(r.profile!, r.insetHeight - r.top);
        return { ...r, height: (r.bottom - r.top + r.insetHeight) * size.scale, overlapBefore: 0 };
      });
      for (let i = 1; i < measured.length; i++) {
        const upper = measured[i - 1],
          lower = measured[i];
        if (upper.insetProfile && lower.insetProfile) {
          lower.overlapBefore =
            size.scale *
            upper.insetProfile.sharedHeight(lower.insetProfile, upper.height / size.scale, lower.height / size.scale);
        }
      }
      const surface = pageSurface(host, size);
      const first = furniture(surface, size, options, 1);
      first.group.remove();
      const later = furniture(surface, size, options, 2);
      surface.remove();
      const breaks = paginate(measured, {
        firstHeight: first.height,
        laterHeight: later.height,
        gap: size.gap,
        maxExtraGap: size.extra,
        justifyLast: options.justifyLast ?? false,
        part: !!options.staves,
        forceBefore: new Set(options.pageBreaks),
        preferAfter: new Set(options.preferredTurns),
        forbidAfter: new Set(options.forbiddenTurns),
      });
      const pages = buildPages(host, size, options, spec, score, measured, breaks, diagnostics);
      target.replaceChildren(...pages.map((p) => p.svg));
      return new PublicationResult(pages, diagnostics, { width: size.width, height: size.height });
    } finally {
      if (registry) Registry.enableDefaultRegistry(registry);
      host.remove();
    }
  }
}
