'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const html = readFileSync(join(__dirname, '..', 'Magnetic-Fields-Lab.html'), 'utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).join('\n');

// Minimal DOM for the lab’s event handlers. Each test starts with fresh controls.
// These are functional tests. Browser layout and file downloads are outside scope.
function openLab() {
  const elements = Object.create(null);
  const downloads = [];
  function register(markup) {
    for (const [tag, id] of markup.matchAll(/<\w+\b[^>]*?\sid="([^"]+)"[^>]*>/g)) {
      if (elements[id]) continue;
      const option = markup.slice(markup.indexOf(tag) + tag.length)
        .match(/^\s*<option value="([^"]+)"/);
      elements[id] = {
        hidden: tag.includes(' hidden'),
        value: tag.match(/ value="([^"]+)"/)?.[1] ?? option?.[1] ?? '',
        textContent: '',
        setAttribute(name, value) { this[name] = String(value); },
        set innerHTML(value) { this.markup = value; register(value); },
        get innerHTML() { return this.markup; },
      };
    }
  }
  register(html);
  const document = {
    getElementById(id) {
      assert.ok(elements[id], 'Missing element #' + id);
      return elements[id];
    },
    addEventListener() {},
    createElement() { return { click() {}, remove() {} }; },
    body: { appendChild() {} },
  };
  vm.runInNewContext(scripts, {
    document, Blob,
    URL: {
      createObjectURL(blob) { downloads.push(blob); return 'blob:in-memory'; },
      revokeObjectURL() {},
    },
    setTimeout(callback) { callback(); },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    performance: { now: () => 0 },
  });
  function checkCharts(...ids) {
    for (const id of ids) {
      const svg = elements[id].innerHTML;
      assert.match(svg, /<(?:line|path|polyline)\b/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    }
  }
  return {
    elements, downloads, checkCharts,
    click(id) { elements[id].onclick(); },
    move(id, value) {
      elements[id].value = String(value);
      elements[id].oninput();
    },
  };
}

test('wire controls update readings, reverse the force and undo saved points', () => {
  const { elements, click, move, checkCharts } = openLab();
  assert.equal(elements.force.textContent, '+50.00 mN');
  click('record10');
  assert.match(elements.rows10.innerHTML, /5\.10/);
  click('flip');
  assert.equal(elements.mass.textContent, '−5.10 g');
  click('record10');
  checkCharts('wireSketch', 'plot10');
  move('b', 500);
  move('l', 150);
  move('i', 4);
  assert.equal(elements.force.textContent, '+300.00 mN');
  move('axis', 'b');
  checkCharts('wireSketch', 'plot10');
  move('axis', 'l');
  move('i', 0);
  checkCharts('wireSketch', 'plot10');
  click('undo10');
  click('undo10');
  assert.equal(elements.undo10.disabled, true);
  click('reset10');
  assert.equal(elements.mass.textContent, '+5.10 g');
});

test('search coil controls preserve phase, switch modes and stop playback', () => {
  const { elements, click, move, checkCharts } = openLab();
  click('tab11');
  assert.ok(elements.pr10.hidden && !elements.pr11.hidden);
  click('record11');
  checkCharts('scope', 'coilSketch', 'plot11');
  move('angle', 60);
  move('phase', 90);
  assert.equal(elements.emf.textContent, '0.7854 mV');
  click('record11');
  move('angle', 120);
  assert.equal(elements.emf.textContent, '−0.7854 mV');
  move('angle', 90);
  assert.equal(elements.pp.textContent, '0 mV');
  move('angle', 180);
  move('phase', 150);
  move('angAxis', 'cos');
  click('record11');
  checkCharts('scope', 'coilSketch', 'plot11');
  click('rotate');
  assert.ok(elements.recordArea11.hidden);
  move('freq', 500);
  move('fieldAmp', 500);
  move('phase', 250);
  checkCharts('scope', 'coilSketch');
  click('play');
  assert.equal(elements.play.textContent, 'Pause');
  click('tab10');
  assert.equal(elements.play.textContent, 'Play');
});

test('reversing current keeps the length and field axes non-negative', () => {
  const { elements, move } = openLab();
  move('i', -2);
  for (const axis of ['b', 'l']) {
    move('axis', axis);
    const ticks = [...elements.plot10.innerHTML.matchAll(
      /<text [^>]*text-anchor="middle"[^>]*>([−\d.]+)<\/text>/g
    )].map(match => match[1]);
    assert.equal(ticks[0], '0');
    assert.equal(ticks.at(-1), axis === 'b' ? '500' : '150');
  }
});

test('CSV exports preserve values and the order of the readings in memory', async () => {
  const { downloads, click, move } = openLab();
  click('record10');
  click('flip');
  click('record10');
  click('save10');
  click('tab11');
  move('angle', 90);
  click('record11');
  click('save11');
  assert.equal(downloads.length, 2);
  const wire = (await downloads[0].text()).split(/\r?\n/);
  assert.equal(wire.length, 3);
  assert.match(wire[1], /^2,250,100,50,5\.09/);
  assert.match(wire[2], /^-2,250,100,-50,-5\.09/);
  assert.match(await downloads[1].text(), /90,50,50,0,0$/);
});
