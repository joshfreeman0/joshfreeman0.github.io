(function () {
  'use strict';

  var YEARS = ['2 or less','Over 2','Over 3','Over 4','Over 6','Over 8','Over 10','Over 12','Over 14','Over 16','Over 18','Over 20','Over 22','Over 24','Over 26','Over 28','Over 30','Over 32','Over 34','Over 36','Over 38','Over 40'];

  var PAY = {
    enlisted: {
      label: 'Enlisted',
      grades: ['E-9','E-8','E-7','E-6','E-5','E-4','E-3','E-2','E-1'],
      rows: {
        'E-9': [null,null,null,null,null,null,6910.20,7066.50,7263.60,7496.10,7730.70,8105.10,8423.10,8756.70,9267.90,9267.90,9730.20,9730.20,10217.40,10217.40,10729.20,10729.20],
        'E-8': [null,null,null,null,null,5656.50,5907.00,6061.80,6247.20,6448.20,6811.20,6995.40,7308.30,7481.70,7908.90,7908.90,8067.30,8067.30,8067.30,8067.30,8067.30,8067.30],
        'E-7': [3932.10,4291.50,4456.20,4673.10,4843.80,5135.70,5300.40,5591.70,5835.00,6000.90,6177.30,6245.70,6475.20,6598.20,7067.40,7067.40,7067.40,7067.40,7067.40,7067.40,7067.40,7067.40],
        'E-6': [3401.10,3743.10,3908.10,4068.90,4235.70,4612.80,4759.50,5043.30,5130.30,5193.60,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70,5267.70],
        'E-5': [3342.90,3598.20,3775.80,3946.80,4110.00,4299.90,4395.30,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70,4421.70],
        'E-4': [3142.20,3303.00,3482.40,3658.50,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40,3815.40],
        'E-3': [2836.80,3015.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00,3198.00],
        'E-2': [2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90,2697.90],
        'E-1': [2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20,2407.20]
      }
    },
    warrant: {
      label: 'Warrant officer',
      grades: ['W-5','W-4','W-3','W-2','W-1'],
      rows: {
        'W-5': [null,null,null,null,null,null,null,null,null,null,null,10169.70,10685.70,11070.30,11495.10,11495.10,12070.80,12070.80,12673.50,12673.50,13308.30,13308.30],
        'W-4': [5719.80,6152.10,6328.50,6502.20,6801.90,7098.00,7398.00,7848.30,8243.70,8619.90,8928.60,9228.90,9669.60,10032.00,10445.40,10445.40,10653.60,10653.60,10653.60,10653.60,10653.60,10653.60],
        'W-3': [5223.30,5440.50,5664.30,5736.90,5970.90,6431.10,6910.50,7136.40,7397.70,7665.90,8150.40,8476.50,8671.80,8879.70,9162.60,9162.60,9162.60,9162.60,9162.60,9162.60,9162.60,9162.60],
        'W-2': [4621.80,5058.90,5193.30,5286.00,5585.40,6051.00,6282.60,6509.40,6787.50,7005.00,7201.50,7437.00,7591.50,7714.20,7714.20,7714.20,7714.20,7714.20,7714.20,7714.20,7714.20,7714.20],
        'W-1': [4056.60,4493.70,4611.00,4859.10,5152.20,5584.20,5786.10,6069.30,6346.50,6564.90,6766.20,7010.10,7010.10,7010.10,7010.10,7010.10,7010.10,7010.10,7010.10,7010.10,7010.10,7010.10]
      }
    },
    officer: {
      label: 'Commissioned officer',
      grades: ['O-10','O-9','O-8','O-7','O-6','O-5','O-4','O-3','O-2','O-1'],
      rows: {
        'O-10': [null,null,null,null,null,null,null,null,null,null,null,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90],
        'O-9': [null,null,null,null,null,null,null,null,null,null,null,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90],
        'O-8': [13888.50,14343.90,14645.40,14729.40,15106.50,15735.30,15882.00,16479.60,16651.80,17166.60,17911.80,18598.20,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90,18999.90],
        'O-7': [11540.10,12076.20,12324.30,12522.00,12878.70,13231.80,13639.20,14045.70,14454.30,15735.30,16817.70,16817.70,16817.70,16817.70,16904.40,16904.40,17242.20,17242.20,17242.20,17242.20,17242.20,17242.20],
        'O-6': [8751.30,9613.80,10245.00,10245.00,10284.30,10725.00,10783.50,10783.50,11396.40,12479.70,13115.40,13751.10,14112.90,14479.20,15188.70,15188.70,15408.30,15408.30,15408.30,15408.30,15408.30,15408.30],
        'O-5': [7295.40,8218.20,8787.00,8894.10,9249.60,9461.40,9928.50,10271.70,10715.10,11391.30,11713.80,12032.70,12394.80,12394.80,12394.80,12394.80,12394.80,12394.80,12394.80,12394.80,12394.80,12394.80],
        'O-4': [6294.60,7286.40,7773.60,7881.00,8332.20,8816.40,9420.00,9888.30,10214.40,10401.60,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90,10509.90],
        'O-3': [5534.10,6273.90,6770.40,7382.70,7737.00,8125.50,8375.70,8788.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20,9004.20],
        'O-2': [4782.00,5446.20,6272.40,6484.50,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70,6617.70],
        'O-1': [4150.20,4320.00,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40,5222.40]
      }
    },
    prior: {
      label: 'O-1E to O-3E',
      grades: ['O-3E','O-2E','O-1E'],
      rows: {
        'O-3E': [null,null,null,7382.70,7737.00,8125.50,8375.70,8788.20,9137.10,9336.90,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60],
        'O-2E': [null,null,null,6484.50,6617.70,6828.00,7183.80,7458.90,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50],
        'O-1E': [null,null,null,5222.40,5576.70,5783.10,5993.70,6200.70,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50]
      }
    }
  };

  var RANKS = {
    enlisted: [
      ['E-1','Private','Private','Seaman Recruit','Airman Basic','Specialist 1','Seaman Recruit'],
      ['E-2','Private (PV2)','Private First Class','Seaman Apprentice','Airman','Specialist 2','Seaman Apprentice'],
      ['E-3','Private First Class','Lance Corporal','Seaman','Airman First Class','Specialist 3','Seaman'],
      ['E-4','Corporal / Specialist','Corporal','Petty Officer Third Class','Senior Airman','Specialist 4','Petty Officer Third Class'],
      ['E-5','Sergeant','Sergeant','Petty Officer Second Class','Staff Sergeant','Sergeant','Petty Officer Second Class'],
      ['E-6','Staff Sergeant','Staff Sergeant','Petty Officer First Class','Technical Sergeant','Technical Sergeant','Petty Officer First Class'],
      ['E-7','Sergeant First Class','Gunnery Sergeant','Chief Petty Officer','Master Sergeant / First Sergeant','Master Sergeant','Chief Petty Officer'],
      ['E-8','Master Sergeant / First Sergeant','Master Sergeant / First Sergeant','Senior Chief Petty Officer','Senior Master Sergeant / First Sergeant','Senior Master Sergeant','Senior Chief Petty Officer'],
      ['E-9','Sergeant Major / Command Sergeant Major','Master Gunnery Sergeant / Sergeant Major','Master Chief Petty Officer','Chief Master Sergeant / Command Chief','Chief Master Sergeant','Master Chief Petty Officer']
    ],
    warrant: [
      ['W-1','Warrant Officer 1','Warrant Officer 1','Warrant Officer 1','Not used','Not used','Not used'],
      ['W-2','Chief Warrant Officer 2','Chief Warrant Officer 2','Chief Warrant Officer 2','Not used','Not used','Chief Warrant Officer 2'],
      ['W-3','Chief Warrant Officer 3','Chief Warrant Officer 3','Chief Warrant Officer 3','Not used','Not used','Chief Warrant Officer 3'],
      ['W-4','Chief Warrant Officer 4','Chief Warrant Officer 4','Chief Warrant Officer 4','Not used','Not used','Chief Warrant Officer 4'],
      ['W-5','Chief Warrant Officer 5','Chief Warrant Officer 5','Chief Warrant Officer 5','Not used','Not used','Not used']
    ],
    officer: [
      ['O-1','Second Lieutenant','Second Lieutenant','Ensign','Second Lieutenant','Second Lieutenant','Ensign'],
      ['O-2','First Lieutenant','First Lieutenant','Lieutenant Junior Grade','First Lieutenant','First Lieutenant','Lieutenant Junior Grade'],
      ['O-3','Captain','Captain','Lieutenant','Captain','Captain','Lieutenant'],
      ['O-4','Major','Major','Lieutenant Commander','Major','Major','Lieutenant Commander'],
      ['O-5','Lieutenant Colonel','Lieutenant Colonel','Commander','Lieutenant Colonel','Lieutenant Colonel','Commander'],
      ['O-6','Colonel','Colonel','Captain','Colonel','Colonel','Captain'],
      ['O-7','Brigadier General','Brigadier General','Rear Admiral (lower half)','Brigadier General','Brigadier General','Rear Admiral (lower half)'],
      ['O-8','Major General','Major General','Rear Admiral','Major General','Major General','Rear Admiral'],
      ['O-9','Lieutenant General','Lieutenant General','Vice Admiral','Lieutenant General','Lieutenant General','Vice Admiral'],
      ['O-10','General','General','Admiral','General','General','Admiral']
    ]
  };

  var BRANCHES = [
    { id: 'all', label: 'All six branches' },
    { id: 'army', label: 'Army', col: 1 },
    { id: 'usmc', label: 'Marine Corps', col: 2 },
    { id: 'navy', label: 'Navy', col: 3 },
    { id: 'usaf', label: 'Air Force', col: 4 },
    { id: 'ussf', label: 'Space Force', col: 5 },
    { id: 'uscg', label: 'Coast Guard', col: 6 }
  ];

  function money(n) {
    if (n == null) return '—';
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fillYears(sel) {
    YEARS.forEach(function (y, i) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = y;
      if (i === 0) o.selected = true;
      sel.appendChild(o);
    });
  }

  var CADET_PAY = 1452.90;

  function enlistedPay(grade, yi) {
    return PAY.enlisted.rows[grade][yi];
  }

  function trainingRows(cat, yi) {
    var e5 = enlistedPay('E-5', yi);
    var e3 = enlistedPay('E-3', yi);
    if (cat === 'academy') {
      return {
        col1: 'Status',
        col2: 'Monthly amount',
        caption: 'Academy cadet and midshipman pay. The $1,452.90 rate is effective January 1, 2026, and does not change with years of service. Merchant Marine Academy figures are labeled separately.',
        rows: [
          ['West Point, cadet pay', money(CADET_PAY)],
          ['Naval Academy, midshipman pay', money(CADET_PAY)],
          ['Air Force Academy, cadet pay', money(CADET_PAY)],
          ['Coast Guard Academy, cadet pay', money(CADET_PAY)],
          ['Prep school, civilian entry, student pay', money(CADET_PAY)],
          ['Merchant Marine Academy, on campus', 'No monthly pay'],
          ['Merchant Marine Academy, sea-term wages', money(CADET_PAY)]
        ]
      };
    }
    if (cat === 'ocs') {
      return {
        col1: 'Program',
        col2: 'Monthly basic pay',
        caption: 'Officer candidate and training-school basic pay, ' + YEARS[yi] + ' years of service. Amounts are the DFAS enlisted rates effective January 1, 2026. A candidate already above the listed grade keeps the higher enlisted rate.',
        rows: [
          ['Army OCS, at least E-5', money(e5)],
          ['Navy OCS, at least E-5', money(e5)],
          ['Marine OCC or PLC at OCS, at least E-5', money(e5)],
          ['Air Force and Space Force OTS, at least E-5', money(e5)],
          ['Coast Guard OCS, E-5 if reporting at E-4 or below', money(e5)],
          ['Army Warrant Officer Candidate School, at least E-5', money(e5)],
          ['Coast Guard CSPI in college, E-3', money(e3)]
        ]
      };
    }
    return {
      col1: 'Program',
      col2: 'Amount',
      caption: 'ROTC school-year amounts are monthly subsistence stipends, not basic pay. Summer training of at least four weeks uses the cadet rate effective January 1, 2026. Stipends do not change with years of service.',
      rows: [
        ['Army ROTC, monthly stipend', '$420.00'],
        ['Army ROTC, yearly book allowance', '$1,200.00'],
        ['Navy or Marine ROTC scholarship, freshman stipend', '$250.00'],
        ['Navy or Marine ROTC scholarship, sophomore stipend', '$300.00'],
        ['Navy or Marine ROTC scholarship, junior stipend', '$350.00'],
        ['Navy or Marine ROTC scholarship, senior stipend', '$400.00'],
        ['Navy ROTC, yearly textbook stipend', '$750.00'],
        ['Navy ROTC advanced standing, junior stipend', '$350.00'],
        ['Navy ROTC advanced standing, senior stipend', '$400.00'],
        ['Air Force or Space Force ROTC scholarship, freshman stipend', '$300.00'],
        ['Air Force or Space Force ROTC scholarship, sophomore stipend', '$350.00'],
        ['Air Force or Space Force ROTC scholarship, junior stipend', '$450.00'],
        ['Air Force or Space Force ROTC scholarship, senior stipend', '$500.00'],
        ['Air Force ROTC, yearly textbook allowance', '$900.00'],
        ['Marine PLC in college, after first OCS session', 'Not confirmed'],
        ['ROTC summer training, cadet pay', money(CADET_PAY)]
      ]
    };
  }

  function setNotes(cat) {
    ['payNotes', 'academyNotes', 'ocsNotes', 'rotcNotes'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var show = (id === 'payNotes' && PAY[cat]) || id === cat + 'Notes';
      el.hidden = !show;
    });
  }

  function setYearsControl(usesYears) {
    var wrap = document.getElementById('payYearsWrap');
    var sel = document.getElementById('payYears');
    wrap.hidden = !usesYears;
    sel.disabled = !usesYears;
  }

  function renderPay() {
    var cat = document.getElementById('payCat').value;
    var yi = parseInt(document.getElementById('payYears').value, 10);
    var cards = document.getElementById('payCards');
    var body = document.getElementById('payBody');
    var col1 = document.getElementById('payCol1');
    var col2 = document.getElementById('payCol2');
    cards.innerHTML = '';
    body.innerHTML = '';
    setNotes(cat);
    if (PAY[cat]) {
      setYearsControl(true);
      col1.textContent = 'Pay grade';
      col2.textContent = 'Monthly basic pay';
      var data = PAY[cat];
      data.grades.forEach(function (g) {
        var val = data.rows[g][yi];
        var card = document.createElement('div');
        card.className = 'pay-card';
        card.innerHTML = '<b>' + g + '</b><span>' + money(val) + '</span>';
        cards.appendChild(card);
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + g + '</td><td class="num">' + money(val) + '</td>';
        body.appendChild(tr);
      });
      document.getElementById('payCaption').textContent = data.label + ' monthly basic pay, ' + YEARS[yi] + ' years of service. Figures from the DFAS table effective January 1, 2026.';
      return;
    }
    var usesYears = cat === 'ocs';
    setYearsControl(usesYears);
    var view = trainingRows(cat, yi);
    col1.textContent = view.col1;
    col2.textContent = view.col2;
    view.rows.forEach(function (r) {
      var card = document.createElement('div');
      card.className = 'pay-card';
      card.innerHTML = '<b>' + r[0] + '</b><span>' + r[1] + '</span>';
      cards.appendChild(card);
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + r[0] + '</td><td class="num">' + r[1] + '</td>';
      body.appendChild(tr);
    });
    document.getElementById('payCaption').textContent = view.caption;
  }

  function renderRanks() {
    var kind = document.getElementById('rankKind').value;
    var branch = document.getElementById('rankBranch').value;
    var rows = RANKS[kind];
    var head = document.getElementById('rankHead');
    var body = document.getElementById('rankBody');
    var cards = document.getElementById('rankCards');
    var cols = BRANCHES.filter(function (b) { return b.col; });
    if (branch !== 'all') cols = cols.filter(function (b) { return b.id === branch; });
    head.innerHTML = '<tr><th>Pay grade</th>' + cols.map(function (b) { return '<th>' + b.label + '</th>'; }).join('') + '</tr>';
    body.innerHTML = '';
    cards.innerHTML = '';
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + r[0] + '</td>' + cols.map(function (b) {
        var t = r[b.col];
        return '<td' + (t === 'Not used' ? ' class="na"' : '') + '>' + t + '</td>';
      }).join('');
      body.appendChild(tr);
      var card = document.createElement('div');
      card.className = 'branch-card';
      card.innerHTML = '<h3>' + r[0] + '</h3>' + cols.map(function (b) {
        return '<p><strong>' + b.label + '.</strong> ' + r[b.col] + '</p>';
      }).join('');
      cards.appendChild(card);
    });
  }

  function init() {
    var years = document.getElementById('payYears');
    if (!years) return;
    fillYears(years);
    document.getElementById('payCat').addEventListener('change', renderPay);
    years.addEventListener('change', renderPay);
    document.getElementById('rankKind').addEventListener('change', renderRanks);
    document.getElementById('rankBranch').addEventListener('change', renderRanks);
    renderPay();
    renderRanks();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
