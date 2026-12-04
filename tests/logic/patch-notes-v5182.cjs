'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../../assets/patch-notes/patch-notes.js'), 'utf8');

function popup({ theme = 'glass', responses = [], version = '5.18.14' } = {}) {
  class Element {
    constructor(tag) { this.tagName = tag; this.children = []; this.dataset = {}; this.events = {}; this.open = false; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute(name, value) { this[name] = value; }
    addEventListener(name, callback) { this.events[name] = callback; }
    set textContent(value) { this.text = value; this.children = []; }
    get textContent() { return this.text || ''; }
    set innerHTML(value) {
      this.html = value;
      if (this.tagName === 'dialog') {
        this.content = new Element('div');
        this.closeButton = new Element('button');
      }
    }
    querySelector(selector) { return selector === 'button' ? this.closeButton : this.content; }
    showModal() { this.open = true; }
    close() { this.open = false; }
  }
  const trigger = new Element('button'), body = new Element('body'), head = new Element('head');
  const app = theme == null ? null : { dataset: { ui: theme } };
  let requests = 0;const fetches=[];
  const document = { body, head, createElement: tag => new Element(tag), querySelector:selector=>selector==='meta[name="nemo-version"]'?{content:version}:null, getElementById: id => id === 'app' ? app : id === 'patch-notes-btn' ? trigger : null };
  vm.runInNewContext(source, {
    document,
    fetch: async (url,options) => {
      fetches.push({url,options});
      const response = responses[requests++] ?? [{ version: '5.18.2', notes: '업데이트 내용' }];
      if (response instanceof Error) throw response;
      return { ok: true, json: async () => response };
    }
  });
  return { trigger, dialog: body.children.find(el => el.tagName === 'dialog'), requests: () => requests, fetches };
}

module.exports = async () => {
  const results = [];
  const check = async (name, fn) => { try { await fn(); results.push({ name }); } catch (error) { results.push({ name, error: error.stack }); } };
  await check('body-level popup inherits the app theme', () => {
    assert.equal(popup().dialog.dataset.ui, 'glass');
    assert.equal(popup({ theme: 'paper' }).dialog.dataset.ui, 'paper');
    assert.equal(popup({ theme: null }).dialog.dataset.ui, 'paper');
  });
  await check('a new game release revalidates its own history instead of reusing a fixed old URL',async()=>{
    for(const version of ['5.18.14','5.19.0']){const ui=popup({version});await ui.trigger.onclick();assert.equal(ui.fetches[0].url,'./assets/patch-notes/history.json?v='+version);assert.equal(ui.fetches[0].options.cache,'no-cache');}
  });
  await check('open, render latest badge once, close, and reopen without refetch', async () => {
    const ui = popup({ responses: [[{ version: '5.18.2', notes: '첫 내용' }, { version: '5.18.1', notes: '이전 내용' }]] });
    await ui.trigger.onclick();
    assert(ui.dialog.open);
    const articles = ui.dialog.content.children;
    assert.equal(articles.length, 2);
    assert.equal(articles[0].children[0].children[0].textContent, 'v5.18.2');
    assert.equal(articles[0].children[0].children[1].textContent, '최신 업데이트');
    assert.equal(articles[1].children[0].children.length, 1);
    ui.dialog.closeButton.onclick();
    assert.equal(ui.dialog.open, false);
    await ui.trigger.onclick();
    assert(ui.dialog.open);
    assert.equal(ui.requests(), 1);
  });
  await check('failed or empty history can be retried after closing', async () => {
    for (const first of [new Error('offline'), []]) {
      const ui = popup({ responses: [first, [{ version: '5.18.2', notes: '복구됨' }]] });
      await ui.trigger.onclick();
      assert.match(ui.dialog.content.textContent, /불러오지 못했어요/);
      ui.dialog.closeButton.onclick();
      await ui.trigger.onclick();
      assert.equal(ui.requests(), 2);
      assert.equal(ui.dialog.content.children[0].children[1].textContent, '복구됨');
    }
  });
  await check('history text stays text and dialog key events do not reach game controls', async () => {
    const notes = '<img src=x onerror="alert(1)">';
    const ui = popup({ responses: [[{ version: '5.18.2', notes }]] });
    await ui.trigger.onclick();
    assert.equal(ui.dialog.content.children[0].children[1].textContent, notes);
    let stopped = 0;
    for (const name of ['keydown', 'keyup']) ui.dialog.events[name]({ stopPropagation() { stopped++; } });
    assert.equal(stopped, 2);
  });
  const failures = results.filter(result => result.error);
  return { passed: results.length - failures.length, total: results.length, failures, detail: 'body-level theme inheritance, modal lifecycle, fetch caching/retry, safe text and keyboard isolation' };
};
if (require.main === module) module.exports().then(result => {
  console.log(`${result.passed}/${result.total} patch-note checks passed`);
  for (const failure of result.failures) console.error(failure.error);
  process.exitCode = result.failures.length ? 1 : 0;
});
