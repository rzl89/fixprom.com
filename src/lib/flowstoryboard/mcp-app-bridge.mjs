/**
 * Shared vanilla-JS MCP Apps (SEP-1865 / io.modelcontextprotocol/ui) + OpenAI Apps SDK bridge.
 * Handles:
 * - Required `ui/initialize` -> `ui/notifications/initialized` iframe handshake
 * - Bidirectional sync via `ui/notifications/tool-input`, `ui/notifications/tool-result`, `window.openai`
 * - Direct server execution from inside widget via `tools/call` / `window.openai.callTool`
 * - Silent ChatGPT model state sync via `ui/update-model-context` / `window.openai.setWidgetState`
 * - Auto-resize via `ui/notifications/size-changed` + `ResizeObserver`
 * - Shared Storyboard Result Renderer + 1-click Copy + lightweight `<canvas>` Vision image preparation
 */

export const SHARED_RESULT_CSS = `
.fsb-result-panel{border:1px solid #383838;border-radius:16px;background:#18181b;padding:14px;display:grid;gap:12px}
.fsb-result-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.fsb-result-title{font-size:14px;font-weight:700;color:#6ee7b7;margin:0}
.fsb-result-sub{font-size:11.5px;color:#a1a1aa;margin:2px 0 0}
.fsb-tabs{display:flex;flex-wrap:wrap;gap:6px}
.fsb-tab{border:1px solid #383838;background:#262626;color:#e4e4e7;border-radius:999px;padding:6px 12px;font-size:11.5px;font-weight:600;cursor:pointer}
.fsb-tab[aria-selected=true]{border-color:#10a37f;background:rgba(16,163,127,.2);color:#6ee7b7}
.fsb-code-box{background:#111113;border:1px solid #2e2e32;border-radius:12px;padding:10px 12px;max-height:260px;overflow:auto;font:11.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:#d4d4d8;white-space:pre-wrap;word-break:break-word;margin:0}
.fsb-copy-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.fsb-btn-copy{border:1px solid #10a37f;background:rgba(16,163,127,.16);color:#6ee7b7;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer}
.fsb-btn-copy:hover{background:rgba(16,163,127,.26)}
.fsb-sync-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:999px;background:rgba(16,163,127,.14);border:1px solid rgba(16,163,127,.32);color:#6ee7b7;font-size:11px;font-weight:600}
`;

