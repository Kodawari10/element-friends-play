#!/usr/bin/env node
/* Copy the playable PWA into dist/ (the files the service worker caches).
   Does not touch the element-friends-play repo. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const files = [...sw.matchAll(/'\.\/([^']+)'/g)].map(m => m[1]).filter(Boolean);
if (!files.includes('sw.js')) files.push('sw.js');
if (!files.length) { console.error('build-play: no files listed in sw.js'); process.exit(1); }
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const rel of files) {
  const from = path.join(root, rel);
  if (!fs.existsSync(from) || !fs.statSync(from).isFile()) {
    console.error('build-play: missing ' + rel);
    process.exit(1);
  }
  const to = path.join(dist, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
const index = path.join(dist, 'index.html');
if (!fs.existsSync(index)) { console.error('build-play: dist/index.html was not written'); process.exit(1); }
console.log('build-play: wrote dist/ (' + files.length + ' files)');
