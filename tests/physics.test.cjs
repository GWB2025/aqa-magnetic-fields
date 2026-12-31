'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Exercise the actual equations in the offline lab, with no copy of the model.
const html = readFileSync(join(__dirname, '..', 'Magnetic-Fields-Lab.html'), 'utf8');
const source = html.match(/<script id="physics">([\s\S]*?)<\/script>/)[1];
const { wire, wave } = vm.runInNewContext(source + '\n;({ wire, wave })');

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} differs from ${expected}`);
}

test('RP10 converts units and gives the signed change in the balance reading', () => {
  const reading = wire(250, 2, 100);
  close(reading.force, 50); // mN
  close(reading.mass, 50 / 9.81); // g
  close(wire(250, -2, 100).mass, -reading.mass);
  close(wire(125, 2, 100).mass, reading.mass / 2);
  close(wire(250, 2, 50).mass, reading.mass / 2);
  close(wire(250, 0, 50).mass, 0);
});

test('RP11 applies the cosine projection and reverses polarity at 180°', () => {
  const start = wave(50, 50, 0, 0, false);
  close(start.flux, 5); // µWb turns
  close(start.emf, 0);
  close(start.peak, Math.PI / 2); // mV
  close(start.period, 20); // ms

  const tilted = wave(50, 50, 60, 90, false);
  close(tilted.flux, 0);
  close(tilted.emf, Math.PI / 4);
  const edge = wave(50, 50, 90, 45, false);
  close(edge.flux, 0);
  close(edge.peak, 0);
  const reversed = wave(50, 50, 180, 90, false);
  close(reversed.emf, -start.peak);
  close(reversed.peak, start.peak);
});

test('doubling the frequency doubles peak emf and preserves peak linkage', () => {
  const slow = wave(50, 50, 0, 0, false);
  const fast = wave(50, 100, 0, 0, false);
  close(fast.peak, 2 * slow.peak);
  close(fast.flux, slow.flux);
});

test('the generator rotates in a constant field and matches an aligned AC search coil', () => {
  for (let phase = 0; phase <= 360; phase += 45) {
    const generator = wave(50, 50, 60, phase, true);
    const search = wave(50, 50, 0, phase, false);
    close(generator.emf, search.emf);
    close(generator.flux, search.flux);
    close(generator.field, 50);
    close(generator.tilt, phase);
  }
});

test('both models obey Faraday’s law by numerical differentiation', () => {
  for (const rotating of [false, true]) {
    for (const angle of [0, 60, 90, 120, 180]) {
      const sample = phase => wave(100, 250, angle, phase, rotating);
      // Differentiating µWb turns with respect to ms gives mV.
      const dt = 1e-5;
      const step = 360 * dt / sample(0).period;
      for (const phase of [0, 35, 90, 180, 215, 270]) {
        const change = sample(phase + step).flux - sample(phase - step).flux;
        close(-change / (2 * dt), sample(phase).emf, 1e-7);
      }
    }
  }
});
