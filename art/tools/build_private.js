#!/usr/bin/env node
/* Build the owner-only bundle for the web world: concatenates every *.js in the private source folder (sorted by name),
   encrypts it with AES-256-GCM and writes only the ciphertext to vr-staging/fx/private.enc (or OUT).
   Key = PBKDF2-SHA-256(normalised owner passphrase, salt, iter) - the same normalisation the owner pass uses.
   The source folder and the passphrase stay OUTSIDE the repo and are never printed.

   Env (all optional):
     PRIV_SRC   private source folder             (default /workspace/vr-secrets/private-src)
     PRIV_CONF  salt/iterations kept with secrets (default /workspace/vr-secrets/private-enc.json; created on first run)
     PASS_FILE  file holding the owner passphrase (default /workspace/fp-upgrade/PASSPHRASE.txt)
     OUT        output                            (default <repo>/art/vr-staging/fx/private.enc)
   Binary assets (e.g. avatar .glb) in <PRIV_SRC>/assets are encrypted one by one with the same key to fx/priv/<keyed-hash>.bin
   (12-byte IV + ciphertext + tag); the bundle gets window.FP_PRIV_ASSETS = {fileName: url} and fppriv.js serves them as blob URLs.
   Unchanged assets are not re-encrypted (sha256 cache in PRIV_CONF), so git only sees real changes.
   Usage: node tools/build_private.js            then bump ?v= of fx/private.enc in fx/fppriv.js and commit private.enc + fx/priv/ only. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const SRC = process.env.PRIV_SRC || '/workspace/vr-secrets/private-src';
const CONF = process.env.PRIV_CONF || '/workspace/vr-secrets/private-enc.json';
const PASS_FILE = process.env.PASS_FILE || '/workspace/fp-upgrade/PASSPHRASE.txt';
const OUT = process.env.OUT || path.join(ROOT, 'vr-staging', 'fx', 'private.enc');
const OWNER = path.join(ROOT, 'vr-staging', 'fx', 'fpowner.js');   // its SALT/HASH/ITER check that the passphrase file is the right one

if (path.resolve(SRC).startsWith(ROOT + path.sep)) { console.error('Refusing: the private source folder must be outside the repo.'); process.exit(1); }
const norm = s => String(s || '').replace(/[\u2018\u2019\u201A\u201B]/g, "'").replace(/[\u201C\u201D\u201E]/g, '"').replace(/[\u00A0\u202F\u2007\u2009\u200A\s]+/g, ' ').trim().toLowerCase();
function readPass() {
  const line = (fs.readFileSync(PASS_FILE, 'utf8').split(/\r?\n/)[0] || '');
  return norm(line.indexOf(':') >= 0 ? line.slice(line.indexOf(':') + 1) : line);
}
const pass = readPass(); if (!pass) { console.error('Passphrase file is empty.'); process.exit(1); }
try {   // same check the browser does, so a wrong file fails here instead of locking the owner out
  const o = fs.readFileSync(OWNER, 'utf8'), g = k => (o.match(new RegExp('const ' + k + " = '?([0-9a-f]+)'?;")) || [])[1];
  const salt = g('SALT'), hash = g('HASH'), iter = +g('ITER');
  if (salt && hash && iter && crypto.pbkdf2Sync(pass, Buffer.from(salt, 'hex'), iter, 32, 'sha256').toString('hex') !== hash) { console.error('Passphrase file does not match the owner pass hash in fpowner.js. Not building.'); process.exit(1); }
} catch (e) { console.warn('(owner pass check skipped: ' + e.message + ')'); }

let conf; try { conf = JSON.parse(fs.readFileSync(CONF, 'utf8')); } catch (e) { conf = null; }
if (!conf || !conf.salt) { conf = {salt: crypto.randomBytes(16).toString('hex'), iter: 310000}; fs.writeFileSync(CONF, JSON.stringify(conf), {mode: 0o600}); }
const files = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort();
if (!files.length) { console.error('No .js files in the private source folder.'); process.exit(1); }
const key = crypto.pbkdf2Sync(pass, Buffer.from(conf.salt, 'hex'), conf.iter, 32, 'sha256');
/* encrypted binary assets */
const ADIR = path.join(SRC, 'assets'), ODIR = path.join(path.dirname(OUT), 'priv'), URLDIR = '/art/' + path.relative(ROOT, ODIR).split(path.sep).join('/') + '/';
const amap = {}; conf.assets = conf.assets || {}; let aNew = 0;
if (fs.existsSync(ADIR)) {
  fs.mkdirSync(ODIR, {recursive: true});
  const names = fs.readdirSync(ADIR).filter(f => fs.statSync(path.join(ADIR, f)).isFile()).sort();
  for (const f of names) {
    const buf = fs.readFileSync(path.join(ADIR, f)), sha = crypto.createHash('sha256').update(buf).digest('hex');
    const id = crypto.createHmac('sha256', key).update('asset:' + f).digest('hex').slice(0, 20), out = path.join(ODIR, id + '.bin');
    if (!(conf.assets[f] && conf.assets[f].sha === sha && conf.assets[f].id === id && fs.existsSync(out))) {
      const aiv = crypto.randomBytes(12), ac = crypto.createCipheriv('aes-256-gcm', key, aiv);
      fs.writeFileSync(out, Buffer.concat([aiv, ac.update(buf), ac.final(), ac.getAuthTag()])); conf.assets[f] = {sha, id}; aNew++;
    }
    amap[f] = URLDIR + id + '.bin?v=' + sha.slice(0, 8);
  }
  for (const f of Object.keys(conf.assets)) if (!amap[f]) delete conf.assets[f];
  const keep = new Set(Object.values(conf.assets).map(a => a.id + '.bin'));
  fs.readdirSync(ODIR).forEach(f => { if (f.endsWith('.bin') && !keep.has(f)) fs.unlinkSync(path.join(ODIR, f)); });
  fs.writeFileSync(CONF, JSON.stringify(conf), {mode: 0o600});
}
const bundle = files.map(f => '/* ' + f + ' */\n' + fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n;\n') + '\n;window.FP_PRIV_ASSETS = ' + JSON.stringify(amap) + ';\n';
const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([c.update(bundle, 'utf8'), c.final(), c.getAuthTag()]);   // WebCrypto expects the tag appended
const d = crypto.createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(ct.subarray(ct.length - 16));
if (Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]).toString('utf8') !== bundle) { console.error('Round-trip check failed.'); process.exit(1); }
fs.writeFileSync(OUT, JSON.stringify({v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iter: conf.iter, salt: conf.salt, iv: iv.toString('hex'), ct: ct.toString('base64')}));
console.log('wrote ' + path.relative(ROOT, OUT) + ': ' + files.length + ' files, ' + bundle.length + ' bytes plaintext, ' + ct.length + ' bytes ciphertext; ' + Object.keys(amap).length + ' assets (' + aNew + ' re-encrypted)');
