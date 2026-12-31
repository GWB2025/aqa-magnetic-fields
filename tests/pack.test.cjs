'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const read = name => readFileSync(join(root, name));
const start = read('Start-Here.html').toString();
const lab = read('Magnetic-Fields-Lab.html').toString();
const guide = 'Magnetic-Fields-Study-Guide.pdf';
const films = [
  '01-Forces-and-Charges.mp4',
  '02-Flux-and-Induction.mp4',
  '03-AC-and-Transformers.mp4',
];
const sessions = [...start.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/gi)]
  .map(match => match[1]);

test('local study links resolve with exact filename case and need no hosted assets', () => {
  const files = readdirSync(root);
  const linked = new Set();
  for (const html of [start, lab]) {
    for (const [, element, link] of html.matchAll(
      /<(a|img|script|video|audio|source|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi
    )) {
      if (element === 'a' && link.startsWith('https://')) continue;
      const target = decodeURIComponent(link.split('#')[0]).replace(/^\.\//, '');
      if (!target) continue;
      assert.ok(files.includes(target), 'Missing local file ' + target);
      linked.add(target);
    }
  }
  for (const name of [guide, 'Magnetic-Fields-Lab.html', ...films]) {
    assert.ok(linked.has(name), 'Unlinked file ' + name);
  }
});

test('guide is a complete 16-page PDF and all page references are in range', () => {
  const contents = read(guide).toString('latin1');
  assert.match(contents, /^%PDF-/);
  assert.match(contents, /%%EOF\s*$/);
  // The distributed guide uses uncompressed PDF page dictionaries.
  const pages = [...contents.matchAll(/\/Type\s*\/Page\b/g)].length;
  assert.equal(pages, 16);
  const links = [...start.matchAll(/\.pdf#page=(\d+)/gi)].map(m => Number(m[1]));
  assert.ok(links.includes(11) && links.includes(13), 'Missing test or answers');
  assert.ok(links.every(page => page >= 1 && page <= pages));
});

test('each session embeds the correct labelled film with playback controls', () => {
  assert.equal(sessions.length, films.length);
  sessions.forEach((section, i) => {
    const videos = section.match(/<video\b[^>]*>/gi) ?? [];
    assert.equal(videos.length, 1);
    assert.match(videos[0], /\bcontrols\b/);
    assert.match(videos[0], /aria-label="[^"]+"/);
    assert.equal(videos[0].match(/\bsrc="([^"]+)"/)[1], films[i]);
  });
});

test('each film has six timed transcript passages and a separate self-check', () => {
  assert.equal(sessions.length, films.length);
  for (const section of sessions) {
    const details = [...section.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)];
    const transcript = details.find(m => /<summary>[^<]*transcript/i.test(m[1]));
    assert.ok(transcript);
    const cues = [...transcript[1].matchAll(/<small>(\d:\d\d)<\/small>\s*([^<]+)/g)];
    assert.deepEqual(cues.map(m => m[1]), ['0:00', '0:10', '0:20', '0:30', '0:40', '0:50']);
    assert.ok(cues.every(m => m[2].trim().length > 0));
    assert.ok(details.some(m => m !== transcript && /<summary>[^<]+<\/summary>\s*<p>[^<]+/.test(m[1])));
  }
});

test('all MP4s contain audio and video metadata and complete media data boxes', () => {
  // Structural smoke check for these small MP4s. This does not decode playback.
  for (const name of films) {
    const file = read(name);
    const boxes = new Map();
    for (let i = 0; i < file.length;) {
      const size = file.readUInt32BE(i);
      assert.ok(size >= 8 && i + size <= file.length, 'Bad box in ' + name);
      boxes.set(file.toString('ascii', i + 4, i + 8), file.subarray(i + 8, i + size));
      i += size;
    }
    assert.ok(boxes.has('ftyp') && boxes.has('moov') && boxes.has('mdat'), name);
    assert.ok(boxes.get('mdat').length > 0, name);
    const metadata = boxes.get('moov');
    assert.ok(metadata.includes('vide') && metadata.includes('soun'), name);
  }
});

test('GitHub Pages serves all three sessions at the project root', () => {
  const files = readdirSync(root);
  assert.ok(files.includes('index.html'), 'Missing GitHub Pages homepage');
  assert.ok(files.includes('.nojekyll'), 'Serve the static files unchanged');
  assert.equal(read('index.html').toString(), start, 'Keep both entry points in sync');
  for (const [, url] of start.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const base = 'https://gwb2025.github.io/aqa-magnetic-fields/';
    if (url.startsWith('https://')) continue;
    assert.ok(new URL(url, base).href.startsWith(base), 'Outside project ' + url);
  }
});

test('session navigation reaches every lesson and the self-assessment', () => {
  for (const id of ['session-1', 'session-2', 'session-3', 'test']) {
    assert.equal(start.split('id="' + id + '"').length - 1, 1, 'Missing or duplicate ' + id);
    assert.ok(start.includes('href="#' + id + '"'), 'No shortcut to ' + id);
  }
});

test('each practical links to its own live controls and matching worksheet', () => {
  for (const [i, number] of [10, 11].entries()) {
    const session = sessions[i];
    const destination = 'Magnetic-Fields-Lab.html#pr' + number;
    assert.ok(session.includes('href="' + destination + '"'), destination);
    assert.ok(lab.includes('id="pr' + number + '"'));
    assert.ok(session.includes('href="' + guide + '#page=' + (8 + i) + '"'));
  }
  assert.match(lab, /href="Start-Here\.html(?:#[^"]*)?"/);
  assert.match(lab, /href="Magnetic-Fields-Study-Guide\.pdf#page=8"/);
  assert.match(lab, /href="Magnetic-Fields-Study-Guide\.pdf#page=9"/);
});

test('the guide links to the study site, all three lessons and both experiments', () => {
  const pdf = read(guide).toString('latin1');
  const site = 'https://gwb2025.github.io/aqa-magnetic-fields/';
  const paths = ['', '#session-1', '#session-2', '#session-3',
    'Magnetic-Fields-Lab.html', 'Magnetic-Fields-Lab.html#pr10', 'Magnetic-Fields-Lab.html#pr11'];
  for (const path of paths) {
    assert.ok(pdf.includes('/URI (' + site + path + ')'), 'Missing public route ' + site + path);
  }
});

test('the narrated films have a one-minute timeline and load metadata before media', () => {
  for (const film of films) {
    const data = read(film);
    const header = data.indexOf('mvhd');
    assert.ok(header > 0 && data.indexOf('moov') < data.indexOf('mdat'), film);
    const version = data[header + 4];
    assert.ok(version === 0 || version === 1);
    const timeScale = data.readUInt32BE(header + (version === 1 ? 24 : 16));
    const ticks = version === 1
      ? Number(data.readBigUInt64BE(header + 28)) : data.readUInt32BE(header + 20);
    // The container may include up to a frame of encoder padding.
    assert.ok(Math.abs(ticks / timeScale - 60) < 1 / 15, film);
    assert.ok(data.includes('Frederick Surrey') && data.includes('elevenlabs.io'), film);
  }
});

test('the search coil comparison distinguishes peak from peak-to-peak voltage', () => {
  const session = sessions[1];
  assert.match(session, /normal[^.]*90°/);
  assert.doesNotMatch(session, /Does adding more turns/);
  const peak = 2 * Math.PI * 50 * 1000 * 1e-4 * 50e-6 * Math.cos(Math.PI / 3) * 1000;
  for (const value of [peak.toFixed(3), (2 * peak).toFixed(2)]) {
    assert.ok(session.includes(value + ' mV'), 'Missing reading ' + value);
  }
});
