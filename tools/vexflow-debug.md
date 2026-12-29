# vexflow-debug

Debug [VexFlow](https://vexflow.com/) VERSION in the original TypeScript. Each JavaScript file has an adjacent source map with the source text embedded.

Install the matching version under the usual package name in a development checkout to keep your imports unchanged.

```sh
npm install --no-save vexflow@npm:vexflow-debug@VERSION
```

Run Node with `node --enable-source-maps app.mjs`. If you bundle your application, configure the bundler to read dependency source maps. Run `npm ci` to restore the versions in your lockfile.

You can also install `vexflow-debug@VERSION` directly and import from `vexflow-debug`, `vexflow-debug/core`, or `vexflow-debug/bravura`. Use one copy of VexFlow throughout your application.

For a standalone browser example, load the script below and open `src/stavenote.ts` in your browser's debugger. If you serve the script yourself, keep the matching `.js.map` beside it.

```html
<script src="https://cdn.jsdelivr.net/npm/vexflow-debug@VERSION/build/cjs/vexflow.js"></script>
```

Use [vexflow](https://www.npmjs.com/package/vexflow) for production. See the [guide](https://vexflow.com/guide/) for notation examples.
