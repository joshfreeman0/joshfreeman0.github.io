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

  var CADET_PAY = 1452.90;
  var NOAA_CANDIDATE_PAY = 3342.90;

  function money(n) {
    if (n == null) return '—';
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function moneyWhole(n) {
    if (n == null) return '—';
    return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  function drillOne(monthly) {
    if (monthly == null) return null;
    return Math.round((monthly / 30) * 100) / 100;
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

  function fillSteps(sel) {
    sel.innerHTML = '';
    for (var i = 1; i <= 10; i++) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = 'Step ' + i;
      if (i === 1) o.selected = true;
      sel.appendChild(o);
    }
  }

  var secondMode = 'years';

  function setSecondControl(mode) {
    var wrap = document.getElementById('payYearsWrap');
    var sel = document.getElementById('payYears');
    var detail = document.getElementById('payDetailWrap');
    if (mode === 'hidden') {
      wrap.hidden = true;
      detail.hidden = true;
      return;
    }
    wrap.hidden = false;
    if (mode === 'step') {
      wrap.childNodes[0].textContent = 'GS step ';
      if (secondMode !== 'step') fillSteps(sel);
      secondMode = 'step';
      detail.hidden = true;
      return;
    }
    wrap.childNodes[0].textContent = 'Years of service ';
    if (secondMode !== 'years') {
      sel.innerHTML = '';
      fillYears(sel);
    }
    secondMode = 'years';
    detail.hidden = mode !== 'drill';
  }

  function addRow(cards, body, label, valueHtml, sub) {
    var card = document.createElement('div');
    card.className = 'pay-card';
    card.innerHTML = '<b>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</b><span>' + valueHtml + '</span>';
    cards.appendChild(card);
    return card;
  }

  function renderNotes(html) {
    document.getElementById('payNotes').innerHTML = html;
  }

  function renderBasic(data, yi, caption, grades) {
    var cards = document.getElementById('payCards');
    var body = document.getElementById('payBody');
    var head = document.getElementById('payHead');
    cards.innerHTML = '';
    body.innerHTML = '';
    head.innerHTML = '<tr><th>Pay grade</th><th class="num">Monthly basic pay</th></tr>';
    (grades || data.grades).forEach(function (g) {
      var val = data.rows[g][yi];
      addRow(cards, body, g, money(val));
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + g + '</td><td class="num">' + money(val) + '</td>';
      body.appendChild(tr);
    });
    document.getElementById('payCaption').textContent = caption;
  }

  function renderPay() {
    var cat = document.getElementById('payCat').value;
    var cards = document.getElementById('payCards');
    var body = document.getElementById('payBody');
    var head = document.getElementById('payHead');
    var yi;

    if (PAY[cat]) {
      setSecondControl('years');
      yi = parseInt(document.getElementById('payYears').value, 10) || 0;
      renderBasic(PAY[cat], yi, PAY[cat].label + ' monthly basic pay, ' + YEARS[yi] + ' years of service. Figures from the DFAS table effective January 1, 2026.');
      renderNotes(
        '<ul>' +
        '<li>An E-1 with less than four months of active duty is paid $2,225.70 a month. The E-1 figure in the table, $2,407.20, applies after four months.</li>' +
        '<li>The senior enlisted member of each service, and a few other senior enlisted posts named on the DFAS table, receive $11,166.90 a month regardless of years of service.</li>' +
        '<li>O-7 through O-10 basic pay is capped at $18,999.90 a month in 2026, the Executive Schedule Level II rate. O-6 and below are capped at $15,408.30, the Level V rate.</li>' +
        '<li>Commissioned officers in grades O-1, O-2, and O-3 who have more than four years of creditable enlisted or warrant service use the separate O-1E, O-2E, and O-3E table.</li>' +
        '</ul>'
      );
      return;
    }

    if (cat === 'academy') {
      setSecondControl('hidden');
      cards.innerHTML = '';
      body.innerHTML = '';
      head.innerHTML = '<tr><th>Status</th><th class="num">Monthly pay</th></tr>';
      [
        ['West Point cadet', CADET_PAY, 'U.S. Military Academy'],
        ['Naval Academy midshipman', CADET_PAY, 'U.S. Naval Academy'],
        ['Air Force Academy cadet', CADET_PAY, 'U.S. Air Force Academy'],
        ['Coast Guard Academy cadet', CADET_PAY, 'U.S. Coast Guard Academy'],
        ['Merchant Marine Academy, on campus', null, 'No monthly salary or stipend'],
        ['Merchant Marine Academy, sea year', CADET_PAY, 'Paid by the shipping company']
      ].forEach(function (row) {
        addRow(cards, body, row[0], row[1] == null ? 'None' : money(row[1]), row[2]);
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + row[0] + '</td><td class="num">' + (row[1] == null ? 'None' : money(row[1])) + '</td>';
        body.appendChild(tr);
      });
      document.getElementById('payCaption').textContent = 'Academy cadet and midshipman pay. The four service academies named in 37 U.S.C. § 203(c) pay $1,452.90 a month, the DFAS rate effective January 1, 2026.';
      renderNotes(
        '<ul>' +
        '<li>Federal law sets academy cadet and midshipman pay at 35 percent of the basic pay of an O-1 with less than two years of service. DFAS note 1 on the January 1, 2026 officer table lists the payable rate as $1,452.90 a month. Source: <a href="https://www.law.cornell.edu/uscode/text/37/203">37 U.S.C. § 203(c)</a> and the <a href="https://www.dfas.mil/MilitaryMembers/payentitlements/Pay-Tables/Basic-Pay/CO/">DFAS officer table</a>.</li>' +
        '<li>A civilian student at the Military Academy, Naval Academy, or Air Force Academy preparatory school receives the same monthly rate. An enlisted student keeps enlisted basic pay or the cadet rate, whichever is greater. Source: 37 U.S.C. § 203(e).</li>' +
        '<li>Merchant Marine Academy midshipmen do not receive a monthly salary or stipend while on campus. While assigned to sea, they are paid by the shipping company at the same rate as cadets and midshipmen at the other federal academies. The Academy’s Class of 2030 reporting instructions list that sea-year wage as $1,452.90 a month as of January 1, 2026. Sources: <a href="https://www.usmma.edu/admissions/financial-aid">USMMA financial aid</a>, <a href="https://www.usmma.edu/sites/usmma.dot.gov/files/2026-04/2030_Logging_In.pdf">Class of 2030 reporting instructions</a>, and <a href="https://www.ecfr.gov/current/title-46/chapter-II/subchapter-H/part-310/subpart-C">46 CFR Part 310</a>.</li>' +
        '</ul>'
      );
      return;
    }

    if (cat === 'ocs') {
      setSecondControl('years');
      yi = parseInt(document.getElementById('payYears').value, 10) || 0;
      cards.innerHTML = '';
      body.innerHTML = '';
      head.innerHTML = '<tr><th>Pay grade while in training</th><th class="num">Monthly basic pay</th></tr>';
      ['E-9','E-8','E-7','E-6','E-5'].forEach(function (g) {
        var val = PAY.enlisted.rows[g][yi];
        addRow(cards, body, g, money(val), g === 'E-5' ? 'Usual candidate grade' : 'If already serving above E-5');
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + g + (g === 'E-5' ? ' (usual candidate grade)' : '') + '</td><td class="num">' + money(val) + '</td>';
        body.appendChild(tr);
      });
      addRow(cards, body, 'NOAA officer candidate', money(NOAA_CANDIDATE_PAY), 'E-5 with less than two years of service');
      var noaaTr = document.createElement('tr');
      noaaTr.innerHTML = '<td>NOAA officer candidate (E-5, less than two years)</td><td class="num">' + money(NOAA_CANDIDATE_PAY) + '</td>';
      body.appendChild(noaaTr);
      document.getElementById('payCaption').textContent = 'Officer candidate and officer trainee monthly basic pay, ' + YEARS[yi] + ' years of service. Figures from the DFAS enlisted table effective January 1, 2026. NOAA officer candidates are paid the E-5 rate for less than two years of service.';
      renderNotes(
        '<ul>' +
        '<li>Army Officer Candidate School: upon enrollment, candidates below E-5 are administratively promoted to E-5. Candidates already above E-5 keep that grade. Source: <a href="https://armypubs.army.mil/epubs/DR_pubs/DR_a/ARN42743-AR_350-51-000-WEB-1.pdf">AR 350-51</a>, effective June 15, 2026.</li>' +
        '<li>Army Warrant Officer Candidate School: warrant officer candidates are administratively promoted to E-5 upon entry into WOCS. After graduation they are appointed W-1 and then use the warrant officer table. Source: <a href="https://armypubs.army.mil/epubs/DR_pubs/DR_a/ARN6642-AR_601-210-001-WEB-1.pdf">AR 601-210</a>.</li>' +
        '<li>Navy Officer Candidate School: civilians and enlisted applicants at E-4 or below are designated officer candidates and advanced to E-5 upon reporting. Applicants at E-5 or above stay in their present pay grade until commissioning. Source: <a href="https://www.navy.com/joining/ways-to-join/officer/officer-candidate-school">Navy OCS</a> and <a href="https://www.secnav.navy.mil/doni/Directives/01000%20Military%20Personnel%20Support/01-400%20Promotion%20and%20Advancement%20Programs/1420.1C.pdf">OPNAVINST 1420.1C</a>.</li>' +
        '<li>Marine Corps Officer Candidates School, including Platoon Leaders Class and Officer Candidates Course: candidates are paid as E-5 while attending OCS. Source: <a href="https://officer.marines.com/docs/oso/ocs/plc.pdf">Marine Corps PLC</a>.</li>' +
        '<li>Air Force and Space Force Officer Training School: line officer trainees at E-4 or below are promoted to E-5 before departure for OTS. Direct-commission officer trainees are already commissioned and are paid at their officer grade. Source: <a href="https://static.e-publishing.af.mil/production/1/af_a1/publication/dafman36-2032/dafman36-2032.pdf">DAFMAN 36-2032</a>.</li>' +
        '<li>Coast Guard Officer Candidate School: candidates who report at E-4 or below temporarily advance to E-5 for the course. Candidates at E-5 or above keep that pay grade. Source: Coast Guard officer accessions manual, COMDTINST M1000.3A.</li>' +
        '<li>NOAA Basic Officer Training Course: an officer candidate is entitled to monthly officer candidate pay equal to the basic pay of an E-5 with less than two years of service, $3,342.90 in 2026. Source: <a href="https://www.law.cornell.edu/uscode/text/37/203">37 U.S.C. § 203(f)</a>.</li>' +
        '<li>Public Health Service officers are commissioned officers. Their basic pay follows the commissioned officer table in the other uniformed services option, not an E-5 candidate rate.</li>' +
        '</ul>'
      );
      return;
    }

    if (cat === 'rotc') {
      setSecondControl('hidden');
      cards.innerHTML = '';
      body.innerHTML = '';
      head.innerHTML = '<tr><th>Program</th><th>What the figure is</th><th class="num">Amount</th></tr>';
      [
        ['Army ROTC stipend', 'Monthly subsistence, 10 months of the school year', '$420.00'],
        ['Navy ROTC, freshman', 'Monthly subsistence, academic month', '$250.00'],
        ['Navy ROTC, sophomore', 'Monthly subsistence, academic month', '$300.00'],
        ['Navy ROTC, junior', 'Monthly subsistence, academic month', '$350.00'],
        ['Navy ROTC, senior', 'Monthly subsistence, academic month', '$400.00'],
        ['Air Force ROTC, freshman', 'Monthly stipend', '$300.00'],
        ['Air Force ROTC, sophomore', 'Monthly stipend', '$350.00'],
        ['Air Force ROTC, junior', 'Monthly stipend', '$450.00'],
        ['Air Force ROTC, senior', 'Monthly stipend', '$500.00'],
        ['ROTC summer training, 4 weeks or more', 'Cadet pay while at training', money(CADET_PAY)],
        ['Marine PLC at OCS', 'E-5 monthly basic pay, 2 years or less', money(PAY.enlisted.rows['E-5'][0])]
      ].forEach(function (row) {
        addRow(cards, body, row[0], row[2], row[1]);
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + row[0] + '</td><td>' + row[1] + '</td><td class="num">' + row[2] + '</td>';
        body.appendChild(tr);
      });
      document.getElementById('payCaption').textContent = 'ROTC school-year figures are monthly subsistence stipends, not basic pay. Summer training of at least four weeks is paid at the academy cadet rate of $1,452.90 a month, the DFAS rate effective January 1, 2026.';
      renderNotes(
        '<ul>' +
        '<li>Federal law lets each military department set the ROTC subsistence rate between $250 and $674 a month. Source: <a href="https://www.law.cornell.edu/uscode/text/37/209">37 U.S.C. § 209</a> and <a href="https://comptroller.defense.gov/Portals/45/documents/fmr/current/07a/07a_59.pdf">DoD FMR Volume 7A, Chapter 59</a>, September 2026.</li>' +
        '<li>Army ROTC lists a $420 monthly living allowance for ten months of each school year for scholarship cadets and for contracted non-scholarship cadets in the second, third, and fourth years. Source: <a href="https://armyrotc.army.mil/scholarships/">Army ROTC scholarships</a>.</li>' +
        '<li>Navy ROTC four-year scholarship subsistence is $250, $300, $350, and $400 a month for freshman through senior year. Source: <a href="https://www.netc.navy.mil/Commands/Naval-Service-Training-Command/NROTC/Prospective-Midshipmen/Scholarship-and-Non-Scholarship-Options/Four-Year-National-Scholarship/">NROTC four-year scholarship</a>.</li>' +
        '<li>Air Force ROTC lists monthly stipends of $300, $350, $450, and $500 for freshman through senior year, plus a $900 annual book stipend. Source: <a href="https://www.afrotc.com/scholarships/high-school/types/">Air Force ROTC scholarships</a>.</li>' +
        '<li>While attending field training or a practice cruise of at least four weeks, a Senior ROTC cadet or midshipman is paid at the academy cadet rate. Subsistence is not paid during that training. A member of the regular component keeps the basic pay of that member’s grade. Sources: 37 U.S.C. § 209(d) and DoD FMR Volume 7A, Chapter 59.</li>' +
        '<li>Marine Platoon Leaders Class candidates are paid as E-5 during summer OCS. After the first OCS increment, eligible sophomore, junior, and senior PLC members may receive a school-year subsistence allowance set by the Navy. Official Marine recruiting sheets do not agree on one current monthly dollar amount, so this page does not print a PLC school-year stipend figure. Sources: <a href="https://officer.marines.com/docs/oso/ocs/plc.pdf">Marine Corps PLC</a> and DoD FMR Volume 7A, Chapter 59.</li>' +
        '</ul>'
      );
      return;
    }

    if (cat === 'drill') {
      setSecondControl('drill');
      yi = parseInt(document.getElementById('payYears').value, 10) || 0;
      var group = document.getElementById('payDetail').value || 'enlisted';
      var data = PAY[group];
      cards.innerHTML = '';
      body.innerHTML = '';
      head.innerHTML = '<tr><th>Pay grade</th><th class="num">One drill</th><th class="num">Four drills</th></tr>';
      data.grades.forEach(function (g) {
        var monthly = data.rows[g][yi];
        var one = drillOne(monthly);
        var four = one == null ? null : Math.round(one * 4 * 100) / 100;
        addRow(cards, body, g, one == null ? '—' : money(one) + ' / drill', four == null ? '' : money(four) + ' for four drills');
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + g + '</td><td class="num">' + money(one) + '</td><td class="num">' + money(four) + '</td>';
        body.appendChild(tr);
      });
      document.getElementById('payCaption').textContent = data.label + ' drill pay, ' + YEARS[yi] + ' years of service. One drill is one-thirtieth of monthly basic pay. Four drills is the usual drill-weekend total. Figures follow the DFAS Reserve Component drill pay tables effective January 1, 2026.';
      renderNotes(
        '<ul>' +
        '<li>A member of the National Guard or a reserve component who is not on active duty is paid one-thirtieth of monthly basic pay for each drill period of at least two hours. The Army National Guard, Air National Guard, and the reserve components use the same DFAS drill pay tables. Sources: <a href="https://www.law.cornell.edu/uscode/text/37/206">37 U.S.C. § 206</a> and the DFAS drill pay tables.</li>' +
        '<li>A typical drill weekend is four drill periods, so weekend pay is four times the one-drill rate.</li>' +
        '<li>Annual training, full-time National Guard duty, and other active-duty periods are paid as basic pay under 37 U.S.C. § 204, not as drill pay. For a full month of active duty, that is the monthly basic pay on the active-duty tables. For a shorter period, basic pay accrues at one-thirtieth of the monthly rate for each day.</li>' +
        '<li>An E-1 with less than four months of service uses the lower E-1 basic pay rate of $2,225.70, so that member’s drill rate is lower than the E-1 figure shown here.</li>' +
        '</ul>'
      );
      return;
    }

    if (cat === 'phs' || cat === 'noaa') {
      setSecondControl('years');
      yi = parseInt(document.getElementById('payYears').value, 10) || 0;
      var grades = cat === 'noaa' ? ['O-9','O-8','O-7','O-6','O-5','O-4','O-3','O-2','O-1'] : PAY.officer.grades;
      var label = cat === 'phs' ? 'Public Health Service Commissioned Corps' : 'NOAA Commissioned Officer Corps';
      renderBasic(PAY.officer, yi, label + ' monthly basic pay, ' + YEARS[yi] + ' years of service. These officers use the same DFAS commissioned officer table effective January 1, 2026.', grades);
      if (cat === 'phs') {
        renderNotes(
          '<ul>' +
          '<li>The Public Health Service Commissioned Corps is a uniformed service. Title 37 assigns its officer grades to the same O-1 through O-10 pay grades used by the armed forces. Source: <a href="https://www.law.cornell.edu/uscode/text/37/201">37 U.S.C. § 201</a>.</li>' +
          '<li>The official Corps pay page describes base pay that rises with promotions and years of service, plus housing and food allowances. This table shows basic pay only. Source: <a href="https://usphs.gov/salary-and-benefits">USPHS salary and benefits</a>.</li>' +
          '<li>Officers with more than four years of creditable enlisted or warrant service in grades O-1, O-2, or O-3 use the O-1E to O-3E table, the same rule as the armed forces.</li>' +
          '</ul>'
        );
      } else {
        renderNotes(
          '<ul>' +
          '<li>NOAA Corps officers are paid on the military pay scale. Authorized NOAA grades run from ensign, O-1, through vice admiral, O-9. Source: <a href="https://omao.noaa.gov/noaa-corps/frequently-asked-questions">NOAA Corps FAQ</a> and <a href="https://www.corpscpc.noaa.gov/procedures/corps_directives/chapter_1/ncd_ch1.pdf">NOAA Corps directives</a>.</li>' +
          '<li>During Basic Officer Training, officer candidates are paid the E-5 rate for less than two years of service. After commissioning, they use this officer table. More than four years of creditable service can qualify a new ensign for O-1E pay.</li>' +
          '<li>This table shows basic pay only. Housing and food allowances sit on top of basic pay, as they do for the armed forces.</li>' +
          '</ul>'
        );
      }
      return;
    }

    if (cat === 'gs') {
      setSecondControl('step');
      var step = parseInt(document.getElementById('payYears').value, 10) || 1;
      cards.innerHTML = '';
      body.innerHTML = '';
      head.innerHTML = '<tr><th>Grade</th><th class="num">Annual base pay</th><th class="num">Monthly equivalent</th></tr>';
      for (var g = 15; g >= 1; g--) {
        var annual = GS[g][step - 1];
        var monthly = Math.round((annual / 12) * 100) / 100;
        addRow(cards, body, 'GS-' + g, moneyWhole(annual), money(monthly) + ' monthly equivalent, annual base pay');
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>GS-' + g + '</td><td class="num">' + moneyWhole(annual) + '</td><td class="num">' + money(monthly) + '</td>';
        body.appendChild(tr);
      }
      document.getElementById('payCaption').textContent = 'General Schedule civilian base pay, step ' + step + '. Annual figures are the OPM 2026 GS base table, effective January 2026. The monthly equivalent is the annual rate divided by 12, shown so it can be compared with monthly military pay. Locality pay is not included.';
      renderNotes(
        '<ul>' +
        '<li>These are base General Schedule rates, not take-home pay and not military basic pay. Most GS employees also receive locality pay, a percentage added to the base rate for the official worksite. Source: <a href="https://www.opm.gov/policy-data-oversight/pay-leave/salaries-wages/salary-tables/26Tables/html/GS.aspx">OPM Salary Table 2026-GS</a> and <a href="https://www.opm.gov/policy-data-oversight/pay-leave/pay-administration/fact-sheets/administering-locality-rates">OPM locality-rate fact sheet</a>.</li>' +
        '<li>Some occupations and locations use a higher special rate or a law-enforcement officer rate instead of the ordinary locality rate. This table does not include those special rates.</li>' +
        '<li>OPM still listed the 2026 GS tables on December 28, 2026. This page does not estimate 2027 GS dollar amounts.</li>' +
        '</ul>'
      );
    }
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
    document.getElementById('payDetail').addEventListener('change', renderPay);
    document.getElementById('rankKind').addEventListener('change', renderRanks);
    document.getElementById('rankBranch').addEventListener('change', renderRanks);
    renderPay();
    renderRanks();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
