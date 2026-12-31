'use strict';
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const { parseArgs, readStdin, run } = require('./cli.js');

const args = parseArgs(['--profile','idioma.txt','--stdin','--direction','encode']);
assert.equal(args.stdin, true);
assert.throws(() => parseArgs(['--profile','idioma.txt','--stdin','--text','hola']), /exactamente una fuente/u);
assert.throws(() => parseArgs(['--profile','idioma.txt']), /exactamente una fuente/u);

const originalRead = require('node:fs').readFileSync;
try {
  require('node:fs').readFileSync = (fd) => {
    assert.equal(fd, 0);
    return Buffer.from('\uFEFFhola', 'utf8');
  };
  assert.equal(readStdin(), 'hola');
} finally {
  require('node:fs').readFileSync = originalRead;
}

let out = '';
let err = '';
const stdout = new PassThrough();
const stderr = new PassThrough();
stdout.on('data', chunk => { out += chunk.toString(); });
stderr.on('data', chunk => { err += chunk.toString(); });
const code = run(['--profile','no-existe.txt','--stdin'], {stdout,stderr});
assert.equal(code, 1);
assert.match(err, /no-existe\.txt/u);
console.log('OK: CLI stdin, validación de fuentes y errores.');
