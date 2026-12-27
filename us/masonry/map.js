(function () {
  const NODES = [
    { id: 'edinburgh', name: "Edinburgh (Mary's Chapel)", short: 'Edinburgh', lat: 55.95, lon: -3.19, year: '1598–1599', note: "William Schaw's statutes and the oldest surviving lodge minutes, from July 1599.", kind: 'origin' },
    { id: 'london', name: 'London', lat: 51.51, lon: -0.13, year: '1717 / 1721', note: 'Traditional date of the first Grand Lodge is 24 June 1717. Some historians argue the body took public form in 1721. The Antients formed a rival Grand Lodge in 1751. The two united on 27 December 1813.', kind: 'gl' },
    { id: 'dublin', name: 'Dublin', lat: 53.35, lon: -6.26, year: '1725', note: 'Grand Lodge of Ireland. The oldest surviving notice is a Dublin newspaper report of June 1725.', kind: 'gl' },
    { id: 'scotland', name: 'Grand Lodge of Scotland', short: 'Scotland 1736', lat: 55.95, lon: -3.19, year: '1736', note: 'Formed in Edinburgh on 30 November 1736. William St Clair of Roslin was the first Grand Master Mason.', kind: 'gl' },
    { id: 'paris', name: 'Grand Orient de France', short: 'France 1773', lat: 48.86, lon: 2.35, year: '1773', note: 'Lodges appear in Paris in the mid-1720s. The Grand Orient de France dates its reorganization to 24 June 1773. Source: Grand Orient de France historical summaries and standard lodge histories.', kind: 'gl' },
    { id: 'copenhagen', name: 'Denmark', lat: 55.68, lon: 12.57, year: '1745', note: 'Lodge Zorobabel in Copenhagen received an English constitution on 25 October 1745. A formal Danish grand-lodge structure followed in 1855. Source: Danish royal household notice of the 275th anniversary.', kind: 'gl' },
    { id: 'milan', name: 'Grand Orient of Italy', short: 'Italy 1805', lat: 45.46, lon: 9.19, year: '1805', note: 'Constituted in 1805. The Grand Orient of Italy treats that year as the start of its history. Source: Grande Oriente d\'Italia historical pages.', kind: 'gl' },
    { id: 'brussels', name: 'Grand Orient of Belgium', short: 'Belgium 1833', lat: 50.85, lon: 4.35, year: '1833', note: 'Founded in 1833, after Belgian independence. Source: standard grand-lodge constitution lists.', kind: 'gl' },
    { id: 'bern', name: 'Grand Lodge Alpina', short: 'Alpina 1844', lat: 46.95, lon: 7.45, year: '1844', note: 'The Swiss Alpina lodges united in 1844 and later took the name Grand Lodge Alpina of Switzerland. Source: Grand Lodge Alpina history.', kind: 'gl' },
    { id: 'philadelphia', name: 'Philadelphia', lat: 39.95, lon: -75.17, year: '1730–1731', note: "Franklin's Gazette reported several lodges on 8 December 1730. St. John's Lodge at the Tun Tavern has records from 24 June 1731. That lodge did not survive as a continuous body.", kind: 'lodge' },
    { id: 'boston', name: 'Boston', lat: 42.36, lon: -71.06, year: '1733', note: "St. John's Lodge, first called First Lodge, was constituted by Henry Price on 30 July 1733. The Lodge of St. Andrew was chartered by Scotland on 30 November 1756.", kind: 'lodge' },
    { id: 'savannah', name: 'Savannah', lat: 32.08, lon: -81.09, year: '1734', note: "Solomon's Lodge No. 1 was organized in February 1734. Sources differ on 10 February and 21 February.", kind: 'lodge' },
    { id: 'charleston', name: 'Charleston', lat: 32.78, lon: -79.93, year: '1735 / 1801', note: "Solomon's Lodge No. 1 dates to 1735. The first Supreme Council of the Scottish Rite opened here on 31 May 1801.", kind: 'lodge' },
    { id: 'portsmouth', name: 'Portsmouth, N.H.', lat: 43.07, lon: -70.76, year: '1736', note: "St. John's Lodge No. 1 is dated 1736 by its later charter preamble and by the Grand Lodge of New Hampshire. Some older references give 1734.", kind: 'lodge' },
    { id: 'fredericksburg', name: 'Fredericksburg', lat: 38.30, lon: -77.46, year: '1752 / 1758', note: 'George Washington was initiated here in 1752. The lodge accepted a charter from the Grand Lodge of Scotland in 1758.', kind: 'lodge' },
    { id: 'alexandria', name: 'Alexandria / Jones Point', short: 'Jones Point', lat: 38.79, lon: -77.04, year: '1783 / 1791', note: 'Lodge No. 39 was warranted by the Pennsylvania Antients on 3 February 1783 and became Alexandria Lodge No. 22 under Virginia in 1788. The south cornerstone was laid at Jones Point on 15 April 1791.', kind: 'focus' },
    { id: 'rio', name: 'Grande Oriente do Brasil', lat: -22.91, lon: -43.17, year: '1822', note: 'Founded on 17 June 1822. Source: Grande Oriente do Brasil historical account.', kind: 'gl' },
    { id: 'mexico', name: 'Gran Logia Nacional Mexicana', lat: 19.43, lon: -99.13, year: '1826', note: 'The first Gran Logia Nacional Mexicana, La Luz, was installed on 26 March 1826, after the Mexican National Rite was constituted on 22 August 1825. Source: Rito Nacional Mexicano historical account.', kind: 'gl' },
    { id: 'capetown', name: 'Grand Lodge of South Africa', lat: -33.92, lon: 18.42, year: '1961', note: 'Formed on 22 April 1961 as the Grand Lodge of Southern Africa and renamed in 1981. Source: Grand Lodge of South Africa history.', kind: 'gl' },
    { id: 'jerusalem', name: 'Grand Lodge of Israel', lat: 31.78, lon: 35.22, year: '1953', note: 'Consecrated on 20 October 1953 in Jerusalem. Source: Grand Lodge of the State of Israel.', kind: 'gl' },
    { id: 'delhi', name: 'Grand Lodge of India', lat: 28.61, lon: 77.21, year: '1961', note: 'Constituted on 24 November 1961. Source: Grand Lodge of India listings and constitution-date compilations.', kind: 'gl' },
    { id: 'tokyo', name: 'Grand Lodge of Japan', lat: 35.68, lon: 139.69, year: '1957', note: 'Formally established on 1 May 1957. Source: Grand Lodge of Japan history.', kind: 'gl' },
    { id: 'sydney', name: 'United Grand Lodge of NSW', lat: -33.87, lon: 151.21, year: '1888', note: 'Constituted on 16 August 1888. Source: United Grand Lodge of New South Wales history.', kind: 'gl' },
    { id: 'melbourne', name: 'United Grand Lodge of Victoria', lat: -37.81, lon: 144.96, year: '1889', note: 'Constituted on 20 March 1889. Source: contemporary Melbourne reports and Victorian lodge histories.', kind: 'gl' },
  ];

  const LINKS = [
    { from: 'london', to: 'boston', label: 'Price commission, 1733' },
    { from: 'scotland', to: 'boston', label: 'St. Andrew charter, 1756' },
    { from: 'scotland', to: 'fredericksburg', label: 'Scottish charter, 1758' },
    { from: 'philadelphia', to: 'alexandria', label: 'Lodge No. 39 warrant, 1783', highlight: true },
    { from: 'london', to: 'philadelphia', label: 'Provincial warrant recited in 1783', highlight: true },
  ];

  const VIEWS = {
    world: { lon0: -180, lon1: 180, lat0: -58, lat1: 78 },
    europe: { lon0: -12, lon1: 20, lat0: 36, lat1: 60 },
    east: { lon0: -84, lon1: -68, lat0: 30, lat1: 46 },
  };

  const svg = document.getElementById('masonry-map');
  const detail = document.getElementById('map-detail');
  const W = 1000;
  const H = 520;
  let viewName = 'world';
  let selected = 'alexandria';
  let countries = [];

  function el(name, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  }

  function xy(lon, lat) {
    const v = VIEWS[viewName];
    return [
      ((lon - v.lon0) / (v.lon1 - v.lon0)) * W,
      ((v.lat1 - lat) / (v.lat1 - v.lat0)) * H,
    ];
  }

  function inView(lon, lat) {
    const v = VIEWS[viewName];
    return lon >= v.lon0 - 2 && lon <= v.lon1 + 2 && lat >= v.lat0 - 2 && lat <= v.lat1 + 2;
  }

  function show(id) {
    selected = id;
    const n = NODES.find((item) => item.id === id);
    if (!n || !detail) return;
    detail.innerHTML = '<strong>' + n.name + '</strong> · ' + n.year + '<br>' + n.note;
    svg.querySelectorAll('.node').forEach((g) => g.classList.toggle('on', g.dataset.id === id));
    document.querySelectorAll('#map-picks button').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
  }

  function draw() {
    svg.replaceChildren();
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    countries.forEach((country) => {
      country.rings.forEach((ring) => {
        const visible = ring.some((p) => inView(p[0], p[1]));
        if (!visible) return;
        const d = ring.map((p, i) => {
          const [x, y] = xy(p[0], p[1]);
          return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }).join(' ') + ' Z';
        svg.appendChild(el('path', { d, class: 'land' }));
      });
    });

    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    LINKS.forEach((link) => {
      const a = byId[link.from];
      const b = byId[link.to];
      if (!inView(a.lon, a.lat) && !inView(b.lon, b.lat)) return;
      const [x1, y1] = xy(a.lon, a.lat);
      const [x2, y2] = xy(b.lon, b.lat);
      svg.appendChild(el('path', {
        d: 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2,
        class: 'link' + (link.highlight ? ' hi' : ''),
      }));
    });

    NODES.forEach((n) => {
      if (!inView(n.lon, n.lat)) return;
      const [x, y] = xy(n.lon, n.lat);
      const g = el('g', { class: 'node', 'data-id': n.id, tabindex: '0', role: 'button' });
      g.appendChild(el('circle', { cx: x, cy: y, r: viewName === 'world' ? 5.5 : 7, class: n.kind }));
      if (viewName !== 'world' || n.id === selected) {
        const offsets = {
          boston: [-90, -28], portsmouth: [16, 28], philadelphia: [16, 26],
          alexandria: [-150, -22], fredericksburg: [-170, 30], savannah: [-20, -24],
          charleston: [16, 28], london: [14, 18], edinburgh: [14, -16],
          scotland: [12, 28], dublin: [-78, 22], paris: [-150, 28],
          alpina: [12, 22], belgium: [12, -12], italy: [12, 18], denmark: [12, -12],
        };
        const [dx, dy] = offsets[n.id] || [12, -10];
        const labelX = Math.max(8, Math.min(W - 280, x + dx));
        const t = el('text', { x: labelX, y: y + dy });
        t.textContent = n.short || n.name;
        g.appendChild(t);
      }
      g.addEventListener('click', () => show(n.id));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(n.id); } });
      svg.appendChild(g);
    });
    show(selected);
  }

  const picks = document.getElementById('map-picks');
  if (picks) {
    NODES.forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = n.id;
      b.textContent = n.name;
      b.addEventListener('click', () => {
        if (['london', 'dublin', 'paris', 'scotland', 'edinburgh', 'copenhagen', 'milan', 'brussels', 'bern'].includes(n.id)) setView('europe');
        else if (['philadelphia', 'boston', 'savannah', 'charleston', 'portsmouth', 'fredericksburg', 'alexandria'].includes(n.id)) setView('east');
        else setView('world');
        show(n.id);
      });
      picks.appendChild(b);
    });
  }

  function setView(name) {
    viewName = name;
    document.querySelectorAll('[data-mapview]').forEach((b) => b.classList.toggle('on', b.dataset.mapview === name));
    draw();
  }
  document.querySelectorAll('[data-mapview]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.mapview)));

  fetch('./data/countries.json')
    .then((r) => r.json())
    .then((data) => { countries = data.features || []; draw(); })
    .catch(() => { if (detail) detail.textContent = 'The map outlines could not be loaded.'; });
})();
