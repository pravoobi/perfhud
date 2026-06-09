import type { Plugin } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HUD_ROUTE = '/__perfhud';
const VIRTUAL_HUD_ID = 'virtual:perfhud-hud';
const RESOLVED_VIRTUAL_HUD_ID = '\0' + VIRTUAL_HUD_ID;
const VIRTUAL_INIT_ID = 'virtual:perfhud-init';
const RESOLVED_VIRTUAL_INIT_ID = '\0' + VIRTUAL_INIT_ID;

const pluginDir = dirname(fileURLToPath(import.meta.url));

const hudMain = resolve(pluginDir, '../../hud/src/main.tsx').replace(/\\/g, '/');
const instrumentIndex = resolve(pluginDir, '../../instrument/src/index.ts').replace(/\\/g, '/');
const transportIndex = resolve(pluginDir, '../../transport/src/index.ts').replace(/\\/g, '/');
const hudSrcDir = resolve(pluginDir, '../../hud/src').replace(/\\/g, '/');

// Runs synchronously before ANY module script so React sees our hook on first load.
// Creates __REACT_DEVTOOLS_GLOBAL_HOOK__ if absent, or patches onCommitFiberRoot if present.
// Commits are buffered into __PERFHUD_COMMITS__ until initReact() drains them.
const EARLY_HOOK_SCRIPT = `<script>
(function () {
  var q = [];
  window.__PERFHUD_COMMITS__ = q;
  function record(id, root) { q.push([root]); }
  var H = window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (!H) {
    var rid = 0;
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      renderers: new Map(),
      supportsFiber: true,
      isDisabled: false,
      inject: function (r) { rid++; this.renderers.set(rid, r); return rid; },
      onScheduleFiberRoot: function () {},
      onCommitFiberRoot: record,
      onPostCommitFiberRoot: function () {},
      onCommitFiberUnmount: function () {},
      checkDCE: function () {},
    };
  } else {
    var orig = H.onCommitFiberRoot;
    H.onCommitFiberRoot = function (id, root) {
      record(id, root);
      if (orig) return orig.apply(this, arguments);
    };
  }
})();
</script>`;

// @vitejs/plugin-react injects a guard into every JSX/TSX file:
//   if (!window.__vite_plugin_react_preamble_installed__) throw ...
// The iframe never gets the real preamble script so we stub it out.
const REACT_REFRESH_PREAMBLE_STUB = `<script>
  window.$RefreshReg$ = function () {};
  window.$RefreshSig$ = function () { return function (t) { return t; }; };
  window.__vite_plugin_react_preamble_installed__ = true;
</script>`;

export function perfHudPlugin(): Plugin {
  return {
    name: 'perfhud',
    apply: 'serve',
    enforce: 'pre',

    resolveId(id) {
      if (id === VIRTUAL_HUD_ID) return RESOLVED_VIRTUAL_HUD_ID;
      if (id === VIRTUAL_INIT_ID) return RESOLVED_VIRTUAL_INIT_ID;
    },

    load(id) {
      if (id === RESOLVED_VIRTUAL_HUD_ID) {
        return `import '${hudMain}';`;
      }
      if (id === RESOLVED_VIRTUAL_INIT_ID) {
        return `
import { initAll, subscribe } from '${instrumentIndex}';
import { initPublisher, publish } from '${transportIndex}';
initPublisher();
initAll();
subscribe(function(event) { publish(event); });

// Ctrl+Shift+P toggles the HUD overlay
window.addEventListener('keydown', function(e) {
  if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
    e.preventDefault();
    var iframe = document.getElementById('__perfhud_iframe__');
    if (iframe) iframe.style.display = iframe.style.display === 'none' ? '' : 'none';
  }
});
`;
      }
    },

    async transform(code, id) {
      const normalId = id.replace(/\\/g, '/');
      if (normalId.startsWith(hudSrcDir) && id.endsWith('.tsx')) {
        const { transformWithEsbuild } = await import('vite');
        return transformWithEsbuild(code, id, {
          jsxImportSource: 'preact',
          jsx: 'automatic',
          loader: 'tsx',
          target: 'esnext',
        });
      }
    },

    transformIndexHtml(html) {
      // Inject early hook script at head-prepend (runs before React),
      // then the init module + iframe before </body>.
      return {
        html,
        tags: [
          {
            tag: 'script',
            attrs: {},
            children: `
(function () {
  var q = [];
  window.__PERFHUD_COMMITS__ = q;
  function record(id, root) { q.push([root]); }
  var H = window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (!H) {
    var rid = 0;
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      renderers: new Map(),
      supportsFiber: true,
      isDisabled: false,
      inject: function (r) { rid++; this.renderers.set(rid, r); return rid; },
      onScheduleFiberRoot: function () {},
      onCommitFiberRoot: record,
      onPostCommitFiberRoot: function () {},
      onCommitFiberUnmount: function () {},
      checkDCE: function () {},
    };
  } else {
    var orig = H.onCommitFiberRoot;
    H.onCommitFiberRoot = function (id, root) {
      record(id, root);
      if (orig) return orig.apply(this, arguments);
    };
  }
})();`,
            injectTo: 'head-prepend',
          },
          {
            tag: 'script',
            attrs: { type: 'module', src: `/@id/${VIRTUAL_INIT_ID}` },
            injectTo: 'body',
          },
          {
            tag: 'iframe',
            attrs: {
              id: '__perfhud_iframe__',
              src: HUD_ROUTE,
              style: 'position:fixed;bottom:0;left:0;width:100%;height:320px;border:none;z-index:999999;',
            },
            injectTo: 'body',
          },
        ],
      };
    },

    configureServer(server) {
      // Use a flat middleware and match full URLs to avoid Connect's prefix-stripping quirks.
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';

        if (url === '/__perfhud/api/bundle') {
          const mods: { id: string; url: string; size: number }[] = [];
          for (const [, mod] of server.moduleGraph.idToModuleMap) {
            if (!mod.transformResult) continue;
            mods.push({
              id: mod.id ?? mod.url,
              url: mod.url,
              size: mod.transformResult.code.length,
            });
          }
          mods.sort((a, b) => b.size - a.size);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(JSON.stringify({ modules: mods }));
          return;
        }

        if (url === '/__perfhud' || url === '/__perfhud/') {
          res.setHeader('Content-Type', 'text/html');
          res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>PerfHUD</title>
  <style>html, body { margin: 0; padding: 0; background: transparent; }</style>
  ${REACT_REFRESH_PREAMBLE_STUB}
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/@id/${VIRTUAL_HUD_ID}"></script>
</body>
</html>`);
          return;
        }

        next();
      });
    },
  };
}
