(function () {
  'use strict';

  var YEARS = ['2 or less','Over 2','Over 3','Over 4','Over 6','Over 8','Over 10','Over 12','Over 14','Over 16','Over 18','Over 20','Over 22','Over 24','Over 26','Over 28','Over 30','Over 32','Over 34','Over 36','Over 38','Over 40'];
  var STEPS10 = ['Step 1','Step 2','Step 3','Step 4','Step 5','Step 6','Step 7','Step 8','Step 9','Step 10'];
  var STEPS14 = STEPS10.concat(['Step 11','Step 12','Step 13','Step 14']);

  var OFFICER = {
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
  };
  var PRIOR = {
    'O-3E': [null,null,null,7382.70,7737.00,8125.50,8375.70,8788.20,9137.10,9336.90,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60,9609.60],
    'O-2E': [null,null,null,6484.50,6617.70,6828.00,7183.80,7458.90,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50,7663.50],
    'O-1E': [null,null,null,5222.40,5576.70,5783.10,5993.70,6200.70,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50,6484.50]
  };

  var GS = {
    15: [126384,130597,134810,139023,143236,147449,151662,155875,160088,164301],
    14: [107446,111028,114610,118192,121774,125356,128938,132520,136102,139684],
    13: [90925,93956,96987,100018,103049,106080,109111,112142,115173,118204],
    12: [76463,79012,81561,84110,86659,89208,91757,94306,96855,99404],
    11: [63795,65922,68049,70176,72303,74430,76557,78684,80811,82938],
    10: [58064,59999,61934,63869,65804,67739,69674,71609,73544,75479],
    9: [52727,54485,56243,58001,59759,61517,63275,65033,66791,68549],
    8: [47738,49329,50920,52511,54102,55693,57284,58875,60466,62057],
    7: [43106,44543,45980,47417,48854,50291,51728,53165,54602,56039],
    6: [38791,40084,41377,42670,43963,45256,46549,47842,49135,50428],
    5: [34799,35959,37119,38279,39439,40599,41759,42919,44079,45239],
    4: [31103,32140,33177,34214,35251,36288,37325,38362,39399,40436],
    3: [27708,28632,29556,30480,31404,32328,33252,34176,35100,36024],
    2: [25393,25997,26839,27550,27858,28677,29496,30315,31134,31953],
    1: [22584,23341,24092,24840,25589,26028,26771,27519,27550,28248]
  };

  var GL = {
    10: [59999,61934,63869,65804,67739,69674,71609,73544,75479,77414],
    9: [54485,56243,58001,59759,61517,63275,65033,66791,68549,70307],
    8: [50920,52511,54102,55693,57284,58875,60466,62057,63648,65239],
    7: [48854,50291,51728,53165,54602,56039,57476,58913,60350,61787],
    6: [45256,46549,47842,49135,50428,51721,53014,54307,55600,56893],
    5: [42919,44079,45239,46399,47559,48719,49879,51039,52199,53359],
    4: [37325,38362,39399,40436,41473,42510,43547,44584,45621,46658],
    3: [33252,34176,35100,36024,36948,37872,38796,39720,40644,41568]
  };

  var FS = {
    1: [126384,130176,134081,138103,142246,146514,150909,155436,160099,164301,164301,164301,164301,164301],
    2: [102409,105481,108646,111905,115262,118720,122282,125950,129729,133621,137629,141758,146011,150391],
    3: [82982,85471,88036,90677,93397,96199,99085,102057,105119,108273,111521,114866,118312,121862],
    4: [67240,69257,71335,73475,75679,77950,80288,82697,85178,87733,90365,93076,95868,98744],
    5: [54485,56120,57803,59537,61323,63163,65058,67010,69020,71091,73223,75420,77683,80013],
    6: [48708,50169,51674,53225,54821,56466,58160,59905,61702,63553,65459,67423,69446,71529],
    7: [43543,44849,46195,47581,49008,50478,51993,53552,55159,56814,58518,60274,62082,63944],
    8: [38926,40094,41297,42535,43812,45126,46480,47874,49310,50790,52313,53883,55499,57164],
    9: [34799,35843,36918,38026,39167,40342,41552,42798,44082,45405,46767,48170,49615,51104]
  };

  var GROUPS = {
    uniformed: [
      { id: 'phs', label: 'Public Health Service', control: 'years' },
      { id: 'noaa', label: 'NOAA Corps', control: 'years' },
      { id: 'prior', label: 'Prior enlisted officers', control: 'years' }
    ],
    civilian: [
      { id: 'gs', label: 'General Schedule GS-1 to GS-15', control: 'step10' }
    ],
    intel: [
      { id: 'cia', label: 'CIA', control: 'step10' },
      { id: 'ssa', label: 'Secret Service agents', control: 'step10' },
      { id: 'ud', label: 'Uniformed Division', control: 'none' }
    ],
    other: [
      { id: 'ses', label: 'Senior Executive Service', control: 'none' },
      { id: 'ex', label: 'Executive Schedule', control: 'none' },
      { id: 'slst', label: 'Senior Level / Scientific', control: 'none' },
      { id: 'fs', label: 'Foreign Service', control: 'step14' },
      { id: 'gl', label: 'Law enforcement GL-3 to GL-10', control: 'step10' },
      { id: 'fws', label: 'Federal Wage System', control: 'none' },
      { id: 'elected', label: 'Elected officials and judges', control: 'none' }
    ]
  };

  var NOTES = {
    phs: '<ul><li>The U.S. Public Health Service Commissioned Corps is a uniformed service and is not one of the six armed forces. 37 U.S.C. § 201 assigns its officers to pay grades O-1 through O-10. The dollar figures are the DFAS commissioned-officer basic-pay table effective January 1, 2026.</li><li>PHS rank titles differ from Army titles. O-1 is junior assistant grade, O-2 assistant grade, O-3 senior assistant grade, O-4 full grade, O-5 senior grade, and O-6 director grade. Housing and subsistence allowances can sit on top of basic pay.</li></ul>',
    noaa: '<ul><li>The NOAA Commissioned Officer Corps is a uniformed service and is not one of the six armed forces. NOAA says its officers are paid on a military pay scale by rank and time in service. The dollar figures are the DFAS commissioned-officer basic-pay table effective January 1, 2026.</li><li>NOAA uses Navy-style titles: ensign, lieutenant junior grade, lieutenant, lieutenant commander, commander, and captain. More than four years of creditable enlisted service can qualify an officer for the O-1E to O-3E table.</li></ul>',
    prior: '<ul><li>NOAA’s officer FAQ says more than four years of creditable service qualifies for O-1E pay. The same DFAS prior-enlisted officer table is shown here. Effective January 1, 2026.</li></ul>',
    gs: '<ul><li>These are OPM base General Schedule annual rates, Salary Table 2026-GS, incorporating the 1 percent increase effective January 2026. Locality pay is added on top of this base table and depends on the duty station. This page does not reprint every locality table.</li><li>The monthly figure is the annual base rate divided by 12, shown so it can be compared with monthly military basic pay.</li></ul>',
    cia: '<ul><li>CIA careers pages describe competitive salaries and federal benefits. They do not publish a standalone CIA pay table. Current CIA announcements on the intelligence-careers USAJOBS site list General Schedule grades, such as GS-8 to GS-15, and a salary range for that announcement.</li><li>The lookup below is the OPM 2026 base General Schedule table, the scale those announcements name. CIA positions are in the excepted service. Locality pay for the Washington, D.C. area is commonly added. Check the specific CIA announcement for the grade and salary range of that job.</li></ul>',
    ssa: '<ul><li>Secret Service special agents are criminal investigators. The agency’s qualifications page says applicants qualify at GL-7, GL-9, or GS-11, depending on education and experience. The starting-salary figures printed on that page do not match the 2026 OPM tables and do not state an effective date, so this page uses the OPM tables instead.</li><li>GL-3 through GL-10 use the OPM 2026 law-enforcement special base rates. GS-11 through GS-15 use the OPM 2026 General Schedule base rates. Locality pay or a law-enforcement special rate is added by duty station.</li><li>The Secret Service benefits page says special agents may receive Law Enforcement Availability Pay of up to an additional 25 percent of annual base pay. LEAP is not included in the figures below.</li></ul>',
    ud: '<ul><li>Uniformed Division officers are paid under 5 U.S.C. § 10203, a separate schedule by rank and step. The dollar amounts printed in that statute are the original schedule. The statute requires those rates to be adjusted when General Schedule rates rise. Locality pay can apply, with a statutory cap.</li><li>The Secret Service qualifications page says a new officer qualifies for the LE-01 grade and lists a starting salary of $73,502. That page does not state an effective date, so this page does not treat $73,502 as a verified 2026 table rate.</li><li>OPM approved 2026 special rates for Uniformed Division officers, effective January 11, 2026, and said the agency that administers the pay system is the source for the new special-rate schedule. A complete 2026 Uniformed Division step table was not published on secretservice.gov in the sources checked for this page, so the step-by-step dollars are left out.</li><li>Uniformed Division overtime is paid at time and one-half, or as compensatory time. Uniformed Division officers do not receive the special-agent LEAP described above.</li></ul>',
    ses: '<ul><li>OPM Salary Table 2026-ES, effective January 2026: Senior Executive Service basic pay ranges from $151,661 to $228,000 at agencies with a certified SES performance-appraisal system, and from $151,661 to $209,600 at agencies without one. SES members do not receive locality pay.</li></ul>',
    ex: '<ul><li>OPM Salary Table 2026-EX, effective January 2026. Executive Schedule officials do not receive locality pay. OPM notes that a freeze on payable rates for the Vice President and certain senior political appointees continued through January 30, 2026, under the Continuing Appropriations Act, 2026.</li></ul>',
    slst: '<ul><li>OPM Salary Table 2026-SL/ST, effective January 2026: basic pay ranges from $151,661 to $228,000 with a certified appraisal system, and from $151,661 to $209,600 without one. These positions do not receive locality pay.</li></ul>',
    fs: '<ul><li>These are the Department of State 2026 Foreign Service base rates, effective January 11, 2026. Overseas and locality schedules are higher and are not reprinted here. Class 1 steps 10 through 14 are capped at $164,301 on the base schedule.</li></ul>',
    gl: '<ul><li>OPM Salary Table 2026-GL, effective January 2026, lists special base rates for law enforcement officers at grades 3 through 10. Locality pay is computed on these base rates. Grades 11 through 15 use the General Schedule. Secret Service special agents at GL-7 and GL-9 use this system, with locality or special rates added.</li></ul>',
    fws: '<ul><li>The Federal Wage System covers federal trade, craft, and laboring employees paid by the hour. OPM says the system’s goal is to keep pay in line with private-sector pay for comparable work in the local wage area. There is no single national dollar table.</li><li>OPM lists 118 appropriated-fund and 114 nonappropriated-fund local wage areas. The Defense Civilian Personnel Advisory Service issues the wage schedules. Look up the schedule for the duty station’s wage area. FY 2027 appropriated-fund schedules were delayed pending FY 2027 pay limitations, according to that office’s wage-index page.</li></ul>',
    elected: '<ul><li>The President’s salary is $400,000 a year under 3 U.S.C. § 102, plus a $50,000 expense allowance. Executive Order 14368 lists the Vice President at $292,300. OPM notes a freeze on the payable rate for the Vice President through January 30, 2026.</li><li>Congressional Research Service report RL30064, updated September 10, 2026, says most Senators and Representatives are paid $174,000, the Speaker $223,500, and the President pro tempore and the majority and minority leaders $193,400. Those Member rates have been frozen since 2009.</li><li>The United States Courts judicial-compensation table lists 2026 salaries of $320,700 for the Chief Justice, $306,600 for associate justices, $264,900 for circuit judges, and $249,900 for district judges.</li></ul>'
  };

  function money(n) {
    if (n == null) return '—';
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function monthlyFromAnnual(n) {
    return Math.round((n / 12) * 100) / 100;
  }

  function fillSelect(sel, items) {
    sel.innerHTML = '';
    items.forEach(function (label, i) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = label;
      sel.appendChild(o);
    });
  }

  function currentGroup() {
    var family = document.getElementById('payFamily').value;
    var id = document.getElementById('payCat').value;
    var list = GROUPS[family] || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function fillGroups() {
    var family = document.getElementById('payFamily').value;
    var sel = document.getElementById('payCat');
    sel.innerHTML = '';
    (GROUPS[family] || []).forEach(function (g) {
      var o = document.createElement('option');
      o.value = g.id;
      o.textContent = g.label;
      sel.appendChild(o);
    });
  }

  function syncControl() {
    var group = currentGroup();
    var wrap = document.getElementById('payStepWrap');
    var sel = document.getElementById('payStep');
    var label = wrap.childNodes[0];
    if (!group || group.control === 'none') {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    if (group.control === 'years') {
      label.nodeValue = 'Years of service';
      fillSelect(sel, YEARS);
    } else if (group.control === 'step14') {
      label.nodeValue = 'Step';
      fillSelect(sel, STEPS14);
    } else {
      label.nodeValue = 'GS or GL step';
      fillSelect(sel, STEPS10);
    }
  }

  function setHead(cols) {
    document.getElementById('payHead').innerHTML = '<tr>' + cols.map(function (c, i) {
      return '<th' + (i ? ' class="num"' : '') + '>' + c + '</th>';
    }).join('') + '</tr>';
  }

  function addRow(label, values, note) {
    var cards = document.getElementById('payCards');
    var body = document.getElementById('payBody');
    var card = document.createElement('div');
    card.className = 'pay-card';
    card.innerHTML = '<b>' + label + (note ? '<small>' + note + '</small>' : '') + '</b><div class="pay-amounts">' + values.map(function (v) {
      return '<span>' + v + '</span>';
    }).join('') + '</div>';
    cards.appendChild(card);
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + label + (note ? '<br><span class="note">' + note + '</span>' : '') + '</td>' + values.map(function (v) {
      return '<td class="num">' + v + '</td>';
    }).join('');
    body.appendChild(tr);
  }

  function clearTable() {
    document.getElementById('payCards').innerHTML = '';
    document.getElementById('payBody').innerHTML = '';
  }

  function renderAnnualTable(grades, table, step, prefix) {
    setHead(['Grade', 'Annual base pay', 'Monthly equivalent']);
    grades.forEach(function (g) {
      var annual = table[g][step];
      addRow(prefix + g, [money(annual) + ' / year', money(monthlyFromAnnual(annual)) + ' / month']);
    });
  }

  function renderOfficer(rows, grades, yi) {
    setHead(['Pay grade', 'Monthly basic pay']);
    grades.forEach(function (g) {
      addRow(g, [money(rows[g][yi])]);
    });
  }

  function renderPairs(rows) {
    setHead(['Position', 'Annual pay', 'Monthly equivalent']);
    rows.forEach(function (r) {
      addRow(r[0], [money(r[1]) + ' / year', money(monthlyFromAnnual(r[1])) + ' / month'], r[2] || '');
    });
  }

  function renderPay() {
    var group = currentGroup();
    var step = parseInt(document.getElementById('payStep').value, 10) || 0;
    var caption = document.getElementById('payCaption');
    document.getElementById('payNotes').innerHTML = NOTES[group.id] || '';
    clearTable();

    if (group.id === 'phs' || group.id === 'noaa') {
      renderOfficer(OFFICER, ['O-10','O-9','O-8','O-7','O-6','O-5','O-4','O-3','O-2','O-1'], step);
      caption.textContent = group.label + ' monthly basic pay, ' + YEARS[step] + ' years of service. Figures from the DFAS officer table effective January 1, 2026.';
      return;
    }
    if (group.id === 'prior') {
      renderOfficer(PRIOR, ['O-3E','O-2E','O-1E'], step);
      caption.textContent = 'O-1E to O-3E monthly basic pay, ' + YEARS[step] + ' years of service. Figures from the DFAS table effective January 1, 2026.';
      return;
    }
    if (group.id === 'gs' || group.id === 'cia') {
      renderAnnualTable([15,14,13,12,11,10,9,8,7,6,5,4,3,2,1], GS, step, 'GS-');
      caption.textContent = 'General Schedule base pay, ' + STEPS10[step] + '. Annual rates from OPM Salary Table 2026-GS. Monthly equivalent is annual base pay divided by 12. Locality pay is extra.';
      return;
    }
    if (group.id === 'ssa') {
      setHead(['Grade', 'Annual base pay', 'Monthly equivalent']);
      [10,9,8,7,6,5,4,3].forEach(function (g) {
        var annual = GL[g][step];
        addRow('GL-' + g, [money(annual) + ' / year', money(monthlyFromAnnual(annual)) + ' / month'], 'Law enforcement special base rate');
      });
      [15,14,13,12,11].forEach(function (g) {
        var annual = GS[g][step];
        addRow('GS-' + g, [money(annual) + ' / year', money(monthlyFromAnnual(annual)) + ' / month'], 'General Schedule base rate');
      });
      caption.textContent = 'Secret Service special-agent base rates, ' + STEPS10[step] + '. GL rates from OPM Salary Table 2026-GL. GS rates from OPM Salary Table 2026-GS. Locality or special rates, and LEAP, are extra.';
      return;
    }
    if (group.id === 'gl') {
      renderAnnualTable([10,9,8,7,6,5,4,3], GL, step, 'GL-');
      caption.textContent = 'Law enforcement officer special base rates, ' + STEPS10[step] + '. OPM Salary Table 2026-GL. Locality pay is extra.';
      return;
    }
    if (group.id === 'fs') {
      renderAnnualTable([1,2,3,4,5,6,7,8,9], FS, step, 'FS Class ');
      caption.textContent = 'Foreign Service base pay, ' + STEPS14[step] + '. Department of State schedule effective January 11, 2026. Monthly equivalent is annual base pay divided by 12.';
      return;
    }
    if (group.id === 'ses') {
      renderPairs([
        ['SES minimum', 151661, ''],
        ['SES maximum, certified appraisal system', 228000, ''],
        ['SES maximum, without certified system', 209600, '']
      ]);
      caption.textContent = 'Senior Executive Service basic-pay range. OPM Salary Table 2026-ES, effective January 2026.';
      return;
    }
    if (group.id === 'ex') {
      renderPairs([
        ['Executive Schedule Level I', 253100, ''],
        ['Executive Schedule Level II', 228000, ''],
        ['Executive Schedule Level III', 209600, ''],
        ['Executive Schedule Level IV', 197200, ''],
        ['Executive Schedule Level V', 184900, '']
      ]);
      caption.textContent = 'Executive Schedule basic pay. OPM Salary Table 2026-EX, effective January 2026.';
      return;
    }
    if (group.id === 'slst') {
      renderPairs([
        ['SL/ST minimum', 151661, ''],
        ['SL/ST maximum, certified appraisal system', 228000, ''],
        ['SL/ST maximum, without certified system', 209600, '']
      ]);
      caption.textContent = 'Senior Level and Scientific or Professional basic-pay range. OPM Salary Table 2026-SL/ST, effective January 2026.';
      return;
    }
    if (group.id === 'elected') {
      renderPairs([
        ['President', 400000, '3 U.S.C. § 102'],
        ['Vice President, schedule rate', 292300, 'Executive Order 14368'],
        ['Speaker of the House', 223500, 'CRS RL30064, 2026'],
        ['President pro tempore and chamber leaders', 193400, 'CRS RL30064, 2026'],
        ['Senators and Representatives', 174000, 'CRS RL30064, 2026'],
        ['Chief Justice', 320700, 'United States Courts, 2026'],
        ['Associate Justice', 306600, 'United States Courts, 2026'],
        ['Circuit judge', 264900, 'United States Courts, 2026'],
        ['District judge', 249900, 'United States Courts, 2026']
      ]);
      caption.textContent = 'Published annual salaries for elected officials and judges. Monthly equivalent is annual pay divided by 12.';
      return;
    }
    setHead(['Item', 'What the official sources say']);
    addRow('Pay basis', ['Local wage area'], 'No national dollar table');
    addRow('Who is covered', ['Hourly trade and craft jobs'], '');
    addRow('Where to look up a rate', ['DCPAS wage schedules'], '');
    caption.textContent = 'Federal Wage System pay varies by locality. OPM overview and DCPAS wage schedules.';
  }

  function init() {
    if (!document.getElementById('payFamily')) return;
    fillGroups();
    syncControl();
    document.getElementById('payFamily').addEventListener('change', function () {
      fillGroups();
      syncControl();
      renderPay();
    });
    document.getElementById('payCat').addEventListener('change', function () {
      syncControl();
      renderPay();
    });
    document.getElementById('payStep').addEventListener('change', renderPay);
    renderPay();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
