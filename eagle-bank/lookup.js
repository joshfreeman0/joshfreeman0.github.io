(function () {
  var form = document.getElementById('serialForm');
  if (!form) return;
  var input = document.getElementById('serialInput');
  var out = document.getElementById('serialResult');
  var DENOMS = {
    A: [1, '$1'], B: [2, '$2'], C: [5, '$5'], D: [10, '$10'], G: [20, '$20'],
    E: [50, '$50'], F: [100, '$100'], H: [1, '1 cent'], J: [5, '5 cents'],
    K: [10, '10 cents'], L: [25, '25 cents'], M: [50, '50 cents']
  };
  var ledger = null;
  var bills = null;
  var register = null;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function compact(s) {
    return String(s || '').replace(/[\s\-]/g, '').toUpperCase();
  }
  function moneyFromCents(c) {
    c = BigInt(c);
    var d = (c / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return '$' + d + '.' + (c % 100n).toString().padStart(2, '0');
  }
  function parseBus(raw) {
    var s = compact(raw);
    var m = /^FP([A-Z])(\d{8})([A-Z])$/.exec(s);
    if (!m) return { s: s, err: 'A Bank of the United States serial is FP + a letter + 8 digits + a check letter, for example FPA 00000001 C.' };
    var L = m[1], digits = m[2], chk = m[3];
    if (!DENOMS[L]) return { s: s, err: 'Unknown denomination letter "' + L + '".' };
    var sum = 0;
    for (var i = 0; i < digits.length; i++) sum += +digits[i];
    var want = String.fromCharCode(65 + (sum + DENOMS[L][0]) % 26);
    if (chk !== want) return { s: s, err: 'The check letter is wrong. A genuine ' + DENOMS[L][1] + ' note with these digits ends in "' + want + '".' };
    return { s: s, L: L, digits: digits };
  }
  function indexLedger(L) {
    var map = new Map();
    (L.blocks || []).forEach(function (b) {
      (b.entries || []).forEach(function (e) {
        if (e.type === 'issue' && e.serial) {
          map.set(e.serial, {
            serial: e.serial,
            denomination: e.denomination,
            face: e.amount_cents,
            print_run: e.print_run === 'bw' ? 'black-and-white' : (e.print_run || ''),
            series: e.series || 'Run 1',
            status: e.status || 'in circulation',
            holder: e.holder || 'Bearer',
            hasCode: !!e.code_hash,
            block: b.header && b.header.index
          });
        } else if ((e.type === 'claim' || e.type === 'transfer') && e.serial && map.has(e.serial)) {
          map.get(e.serial).holder = e.holder_to || map.get(e.serial).holder;
          if (e.type === 'claim') map.get(e.serial).claimed = true;
        } else if (e.type === 'redeem' && e.serial && map.has(e.serial)) {
          map.get(e.serial).status = 'redeemed';
        }
      });
    });
    return map;
  }
  function show(html, kind) {
    out.className = 'result' + (kind ? ' ' + kind : '');
    out.innerHTML = html;
  }
  function lookupBus(raw) {
    var p = parseBus(raw);
    if (p.err) {
      show('<h3>Not a matching serial</h3><p>' + esc(p.err) + '</p>', 'bad');
      return;
    }
    if (!bills) {
      show('<p>The ledger is still loading. Try again in a moment.</p>');
      return;
    }
    var b = bills.get(p.s);
    if (!b) {
      show('<h3>' + esc(p.s) + ' is not on the ledger</h3><p>The format and check letter are valid for a ' + esc(DENOMS[p.L][1]) + ' note, but this serial has not been issued.</p>', 'bad');
      return;
    }
    var live = '/art/vr/bank/?serial=' + encodeURIComponent(p.s) + '#lookup';
    show(
      '<h3>Found on the Bank of the United States ledger</h3>' +
      '<div class="kv">' +
      '<div>Serial</div><div class="mono">' + esc(b.serial) + '</div>' +
      '<div>Note</div><div>' + esc(b.denomination) + ' (' + esc(moneyFromCents(b.face)) + ')</div>' +
      '<div>Print run</div><div>' + esc(b.series) + ', ' + esc(b.print_run) + '</div>' +
      '<div>Status</div><div>' + esc(b.status) + '</div>' +
      '<div>Holder</div><div>' + esc(b.holder) + '</div>' +
      '<div>Issued in</div><div>Block ' + esc(b.block) + '</div>' +
      '</div>' +
      (b.hasCode ? '<p class="small">This Run 2 bill has a secret verify code. Open the live ledger to check the code. The code itself is never stored on the ledger.</p>' : '<p class="small">This Run 1 bill has no secret code. It is checked by serial number.</p>') +
      '<p><a href="' + live + '">Open this serial on the live ledger</a></p>' +
      '<p class="small">Play money. Not legal tender.</p>',
      'ok'
    );
  }
  function lookupUse(raw) {
    if (!register) {
      show('<p>The Eagle note register is still loading. Try again in a moment.</p>');
      return;
    }
    var s = compact(raw);
    var hit = null;
    (register.entries || []).forEach(function (e) {
      if (compact(e.serial_compact || e.serial) === s) hit = e;
    });
    if (!hit) {
      show('<h3>No USE Eagle note with that serial</h3><p>USE serials look like EA 0000 0201 2. Spaces do not matter.</p>', 'bad');
      return;
    }
    show(
      '<h3>Found on the USE Eagle note register</h3>' +
      '<div class="kv">' +
      '<div>Serial</div><div class="mono">' + esc(hit.serial) + '</div>' +
      '<div>Denomination</div><div>' + esc(hit.denomination) + ' (' + esc(hit.value_eagles) + ' Eagle)</div>' +
      '<div>Dollar value</div><div>' + esc(hit.usd_equiv) + '</div>' +
      '<div>Print run</div><div>' + esc(hit.print_run) + '</div>' +
      '<div>Status</div><div>' + esc(hit.status) + '</div>' +
      '<div>Holder</div><div>' + esc(hit.holder) + '</div>' +
      '</div>' +
      '<p class="small">Specimen money. Not legal tender. 1 Eagle = US$10.</p>',
      'ok'
    );
  }
  function lookup(raw) {
    var s = compact(raw);
    if (!s) {
      show('<p>Type a serial number from a Bank of the United States note or a USE Eagle note.</p>');
      return;
    }
    if (s.indexOf('FP') === 0) lookupBus(s);
    else lookupUse(s);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    lookup(input.value);
  });

  Promise.all([
    fetch('/art/vr/bank/ledger.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('ledger'); return r.json(); }),
    fetch('/eagle-bank/eagle-register.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('register'); return r.json(); })
  ]).then(function (pair) {
    ledger = pair[0];
    bills = indexLedger(ledger);
    register = pair[1];
    var q = new URLSearchParams(location.search).get('serial');
    if (q) {
      input.value = q;
      lookup(q);
    }
  }).catch(function () {
    show('<p>The ledger files could not be loaded. You can still open the live ledger.</p>', 'bad');
  });
})();