export function buildMcpAppBridgeSnippet() {
  return `
function initFixpromMcpBridge(appName, onData) {
  var inFrame = typeof window !== 'undefined' && window.parent && window.parent !== window;
  var rpcSeq = 1;
  var rpcPrefix = 'fxp_' + Math.random().toString(36).slice(2, 10) + '_';
  var trustedParentOrigin = null;
  var pending = Object.create(null);
  var state = {
    initialized: false,
    hostContext: {},
    toolInput: {},
    toolOutput: {},
  };

  function isTrustedMcpHostOrigin(origin) {
    if (!origin || origin === 'null') return true;
    return (
      /^https:\\/\\/([a-z0-9-]+\\.)*(chatgpt\\.com|openai\\.com|oaistatic\\.com|oaiusercontent\\.com|claude\\.ai|claude\\.com|anthropic\\.com|fixprom\\.com)$/i.test(origin) ||
      /^http:\\/\\/(localhost|127\\.0\\.0\\.1)(:\\d+)?$/i.test(origin)
    );
  }

  function postToParent(payload) {
    if (!inFrame) return;
    try {
      var targetOrigin = trustedParentOrigin && trustedParentOrigin !== 'null' ? trustedParentOrigin : '*';
      window.parent.postMessage(payload, targetOrigin);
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
      var id = rpcPrefix + (rpcSeq++);
      var timer = setTimeout(function () {
        if (pending[id]) {
          delete pending[id];
          reject(new Error('MCP UI host timeout for ' + method));
        }
      }, timeoutMs || 8000);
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
    if (!inFrame || !event || event.source !== window.parent) return;
    if (!isTrustedMcpHostOrigin(event.origin)) return;
    if (trustedParentOrigin && trustedParentOrigin !== 'null' && event.origin && event.origin !== trustedParentOrigin) {
      return;
    }
    var msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.jsonrpc !== '2.0') return;
    if (!trustedParentOrigin && event.origin && event.origin !== 'null') {
      trustedParentOrigin = event.origin;
    }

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

  function extractToolPayload(res) {
    if (!res) return {};
    if (res.isError) {
      var errText = (res.content && res.content[0] && res.content[0].text) || res.message || 'Tool execution error';
      throw new Error(errText);
    }
    if (res.structuredContent) return res.structuredContent;
    if (typeof res.result === 'string') {
      try {
        var parsed = JSON.parse(res.result);
        return parsed.structuredContent || parsed;
      } catch (_) {
        return { text: res.result };
      }
    }
    if (res.result && typeof res.result === 'object') {
      return res.result.structuredContent || res.result;
    }
    return res;
  }

  async function callTool(name, args) {
    var errors = [];
    if (inFrame) {
      try {
        var mcpRes = await rpcSend('tools/call', {
          name: name,
          arguments: args || {},
        }, 90000);
        return { raw: mcpRes, data: extractToolPayload(mcpRes) };
      } catch (err) {
        errors.push((err && err.message) || 'tools/call failed');
      }
    }
    if (window.openai && typeof window.openai.callTool === 'function') {
      try {
        var oaRes = await window.openai.callTool(name, args || {});
        return { raw: oaRes, data: extractToolPayload(oaRes) };
      } catch (err2) {
        errors.push((err2 && err2.message) || 'openai.callTool failed');
      }
    }
    throw new Error(errors.join(' | ') || 'Host tidak mengizinkan eksekusi tool langsung.');
  }

  async function updateModelContext(summaryText, widgetStateObj) {
    if (window.openai && typeof window.openai.setWidgetState === 'function' && widgetStateObj !== undefined) {
      try { await window.openai.setWidgetState(widgetStateObj); } catch (_) {}
    }
    if (inFrame && summaryText) {
      try {
        await rpcSend('ui/update-model-context', {
          content: [{ type: 'text', text: summaryText }],
        }, 4000);
      } catch (_) {}
    }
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

  async function drawBitmapToCanvas(file, canvas, maxSide) {
    if (!file || !canvas) return false;
    try {
      if (typeof createImageBitmap === 'function') {
        var bmp = await createImageBitmap(file);
        var bw = bmp.width || 240;
        var bh = bmp.height || 240;
        var scale = maxSide ? Math.min(1, maxSide / Math.max(bw, bh)) : 1;
        canvas.width = Math.max(1, Math.round(bw * scale));
        canvas.height = Math.max(1, Math.round(bh * scale));
        var ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
          if (typeof bmp.close === 'function') bmp.close();
          return true;
        }
        if (typeof bmp.close === 'function') bmp.close();
      }
    } catch (_) {}
    return false;
  }

  function fileToDataUrl(file, maxSide) {
    maxSide = maxSide || 768;
    return new Promise(async function (resolve) {
      try {
        if (typeof document !== 'undefined') {
          var offscreen = document.createElement('canvas');
          var drew = await drawBitmapToCanvas(file, offscreen, maxSide);
          if (drew) {
            try {
              resolve(offscreen.toDataURL('image/jpeg', 0.8));
              return;
            } catch (_) {}
          }
        }
      } catch (_) {}
      try {
        var reader = new FileReader();
        reader.onload = function (ev) {
          var src = ev && ev.target ? ev.target.result : '';
          if (!src || typeof document === 'undefined') { resolve(src || ''); return; }
          var img = new Image();
          img.onload = function () {
            try {
              var w = img.naturalWidth || img.width;
              var h = img.naturalHeight || img.height;
              var scale = Math.min(1, maxSide / Math.max(w || 1, h || 1));
              var canvas = document.createElement('canvas');
              canvas.width = Math.max(1, Math.round(w * scale));
              canvas.height = Math.max(1, Math.round(h * scale));
              var ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
                return;
              }
            } catch (_) {}
            resolve(src);
          };
          img.onerror = function () { resolve(src); };
          img.src = src;
        };
        reader.onerror = function () { resolve(''); };
        reader.readAsDataURL(file);
      } catch (_) {
        resolve('');
      }
    });
  }

  async function copyText(str) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(str);
        return true;
      } catch (_) {}
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch (_) {
      return false;
    }
  }

  function renderStoryboardResult(containerEl, sb, onBack) {
    if (!containerEl || !sb) return;
    var refStr = sb.outfit3QuarterViewPrompt || '';
    var activeTab = refStr ? 'ref' : 'image';
    var imgStr = JSON.stringify(sb.imageJson || {}, null, 2);
    var vidStr = JSON.stringify(sb.videoJson || {}, null, 2);
    var clipStr = sb.copyAllVideoPrompts || (Array.isArray(sb.clipPrompts) ? sb.clipPrompts.map(function (c) {
      return (c.sceneCode || '') + ' (' + (c.timeSlot || '') + '): ' + (c.videoPrompt || '');
    }).join('\\n\\n') : '');
    var pub = sb.publishingPack;
    var pubStr = pub
      ? ['Judul Viral: ' + (pub.viralTitle || ''), 'Hook 3 Detik: ' + (pub.hookOverlay3s || ''), 'Caption: ' + (pub.caption || ''), 'Hashtags: ' + ((pub.hashtags || []).join(' ')), 'Loop Cue: ' + (pub.loopCue || '')].join('\\n')
      : '';

    function draw() {
      containerEl.innerHTML = '';
      var panel = document.createElement('div');
      panel.className = 'fsb-result-panel';

      var head = document.createElement('div');
      head.className = 'fsb-result-head';
      var titleWrap = document.createElement('div');
      var h = document.createElement('p');
      h.className = 'fsb-result-title';
      h.textContent = (sb.projectTitle || 'FlowStoryboard Pro') + ' (' + (sb.duration || '15s') + ' • VO: ' + (sb.voiceoverLanguage || 'ID') + ')';
      var sub = document.createElement('p');
      sub.className = 'fsb-result-sub';
      sub.textContent = '9-Panel Storyboard siap disalin langsung ke Google Flow / Veo / Kling.';
      titleWrap.appendChild(h);
      titleWrap.appendChild(sub);

      var badge = document.createElement('span');
      badge.className = 'fsb-sync-badge';
      badge.textContent = 'Tersinkron ke ChatGPT';
      head.appendChild(titleWrap);
      head.appendChild(badge);
      panel.appendChild(head);

      var tabs = document.createElement('div');
      tabs.className = 'fsb-tabs';
      [
        refStr ? { id: 'ref', label: '0. OUTFIT 3 QUARTER VIEW' } : null,
        { id: 'image', label: '1. Image JSON (9 Panel)' },
        { id: 'video', label: '2. Video JSON' },
        clipStr ? { id: 'clips', label: '3. Prompt Per Klip' } : null,
        pubStr ? { id: 'pub', label: '4. Publishing Pack' } : null,
      ].filter(Boolean).forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'fsb-tab';
        b.textContent = t.label;
        b.setAttribute('aria-selected', String(activeTab === t.id));
        b.addEventListener('click', function () { activeTab = t.id; draw(); });
        tabs.appendChild(b);
      });
      panel.appendChild(tabs);

      var pre = document.createElement('pre');
      pre.className = 'fsb-code-box';
      var currentText = activeTab === 'ref' ? refStr : activeTab === 'image' ? imgStr : activeTab === 'video' ? vidStr : activeTab === 'clips' ? clipStr : pubStr;
      pre.textContent = currentText;
      panel.appendChild(pre);

      var actions = document.createElement('div');
      actions.className = 'fsb-copy-row';

      var btnCopyCurrent = document.createElement('button');
      btnCopyCurrent.type = 'button';
      btnCopyCurrent.className = 'fsb-btn-copy';
      btnCopyCurrent.textContent = 'Salin Tab Aktif';
      btnCopyCurrent.addEventListener('click', async function () {
        var ok = await copyText(currentText);
        btnCopyCurrent.textContent = ok ? 'Tersalin!' : 'Gagal salin';
        setTimeout(function () { btnCopyCurrent.textContent = 'Salin Tab Aktif'; }, 1800);
      });
      actions.appendChild(btnCopyCurrent);

      var btnCopyImg = document.createElement('button');
      btnCopyImg.type = 'button';
      btnCopyImg.className = 'fsb-tab';
      btnCopyImg.textContent = 'Salin Image JSON';
      btnCopyImg.addEventListener('click', async function () {
        var ok = await copyText(imgStr);
        btnCopyImg.textContent = ok ? 'Image JSON Tersalin!' : 'Gagal';
        setTimeout(function () { btnCopyImg.textContent = 'Salin Image JSON'; }, 1800);
      });
      actions.appendChild(btnCopyImg);

      var btnCopyVid = document.createElement('button');
      btnCopyVid.type = 'button';
      btnCopyVid.className = 'fsb-tab';
      btnCopyVid.textContent = 'Salin Video JSON';
      btnCopyVid.addEventListener('click', async function () {
        var ok = await copyText(vidStr);
        btnCopyVid.textContent = ok ? 'Video JSON Tersalin!' : 'Gagal';
        setTimeout(function () { btnCopyVid.textContent = 'Salin Video JSON'; }, 1800);
      });
      actions.appendChild(btnCopyVid);

      if (typeof onBack === 'function') {
        var btnEdit = document.createElement('button');
        btnEdit.type = 'button';
        btnEdit.className = 'fsb-tab';
        btnEdit.textContent = 'Ubah Parameter';
        btnEdit.addEventListener('click', onBack);
        actions.appendChild(btnEdit);
      }

      panel.appendChild(actions);
      containerEl.appendChild(panel);
      notifySize();
    }
    draw();
  }

  return {
    getData: getMergedData,
    notifySize: notifySize,
    callTool: callTool,
    updateModelContext: updateModelContext,
    sendPrompt: sendPrompt,
    fileToDataUrl: fileToDataUrl,
    drawBitmapToCanvas: drawBitmapToCanvas,
    copyText: copyText,
    renderStoryboardResult: renderStoryboardResult,
    rpcSend: rpcSend,
    isInitialized: function () { return state.initialized; },
  };
}
`.trim();
}
