/**
 * Shared vanilla-JS MCP Apps (SEP-1865 / io.modelcontextprotocol/ui) + OpenAI Apps SDK bridge.
 * Fixes the 10-second "Waktu tunggu aplikasi ini habis / This app timed out" sandbox error in ChatGPT
 * by performing the required `ui/initialize` -> `ui/notifications/initialized` JSON-RPC handshake
 * over `window.parent.postMessage`, syncing `ui/notifications/tool-input` + `tool-result` with
 * `window.openai`, auto-reporting iframe height via `ui/notifications/size-changed`, and supporting
 * both `window.openai.sendFollowUpMessage` and `ui/message`.
 */

export function buildMcpAppBridgeSnippet() {
  return `
function initFixpromMcpBridge(appName, onData) {
  var inFrame = typeof window !== 'undefined' && window.parent && window.parent !== window;
  var rpcSeq = 1;
  var pending = Object.create(null);
  var state = {
    initialized: false,
    hostContext: {},
    toolInput: {},
    toolOutput: {},
  };

  function postToParent(payload) {
    if (!inFrame) return;
    try {
      window.parent.postMessage(payload, '*');
    } catch (_) {}
  }

  function rpcNotify(method, params) {
    postToParent({
      jsonrpc: '2.0',
      method: method,
      params: params || {},
    });
  }

  function rpcSend(method, params, timeoutMs) {
    if (!inFrame) {
      return Promise.reject(new Error('Not embedded inside an iframe host'));
    }
    return new Promise(function (resolve, reject) {
      var id = rpcSeq++;
      var timer = setTimeout(function () {
        if (pending[id]) {
          delete pending[id];
          reject(new Error('MCP UI host timeout for ' + method));
        }
      }, timeoutMs || 5000);
      pending[id] = {
        resolve: function (res) { clearTimeout(timer); resolve(res); },
        reject: function (err) { clearTimeout(timer); reject(err); },
      };
      postToParent({
        jsonrpc: '2.0',
        id: id,
        method: method,
        params: params || {},
      });
    });
  }

  function mergeObjects(base, incoming) {
    var out = Object.assign({}, base || {});
    if (incoming && typeof incoming === 'object') {
      Object.keys(incoming).forEach(function (k) {
        if (incoming[k] !== undefined) out[k] = incoming[k];
      });
    }
    return out;
  }

  function getMergedData() {
    var oa = window.openai || {};
    var inp = mergeObjects(oa.toolInput, state.toolInput);
    var out = mergeObjects(oa.toolOutput || oa.structuredContent, state.toolOutput);
    return { toolInput: inp, toolOutput: out, hostContext: state.hostContext };
  }

  function emitData() {
    if (typeof onData === 'function') {
      onData(getMergedData());
    }
  }

  var lastW = 0;
  var lastH = 0;
  function notifySize() {
    try {
      var el = document.documentElement;
      var body = document.body;
      var w = Math.ceil(Math.max(el ? el.scrollWidth : 0, body ? body.scrollWidth : 0, 320));
      var h = Math.ceil(Math.max(el ? el.scrollHeight : 0, body ? body.scrollHeight : 0, 240));
      if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2) return;
      lastW = w;
      lastH = h;
      rpcNotify('ui/notifications/size-changed', { width: w, height: h });
      if (window.openai && typeof window.openai.notifyIntrinsicHeight === 'function') {
        try { window.openai.notifyIntrinsicHeight(h); } catch (_) {}
      }
    } catch (_) {}
  }

  window.addEventListener('message', function (event) {
    var msg = event && event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.jsonrpc !== '2.0') return;

    if (msg.id !== undefined && msg.id !== null && pending[msg.id]) {
      var handlers = pending[msg.id];
      delete pending[msg.id];
      if (msg.error) handlers.reject(msg.error);
      else handlers.resolve(msg.result);
      return;
    }

    if (msg.id !== undefined && msg.id !== null && msg.method) {
      postToParent({ jsonrpc: '2.0', id: msg.id, result: {} });
      return;
    }

    if (msg.method === 'ui/notifications/tool-input') {
      var inpParams = msg.params || {};
      state.toolInput = mergeObjects(state.toolInput, inpParams.arguments || inpParams);
      emitData();
      notifySize();
      return;
    }

    if (msg.method === 'ui/notifications/tool-result') {
      var resParams = msg.params || {};
      var structured = resParams.structuredContent || (resParams.result && resParams.result.structuredContent) || resParams;
      state.toolOutput = mergeObjects(state.toolOutput, structured);
      emitData();
      notifySize();
      return;
    }

    if (msg.method === 'ui/notifications/host-context-changed' && msg.params) {
      state.hostContext = mergeObjects(state.hostContext, msg.params);
    }
  });

  window.addEventListener('openai:set_globals', function () {
    emitData();
    notifySize();
  });

  if (typeof ResizeObserver !== 'undefined' && document.body) {
    try {
      var ro = new ResizeObserver(function () { notifySize(); });
      ro.observe(document.body);
    } catch (_) {}
  }
  window.addEventListener('resize', notifySize);

  if (inFrame) {
    rpcSend('ui/initialize', {
      protocolVersion: '2026-01-26',
      appInfo: { name: appName || 'Fixprom FlowStoryboard Pro', version: '2.3.0' },
      appCapabilities: {
        availableDisplayModes: ['inline', 'fullscreen'],
      },
    }, 8000).then(function (res) {
      state.initialized = true;
      if (res && res.hostContext) {
        state.hostContext = mergeObjects(state.hostContext, res.hostContext);
      }
      rpcNotify('ui/notifications/initialized', {});
      notifySize();
      emitData();
    }).catch(function () {});
  }

  async function sendPrompt(promptText) {
    if (window.openai && typeof window.openai.sendFollowUpMessage === 'function') {
      try {
        await window.openai.sendFollowUpMessage({ prompt: promptText, scrollToBottom: true });
        return true;
      } catch (_) {}
    }
    if (inFrame) {
      await rpcSend('ui/message', {
        role: 'user',
        content: [{ type: 'text', text: promptText }],
      }, 8000);
      return true;
    }
    throw new Error('Host chat tidak mendukung pengiriman otomatis.');
  }

  return {
    getData: getMergedData,
    notifySize: notifySize,
    sendPrompt: sendPrompt,
    rpcSend: rpcSend,
    isInitialized: function () { return state.initialized; },
  };
}
`.trim();
}
