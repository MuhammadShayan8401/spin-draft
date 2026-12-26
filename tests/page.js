/* The page as one string: the HTML followed by its stylesheet and scripts, in load order. */
const fs = require('node:fs');
const path = require('node:path');
const PUB = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const assets = [...html.matchAll(/(?:<script src|<link rel="stylesheet" href)="\/([^"]+)"/g)].map((m) => m[1]);
module.exports = [html, ...assets.map((f) => fs.readFileSync(path.join(PUB, f), 'utf8'))].join('\n');
