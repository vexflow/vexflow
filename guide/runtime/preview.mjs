// Parent-side preview lifecycle. Keep the isolated runtime warm across edits.
import { runPreview } from './runner.mjs';

const channel = 'vexflow-guide-preview';
// Scale the display only. Inspection coordinates and exported SVG retain score units.
const previewScale = 0.8;
const defaultHeight = 245;
// Inline our own runtime so delayed user errors are not masked as cross-origin script errors.
const runtime = `(${runPreview.toString()})();`.replace(/<\/script/gi, '<\\/script');
// Every sandbox gets its own JavaScript globals, while the page downloads the bundle once.
let library;
export function librarySource() {
  library ??= fetch(new URL('./vexflow.js', import.meta.url))
    .then((response) => {
      if (!response.ok) throw Error('Could not load the VexFlow library.');
      return response.text();
    })
    .catch((error) => {
      library = undefined;
      throw error;
    });
  return library;
}

export class Preview {
  constructor(host, onMessage) {
    this.host = host;
    this.onMessage = onMessage;
    this.host.style.height = `${defaultHeight * previewScale}px`;
    this.receive = (event) => {
      if (event.source !== this.frame?.contentWindow || event.data?.channel !== channel) return;
      if (event.data.type === 'ready') {
        clearTimeout(this.timer);
        this.ready = true;
        this.dispatch();
        return;
      }
      // Completion belongs to the active execution, even when a newer edit is queued.
      if (event.data.type === 'done' && event.data.token === this.activeToken) {
        clearTimeout(this.timer);
        this.activeToken = undefined;
        this.dispatch();
        return;
      }
      if (event.data.token !== this.token) return;
      if (event.data.type === 'rendered') {
        this.resize(event.data.height);
        event.data.totalDuration = Math.round((performance.now() - this.started) * 10) / 10;
      }
      this.onMessage(event.data);
    };
    window.addEventListener('message', this.receive);
  }
  /** Keep the accessible name with the score when a frame is reused or recreated. */
  setTitle(title) {
    this.title = title;
    if (this.frame) this.frame.title = title;
  }

  /** Lay out at full score resolution, then fit the scaled result to the preview column. */
  getWidth() {
    return Math.max(280, Math.round(this.host.clientWidth / previewScale));
  }

  /** Reserve the scaled height, including examples that resize their renderer. */
  resize(height = defaultHeight) {
    const scoreHeight = Math.max(defaultHeight, Math.min(4000, height || defaultHeight));
    this.frame.style.height = `${scoreHeight}px`;
    this.host.style.height = `${scoreHeight * previewScale}px`;
  }
  run(request) {
    this.token = crypto.randomUUID();
    this.request = request;
    this.started = performance.now();
    this.queued = true;
    if (!this.frame) this.createFrame();
    this.dispatch();
  }

  /** Only one async example executes at a time. Intermediate edits are discarded. */
  dispatch() {
    if (!this.ready || this.activeToken || !this.queued) return;
    this.queued = false;
    this.activeToken = this.token;
    this.watch();
    this.post({ type: 'run', ...this.request });
  }

  /** Explicit reset discards arbitrary global mutations without changing the editor. */
  reset() {
    clearTimeout(this.timer);
    this.frame?.remove();
    this.frame = undefined;
    this.ready = false;
    this.activeToken = undefined;
    this.queued = false;
  }

  /** A stalled async run must be discarded before any queued code can execute. */
  watch() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const retry = this.ready && this.queued;
      const request = this.request;
      const started = this.started;
      this.reset();
      if (retry) {
        this.run(request);
        this.started = started;
        return;
      }
      this.onMessage({
        type: 'error',
        name: 'Preview timeout',
        message: 'This example did not finish. Check awaited operations, then run it again.',
      });
    }, 10000);
  }

  /** Release the sandbox and its listener when a chapter leaves the page. */
  dispose() {
    this.reset();
    window.removeEventListener('message', this.receive);
  }

  createFrame() {
    const frame = document.createElement('iframe');
    frame.title = this.title;
    frame.setAttribute('sandbox', 'allow-scripts');
    this.frame = frame;
    frame.style.width = `${100 / previewScale}%`;
    frame.style.transform = `scale(${previewScale})`;
    this.resize();
    this.host.replaceChildren(frame);
    librarySource()
      .then((source) => {
        if (this.frame !== frame) return;
        // Escape closing script tags before embedding the trusted bundle in the opaque-origin document.
        const script = source.replace(/<\/script/gi, '<\\/script');
        frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none';"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}#score{max-width:100%}svg{display:block}svg *{cursor:crosshair}</style></head><body><div id="score"></div><script>${script}</script><script>${runtime}</script></body></html>`;
        this.watch();
      })
      .catch((error) => {
        if (this.frame !== frame) return;
        this.reset();
        this.onMessage({ type: 'error', name: 'Preview', message: error.message });
      });
  }
  post(message) {
    // Controls may change while the runtime is loading or another edit is queued.
    if (message.type === 'options' && this.request) {
      const { inspect, bounds, grid } = message;
      Object.assign(this.request, { inspect, bounds, grid });
    }
    this.frame?.contentWindow?.postMessage({ channel, token: this.token, ...message }, '*');
  }
}
