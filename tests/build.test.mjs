import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildHTML, pageSource } from '../build.mjs';

const built = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('index.html is up to date with src/ (run "npm run build")', () => {
  assert.equal(built, buildHTML());
});

test('index.html is self-contained', () => {
  assert.doesNotMatch(built, /<script[^>]+src=/i, 'no external scripts');
  assert.doesNotMatch(built, /<link[^>]+stylesheet/i, 'no external stylesheets');
  assert.doesNotMatch(built, /@import/i, 'no CSS imports');
  assert.doesNotMatch(built, /\bfetch\(|XMLHttpRequest|importScripts/, 'no network requests');
  const urls = built.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  assert.deepEqual(urls.filter((u) => !u.startsWith('http://www.w3.org/')), [], 'no outside URLs');
});

test('the page script parses', () => {
  const m = built.match(/<script>\n([\s\S]*?)<\/script>/);
  assert.ok(m, 'inline script found');
  assert.doesNotThrow(() => new Function(m[1]));
  assert.ok(m[1].includes(pageSource().split('\n')[1].trim()), 'contains the source');
});

test('every element the script looks up exists in the markup', () => {
  const ids = new Set([...built.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const used = new Set([...pageSource().matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]));
  const missing = [...used].filter((id) => !ids.has(id));
  assert.deepEqual(missing, []);
  assert.ok(used.size > 20);
});

test('no duplicate ids', () => {
  const ids = [...built.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});
