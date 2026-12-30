import { buildMcpAppBridgeSnippet } from './mcp-app-bridge.mjs';

const uri = 'ui://widget/fixprom-intake.html';
const mimeType = 'text/html;profile=mcp-app';

export const intakeWidgetResource = {
  uri,
  name: 'Pilihan Fixprom',
  description: 'Pilihan kategori, ide dan konfirmasi di chat.',
  mimeType,
};

export const intakeWidgetToolMeta = {
  ui: { resourceUri: uri, visibility: ['model', 'app'] },
  'openai/outputTemplate': uri,
};

export function buildIntakeWidgetResource() {
  return {
    uri,
    mimeType,
    _meta: {
      ui: { csp: { connectDomains: [], resourceDomains: [] } },
      'openai/widgetCSP': { connect_domains: [], resource_domains: [] },
    },
    text: `<!doctype html>
<html lang="id">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { color-scheme: light dark; font: 15px system-ui, sans-serif; }
  body { margin: 0; }
  main { padding: 12px; }
  h2, h3, p { margin: 0 0 8px; }
  h2 { font-size: 1.05rem; }
  h3 { font-size: .95rem; }
  section + section, ul + section { margin-top: 12px; }
  ul { margin: 8px 0; padding-inline-start: 22px; }
  .choices { display: flex; flex-wrap: wrap; gap: 8px; }
  button { font: inherit; color: inherit; text-align: start; border: 1px solid GrayText; border-radius: 8px; padding: 8px 12px; min-height: 40px; background: ButtonFace; cursor: pointer; }
  form { display: grid; gap: 12px; }
  .parameters { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 12px; }
  label { display: grid; gap: 4px; }
  input, select { box-sizing: border-box; width: 100%; min-height: 40px; border: 1px solid GrayText; border-radius: 8px; padding: 7px 10px; font: inherit; color: inherit; background: Field; }
  input:focus-visible, select:focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
  fieldset { grid-column: 1 / -1; min-width: 0; border: 1px solid GrayText; border-radius: 8px; }
  fieldset label { display: flex; align-items: center; gap: 8px; min-height: 36px; }
  input[type=checkbox] { width: 18px; min-height: 18px; accent-color: #b54809; }
  [hidden] { display: none !important; }
  form > button { justify-self: start; }
  button:disabled { opacity: .6; cursor: default; }
  button:focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
</style>
<main hidden>
  <h2></h2>
  <div id="fields"></div>
  <p role="status" hidden></p>
</main>
<script>
${buildMcpAppBridgeSnippet()}
var main = document.querySelector('main');
var title = main.querySelector('h2');
var fields = document.getElementById('fields');
var statusLine = main.querySelector('[role=status]');
var state;
var sending = false;

function element(tag, text) {
  var node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function render(output) {
  if (!output || !['chat_category_picker', 'chat_intake'].includes(output.view) || output.task) {
    main.hidden = true;
    return;
  }
  var questions = Array.isArray(output.questions) ? output.questions : [];
  var choices = Array.isArray(output.choices) ? output.choices : [];
  main.hidden = !questions.length && !choices.length;
  if (main.hidden) return;
  title.textContent = output.question ||
    (output.form ? 'Pengaturan video' : output.stage === 'review' ? 'Ringkasan' : 'Lengkapi informasi');
  fields.replaceChildren();
  if (Array.isArray(output.summary)) {
    var summary = element('ul', '');
    output.summary.forEach(function (row) { summary.append(element('li', row.join(' · '))); });
    fields.append(summary);
  }
  if (choices.length) addChoices(fields, choices);
  if (output.form) {
    addForm(questions, output);
    return;
  }
  questions.forEach(function (question) {
    var group = element('section', '');
    group.append(element('h3', question.label));
    if (question.options.length) addChoices(group, question.options, question.id);
    if (question.text) group.append(element('p', 'Kirim jawaban atau lampiran yang diminta di chat.'));
    fields.append(group);
  });
}

function addForm(questions, output) {
  var form = element('form', '');
  var parameters = element('div', '');
  parameters.className = 'parameters';
  var controls = [];
  var menus = {};
  var boxes = [];
  function refresh() {
    controls.forEach(function (c) {
      var q = c.question;
      if (q.when) {
        c.input.disabled = menus[q.when[0]].value !== q.when[1];
        c.input.parentElement.hidden = c.input.disabled;
      }
      if (q.requiredWhen) c.input.required = menus[q.requiredWhen[0]].value === q.requiredWhen[1];
    });
    if (menus.speech) menus.dialogLanguage.disabled = menus.speech.value === 'off';
    if (boxes.length) boxes[0].setCustomValidity(boxes.some(function(b) { return b.checked; }) ? '' : 'Pilih minimal satu hasil.');
  }
  questions.forEach(function (question) {
    if (question.attachment) {
      parameters.append(element('p', question.label + ' di chat.'));
      return;
    }
    var menu;
    var input;
    if (question.multiple) {
      var group = element('fieldset','');
      group.append(element('legend',question.label));
      question.options.forEach(function(o) {
        var row = element('label',o.label);
        var box = element('input','');
        box.type = 'checkbox';
        box.value = o.id;
        box.checked = question.value.split(',').includes(o.id);
        box.onchange = function() { menus.format.value = 'custom'; refresh(); };
        boxes.push(box);
        row.prepend(box);
        group.append(row);
      });
      menus.format.onchange = function() {
        var preset = question.presets[menus.format.value];
        if (preset) boxes.forEach(function(b) { b.checked = preset.split(',').includes(b.value); });
        refresh();
      };
      parameters.append(group);
      return;
    }
    if (question.options.length) {
      var menuLabel = element('label', question.label);
      menu = element('select', '');
      menus[question.id] = menu;
      if (!question.value) menu.append(new Option('Pilih', ''));
      question.options.forEach(function (choice) {
        menu.append(new Option(choice.label, choice.id));
      });
      menu.value = question.value || '';
      menu.required = !question.text;
      menuLabel.append(menu);
      parameters.append(menuLabel);
    }
    if (question.text) {
      var inputLabel = element('label', menu ? 'Atau tulis ide sendiri' : question.label);
      input = element('input', '');
      input.type = 'text';
      input.maxLength = question.id === 'customGenre' ? 60 : 6000;
      if (!menu) input.value = question.value || '';
      input.required = !menu && question.required === true;
      inputLabel.append(input);
      parameters.append(inputLabel);
    }
    controls.push({ question: question, menu: menu, input: input });
  });
  form.append(parameters);
  form.addEventListener('change', refresh);
  refresh();
  var submit = element('button', output.submitLabel || 'Lanjutkan');
  submit.type = 'submit';
  form.append(submit);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var updates = {};
    if (boxes.length) updates.outputs = boxes.filter(function(b){ return b.checked; }).map(function(b){return b.value;}).join(',');
    controls.forEach(function (control) {
      var question = control.question;
      var picked = control.menu && control.menu.value;
      var written = control.input && control.input.value.trim();
      if (control.input && !control.menu) updates[question.id] = written;
      if (written && question.textKey) {
        updates[question.textKey] = written;
        updates[question.id] = question.customChoice;
      } else if (written || picked) {
        updates[question.id] = written || picked;
      }
    });
    submit.disabled = true;
    Array.from(form.elements).forEach(function (control) { control.disabled = true; });
    sendChoice('Lanjutkan dengan pengaturan ini', {
      tool: output.nextTool,
      arguments: {
        categoryId: output.categoryId,
        answers: Object.assign({}, output.answers, updates),
        generateNow: output.generateNow === true
      }
    }, function () {
      Array.from(form.elements).forEach(function (control) { control.disabled = false; });
      refresh();
    });
  });
  fields.append(form);
}

function addChoices(parent, choices, field) {
  var container = element('div', '');
  container.className = 'choices';
  choices.forEach(function (choice) {
    var button = element('button', choice.label);
    button.type = 'button';
    button.disabled = sending;
    button.addEventListener('click', function () { select(choice, field); });
    container.append(button);
  });
  parent.append(container);
}

function setStatus(message) {
  statusLine.textContent = message;
  statusLine.hidden = !message;
}

function select(choice, field) {
  if (sending) return;
  var next = choice.next;
  if (!next && field && state.nextTool) {
    next = {
      tool: state.nextTool,
      arguments: {
        categoryId: state.categoryId,
        answers: Object.assign({}, state.answers, { [field]: choice.id }),
        generateNow: state.generateNow === true
      }
    };
  }
  sendChoice(choice.label, next, function () { render(state); });
  render(state);
}

async function sendChoice(label, next, onError) {
  if (sending) return;
  sending = true;
  setStatus('Mengirim pilihan…');
  try {
    var prompt = label;
    if (next) prompt += '\\n\\nLanjutkan alur Fixprom dengan data pilihan ini: ' + JSON.stringify(next);
    await bridge.sendPrompt(prompt);
    setStatus('Pilihan dikirim.');
  } catch (_) {
    sending = false;
    setStatus('Pilihan belum terkirim. Coba klik lagi.');
    onError();
  }
}

var bridge = initFixpromMcpBridge('Pilihan Fixprom', function (data) {
  state = data.toolOutput;
  render(state);
});
state = bridge.getData().toolOutput;
render(state);
bridge.notifySize();
</script>
</html>`,
  };
}
