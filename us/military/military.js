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

  var GROUPS = {
    military: [
      { id: 'enlisted', label: 'Enlisted, E-1 to E-9' },
      { id: 'warrant', label: 'Warrant officer, W-1 to W-5' },
      { id: 'officer', label: 'Commissioned officer, O-1 to O-10' },
      { id: 'prior', label: 'Prior enlisted officers, O-1E to O-3E' }
    ],
    training: [
      { id: 'academy', label: 'Academy cadets' },
      { id: 'ocs', label: 'OCS, OTS, and similar' },
      { id: 'rotc', label: 'ROTC and PLC' }
    ],
    guard: [
      { id: 'drill-enlisted', label: 'Drill pay, enlisted' },
      { id: 'drill-warrant', label: 'Drill pay, warrant officer' },
      { id: 'drill-officer', label: 'Drill pay, officer' },
      { id: 'drill-prior', label: 'Drill pay, O-1E to O-3E' },
      { id: 'guard-active', label: 'Active-duty periods' }
    ]
  };

  var NOTES = {
    enlisted: '<ul><li>These are monthly basic-pay rates for active-duty enlisted members. Allowances and special pays are not included.</li></ul>',
    warrant: '<ul><li>These are monthly basic-pay rates for warrant officers. The Air Force and Space Force do not use warrant officers. The Coast Guard uses W-2, W-3, and W-4.</li></ul>',
    officer: '<ul><li>These are monthly basic-pay rates for commissioned officers. O-1, O-2, and O-3 rates here do not apply to officers with more than four years of creditable enlisted or warrant service.</li></ul>',
    prior: '<ul><li>O-1E, O-2E, and O-3E rates apply only after more than four years of creditable enlisted or warrant service. The first three year columns are blank on the DFAS table.</li></ul>',
    academy: '<ul><li>Cadets at the U.S. Military Academy, the U.S. Air Force Academy, and the Coast Guard Academy, and midshipmen at the U.S. Naval Academy, receive monthly cadet or midshipman pay of $1,452.90. That rate is 35 percent of O-1 basic pay with less than two years of service, under 37 U.S.C. § 203(c). DFAS lists the same figure effective January 1, 2026.</li><li>The academies often hold part of that pay for uniforms, books, and other required costs, so the amount deposited each month can be smaller than $1,452.90.</li><li>U.S. Merchant Marine Academy midshipmen do not receive a monthly salary or stipend while on campus. During Sea Year they are employees of the shipping company. The Academy’s Class of 2030 reporting instructions say they may be paid wages of $1,452.90 a month as of January 1, 2026, less minor company expenses.</li><li>The Space Force has no separate academy. Space Force officers come through the Air Force Academy, Air Force ROTC, or Officer Training School.</li></ul>',
    ocs: '<ul><li>Officer candidates are paid at an enlisted grade while in training, then at officer rates after commissioning. Use the years-of-service control to look up the enlisted rate.</li><li>Army: AR 350-51, effective June 15, 2026, says candidates are administratively promoted to E-5 if they hold a lower grade, and keep a higher grade. AR 600-8-19 applies the E-5 candidate grade to Regular Army and Army National Guard OCS.</li><li>Navy: civilians and enlisted members at E-4 or below are advanced to E-5 on reporting to OCS. Members at E-5 and above keep their grade. Source: Navy Program Authorization 100, June 2025, and OPNAVINST 1420.1C.</li><li>Marine Corps: officer candidates are entitled to pay and allowances not less than E-5, or their higher current grade. Source: Marine Corps officer-candidate service agreements and the CY2026 enlisted-to-officer board message.</li><li>Air Force and Space Force: DAFMAN 36-2032 promotes Airmen at E-4 or below to E-5 before Officer Training School. Members at E-5 and above keep their grade.</li><li>Coast Guard: COMDTINST M1000.3A (January 2018) says people with no prior service enter OCS as seaman apprentice, officer candidate, which is pay grade E-2. Coast Guard members at E-4 or below temporarily advance to E-5 for the course. Members at E-5 and above keep their grade. A newer public instruction with a different rule was not found.</li><li>Army Warrant Officer Candidate School: AR 601-210 says warrant officer candidates are administratively promoted to E-5 on entry into WOCS if they are below that grade. Graduates are appointed W-1.</li></ul>',
    rotc: '<ul><li>These figures are monthly subsistence stipends, not basic pay. 37 U.S.C. § 209 lets each military department set the stipend between $250 and $674 a month.</li><li>Army ROTC: armyrotc.army.mil lists a $420 monthly living allowance for ten months of each school year for scholarship cadets and for contracted non-scholarship cadets.</li><li>Navy ROTC: the official four-year scholarship page lists $250 freshman, $300 sophomore, $350 junior, and $400 senior each academic month. Marine-option midshipmen in NROTC use this Navy program.</li><li>Air Force ROTC, which also commissions Space Force officers: afrotc.com lists $300 freshman, $350 sophomore, $450 junior, and $500 senior.</li><li>Marine Corps Platoon Leaders Class: MCRCO 7220.1A (March 25, 2016) authorizes up to $1,575 per semester, and not more than $3,150 per academic year, after one OCS increment. That order does not state a current monthly rate, so this page does not convert it to a monthly figure.</li><li>Summer field training or a practice cruise of at least four weeks is paid at the academy cadet rate of $1,452.90 a month, prorated for the training days. The school-year stipend is not paid during that training. Source: 37 U.S.C. § 209(d) and DoD FMR Volume 7A, Chapter 59.</li></ul>',
    'drill-enlisted': '<ul><li>Drill pay is inactive-duty training pay, not a monthly salary. Under 37 U.S.C. § 206, one drill pays 1/30 of monthly basic pay. A typical drill weekend is four drills.</li><li>DFAS publishes one Reserve Component drill-pay table. The Army National Guard, Air National Guard, and the other reserve components use that same table. Effective January 1, 2026.</li></ul>',
    'drill-warrant': '<ul><li>Warrant-officer drill pay uses the same DFAS Reserve Component table for the National Guard and the other reserve components. One drill is 1/30 of monthly basic pay. Effective January 1, 2026.</li></ul>',
    'drill-officer': '<ul><li>Officer drill pay uses the same DFAS Reserve Component table for the National Guard and the other reserve components. One drill is 1/30 of monthly basic pay. Effective January 1, 2026.</li></ul>',
    'drill-prior': '<ul><li>Prior-enlisted officer drill pay uses the DFAS O-1E to O-3E Reserve Component table. Effective January 1, 2026.</li></ul>',
    'guard-active': '<ul><li>When a National Guard or Reserve member is on active duty, or on annual training that is paid as active duty, basic pay is the same monthly DFAS rate as the active force for that grade and years of service. Drill pay applies to inactive-duty training, not to those active-duty days.</li><li>Choose Enlisted, Warrant officer, Commissioned officer, or Prior enlisted officers under the Military category to see the full active-duty table. The figures below repeat the enlisted table so a Guard or Reserve visitor can look up an active-duty month without leaving this category.</li></ul>'
  };

  function fillYears(sel) {
    YEARS.forEach(function (y, i) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = y;
      if (i === 0) o.selected = true;
      sel.appendChild(o);
    });
  }

  function fillGroups(family, selected) {
    var sel = document.getElementById('payCat');
    var list = GROUPS[family] || GROUPS.military;
    sel.innerHTML = '';
    list.forEach(function (g) {
      var o = document.createElement('option');
      o.value = g.id;
      o.textContent = g.label;
      if (g.id === selected) o.selected = true;
      sel.appendChild(o);
    });
    if (!sel.value) sel.selectedIndex = 0;
  }

  function drillAmount(monthly) {
    if (monthly == null) return null;
    return Math.round((monthly / 30) * 100) / 100;
  }

  function setHead(cols) {
    document.getElementById('payHead').innerHTML = '<tr>' + cols.map(function (c, i) {
      return '<th' + (i ? ' class="num"' : '') + '>' + c + '</th>';
    }).join('') + '</tr>';
  }

  function addRow(cards, body, label, values, note) {
    var card = document.createElement('div');
    card.className = 'pay-card';
    var right = values.map(function (v) { return '<span>' + v + '</span>'; }).join('');
    card.innerHTML = '<b>' + label + (note ? '<small>' + note + '</small>' : '') + '</b><div class="pay-amounts">' + right + '</div>';
    cards.appendChild(card);
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + label + (note ? '<br><span class="note">' + note + '</span>' : '') + '</td>' + values.map(function (v) {
      return '<td class="num">' + v + '</td>';
    }).join('');
    body.appendChild(tr);
  }

  function renderMilitaryTable(cat, yi, drill) {
    var data = PAY[cat];
    var cards = document.getElementById('payCards');
    var body = document.getElementById('payBody');
    cards.innerHTML = '';
    body.innerHTML = '';
    if (drill) setHead(['Pay grade', 'One drill', 'Four drills']);
    else setHead(['Pay grade', 'Monthly basic pay']);
    data.grades.forEach(function (g) {
      var val = data.rows[g][yi];
      if (drill) {
        var one = drillAmount(val);
        addRow(cards, body, g, [
          one == null ? '—' : money(one),
          one == null ? '—' : money(Math.round(one * 4 * 100) / 100)
        ], one == null ? '' : 'One drill, then four drills');
      } else {
        addRow(cards, body, g, [money(val)]);
      }
    });
  }

  function renderStaticRows(rows, heads) {
    var cards = document.getElementById('payCards');
    var body = document.getElementById('payBody');
    cards.innerHTML = '';
    body.innerHTML = '';
    setHead(heads);
    rows.forEach(function (r) {
      addRow(cards, body, r[0], r.slice(1, heads.length), r[heads.length] || '');
    });
  }

  function renderPay() {
    var family = document.getElementById('payFamily').value;
    var cat = document.getElementById('payCat').value;
    var yi = parseInt(document.getElementById('payYears').value, 10);
    var yearsWrap = document.getElementById('payYearsWrap');
    var caption = document.getElementById('payCaption');
    var notes = document.getElementById('payNotes');
    var needsYears = cat !== 'academy' && cat !== 'rotc';
    yearsWrap.hidden = !needsYears;
    notes.innerHTML = NOTES[cat] || '';

    if (cat === 'academy') {
      renderStaticRows([
        ['Academy cadet or midshipman', '$1,452.90', 'Military, Naval, Air Force, and Coast Guard academies'],
        ['Merchant Marine Academy, on campus', 'None', 'No monthly salary or stipend'],
        ['Merchant Marine Academy, Sea Year', '$1,452.90', 'Shipping-company wages as of January 1, 2026, if paid']
      ], ['Status', 'Monthly amount']);
      caption.textContent = 'Academy cadet and midshipman pay. The $1,452.90 academy rate is the DFAS figure effective January 1, 2026.';
      return;
    }
    if (cat === 'rotc') {
      renderStaticRows([
        ['Army ROTC stipend', '$420.00', 'Ten months of the school year'],
        ['Navy ROTC, freshman', '$250.00', 'Each academic month'],
        ['Navy ROTC, sophomore', '$300.00', 'Each academic month'],
        ['Navy ROTC, junior', '$350.00', 'Each academic month'],
        ['Navy ROTC, senior', '$400.00', 'Each academic month'],
        ['Air Force ROTC, freshman', '$300.00', 'Also used for Space Force commissioning'],
        ['Air Force ROTC, sophomore', '$350.00', ''],
        ['Air Force ROTC, junior', '$450.00', ''],
        ['Air Force ROTC, senior', '$500.00', ''],
        ['Marine PLC financial assistance', 'Up to $3,150.00', 'Per academic year, after one OCS increment'],
        ['Summer training, cadet rate', '$1,452.90', 'Monthly rate during training of at least four weeks']
      ], ['Program', 'Amount']);
      caption.textContent = 'ROTC and PLC school-year amounts are subsistence stipends. Summer training uses the academy cadet rate effective January 1, 2026.';
      return;
    }
    if (cat === 'ocs') {
      renderMilitaryTable('enlisted', yi, false);
      caption.textContent = 'Enlisted monthly basic pay, ' + YEARS[yi] + ' years of service, for looking up officer-candidate grades. Figures from the DFAS table effective January 1, 2026.';
      return;
    }
    if (cat.indexOf('drill-') === 0) {
      var drillCat = cat.replace('drill-', '');
      renderMilitaryTable(drillCat, yi, true);
      caption.textContent = PAY[drillCat].label + ' drill pay, ' + YEARS[yi] + ' years of service. One drill is 1/30 of monthly basic pay. Figures match the DFAS Reserve Component drill-pay table effective January 1, 2026, used by the National Guard and the other reserve components.';
      return;
    }
    if (cat === 'guard-active') {
      renderMilitaryTable('enlisted', yi, false);
      caption.textContent = 'Enlisted monthly basic pay during an active-duty period, ' + YEARS[yi] + ' years of service. Guard and Reserve members on active duty use the same DFAS basic-pay tables as the active force, effective January 1, 2026.';
      return;
    }
    renderMilitaryTable(cat, yi, false);
    caption.textContent = PAY[cat].label + ' monthly basic pay, ' + YEARS[yi] + ' years of service. Figures from the DFAS table effective January 1, 2026.';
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
    fillGroups(document.getElementById('payFamily').value, 'enlisted');
    document.getElementById('payFamily').addEventListener('change', function () {
      fillGroups(this.value);
      renderPay();
    });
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
