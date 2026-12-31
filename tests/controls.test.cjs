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
function openLab(hash = '') {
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
    location: { hash },
    defaultView: { addEventListener() {} },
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
    elements, downloads, checkCharts, location: document.location,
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
  assert.match(await downloads[1].text(), /90,50,50,0,0,0,0$/);
});

test('worksheet links open the requested practical and keep the study links local', () => {
  for (const [hash, n] of [['#pr11', 11], ['#pr10', 10], ['#unknown', 10]]) {
    const { elements, click, location } = openLab(hash);
    assert.equal(elements['pr' + n].hidden, false);
    assert.equal(elements['pr' + (21 - n)].hidden, true);
    click('tab' + (21 - n));
    assert.equal(location.hash, '#pr' + (21 - n));
  }
  for (const file of ['Start-Here.html', 'Magnetic-Fields-Study-Guide.pdf#page=8',
    'Magnetic-Fields-Study-Guide.pdf#page=9']) {
    assert.ok(html.includes('href="' + file + '"'));
  }
  assert.match(html, /v1\.1/);
});

test('wire readings retain small signals and distinguish the balance resolution', async () => {
  const { elements, click, move, downloads } = openLab();
  move('i', 0.1);
  move('l', 10);
  move('b', 5);
  assert.equal(elements.force.textContent, '+0.005 mN');
  assert.equal(elements.mass.textContent, '+0.000510 g');
  assert.match(elements.wireSketch.innerHTML, />0\.00 g</);
  assert.match(elements.conversion.textContent, /0\.000005 N/);
  assert.match(elements.conversion.textContent, /0\.01 g/);
  click('record10');
  click('flip');
  assert.equal(elements.mass.textContent, '−0.000510 g');
  click('record10');
  assert.match(elements.rows10.innerHTML, /−0\.000510/);
  click('save10');
  const [header, first, second] = (await downloads[0].text()).split(/\r?\n/);
  assert.equal(header, 'I / A,B / mT,ℓ / mm,F / mN,Δm / g,F / N');
  assert.equal(Number(first.split(',')[5]), 5e-6);
  assert.equal(Number(second.split(',')[5]), -5e-6);
  move('i', 0);
  assert.equal(elements.mass.textContent, '0.00 g');
  assert.equal(elements.force.textContent, '0.00 mN');
});

test('signed and absolute cosines give opposite polarities but the same amplitude', async () => {
  const { elements, click, move, downloads } = openLab('#pr11');
  move('phase', 90);
  for (const angle of [60, 120]) {
    move('angle', angle);
    click('record11');
  }
  move('angAxis', 'cos');
  assert.match(elements.plot11.innerHTML, /\|cos θ\|/);
  assert.match(elements.caption11.textContent, /overlap/);
  click('save11');
  const [header, first, second] = (await downloads[0].text()).split(/\r?\n/);
  assert.equal(header, 'θ / °,B₀ / µT,f / Hz,cos θ,|cos θ|,Vpp / mV,Vpeak / mV');
  assert.equal(first, '60,50,50,0.5,0.5,1.5707963,0.78539816');
  assert.equal(second, '120,50,50,-0.5,0.5,1.5707963,0.78539816');
});

for (const n of [10, 11]) {
  test('RP' + n + ' keeps earlier series separate, restorable and exportable', async () => {
    const { elements, click, move, downloads } = openLab('#pr' + n);
    const [slider, value, axis, mode] = n === 10
      ? ['b', 450, 'axis', 'b'] : ['angle', 120, 'angAxis', 'cos'];
    assert.ok(elements['new' + n].disabled);
    assert.ok(elements['saveAll' + n].disabled);
    move(slider, value);
    move(axis, mode);
    click('record' + n);
    click('new' + n);
    assert.equal(elements['series' + n].value, '2');
    assert.equal(elements[slider].value, String(value));
    assert.ok(elements['save' + n].disabled);
    assert.ok(elements['undo' + n].disabled);
    assert.ok(!elements['saveAll' + n].disabled);
    assert.match(elements['caption' + n].textContent, /0 recorded/);
    click('reset' + n);
    click('record' + n);
    click('reset' + n);
    assert.ok(!elements['save' + n].disabled);
    click('save' + n);
    click('saveAll' + n);
    move('series' + n, 1);
    assert.equal(elements[slider].value, String(value));
    assert.equal(elements[axis].value, mode);
    assert.match(elements['caption' + n].textContent, /1 recorded/);
    click('save' + n);
    const [current, all, original] = await Promise.all(downloads.map(d => d.text()));
    const [header, second] = current.split(/\r?\n/);
    const first = original.split(/\r?\n/)[1];
    assert.notEqual(first, second);
    assert.deepEqual(all.split(/\r?\n/), [header + ',Series', first + ',1', second + ',2']);
    click('undo' + n);
    assert.equal(elements['save' + n].disabled, true);
    assert.equal(elements['saveAll' + n].disabled, false);
    move('series' + n, 2);
    assert.match(elements['caption' + n].textContent, /1 recorded/);
    assert.ok(elements['saveAll' + (21 - n)].disabled);
  });
}
