(function () {
  const NODES = [
    { id: 'edinburgh', name: "Edinburgh (Mary's Chapel)", lat: 55.95, lon: -3.19, year: '1598–1599', note: "William Schaw's statutes and the oldest surviving lodge minutes, from July 1599.", kind: 'origin' },
    { id: 'london', name: 'London', lat: 51.51, lon: -0.13, year: '1717 / 1721', note: 'Traditional date of the first Grand Lodge is 24 June 1717. Some historians argue the body took public form in 1721. The Antients formed a rival Grand Lodge in 1751. The two united on 27 December 1813.', kind: 'gl' },
    { id: 'dublin', name: 'Dublin', lat: 53.35, lon: -6.26, year: '1725', note: 'Grand Lodge of Ireland. The oldest surviving notice is a Dublin newspaper report of June 1725.', kind: 'gl' },
    { id: 'paris', name: 'Paris', lat: 48.86, lon: 2.35, year: '1720s–1773', note: 'Lodges appear in the mid-1720s. The Grande Loge de France is attested in 1737 and was reorganized as the Grand Orient de France in 1773. La Loge des Neuf Sœurs opened in 1776.', kind: 'gl' },
    { id: 'philadelphia', name: 'Philadelphia', lat: 39.95, lon: -75.17, year: '1730–1731', note: "Franklin's Gazette reported several lodges on 8 December 1730. St. John's Lodge at the Tun Tavern has records from 24 June 1731. The Antients' Provincial Grand Lodge later warranted Lodge No. 39 at Alexandria.", kind: 'lodge' },
    { id: 'boston', name: 'Boston', lat: 42.36, lon: -71.06, year: '1733', note: "St. John's Lodge, first called First Lodge, was constituted by Henry Price on 30 July 1733. The Lodge of St. Andrew was chartered by Scotland on 30 November 1756.", kind: 'lodge' },
    { id: 'savannah', name: 'Savannah', lat: 32.08, lon: -81.09, year: '1734', note: "Solomon's Lodge No. 1 was organized in February 1734. Sources differ on 10 February and 21 February. It claims to be the oldest continuously operating English-constituted lodge in the Western Hemisphere.", kind: 'lodge' },
    { id: 'charleston', name: 'Charleston', lat: 32.78, lon: -79.93, year: '1735 / 1801', note: "Solomon's Lodge No. 1 dates to 1735; a newspaper notice of its meeting is from October 1736. The first Supreme Council of the Scottish Rite opened here on 31 May 1801. La Candeur, a French-language lodge, was founded in 1796.", kind: 'lodge' },
    { id: 'portsmouth', name: 'Portsmouth, N.H.', lat: 43.07, lon: -70.76, year: '1734 or 1736', note: "St. John's Lodge No. 1 is dated 1736 by its later charter preamble and by the Grand Lodge of New Hampshire. Some older references give 1734. It claims continuous operation.", kind: 'lodge' },
    { id: 'fredericksburg', name: 'Fredericksburg', lat: 38.30, lon: -77.46, year: '1752', note: 'George Washington was initiated here in 1752. The lodge worked for a time without a charter and later accepted one from Scotland.', kind: 'lodge' },
    { id: 'alexandria', name: 'Alexandria / Jones Point', lat: 38.79, lon: -77.04, year: '1783 / 1791', note: 'Lodge No. 39 was warranted by the Pennsylvania Antients on 3 February 1783 and became Alexandria Lodge No. 22 under Virginia in 1788. The south cornerstone was laid at Jones Point on 15 April 1791.', kind: 'focus' },
    { id: 'calcutta', name: 'Calcutta', lat: 22.57, lon: 88.36, year: '1729', note: 'A Provincial Grand Lodge for India was authorized in 1729. The independent Grand Lodge of India was constituted in 1961.', kind: 'spread' },
    { id: 'gibraltar', name: 'Gibraltar', lat: 36.14, lon: -5.35, year: '1728', note: 'An early lodge outside Britain, often dated 1728 or 1729 in lodge lists.', kind: 'spread' },
    { id: 'jamaica', name: 'Jamaica', lat: 18.02, lon: -76.80, year: '1730s–1740s', note: 'Caribbean lodges followed trade and military postings. Irish and English warrants both appear in the islands.', kind: 'spread' },
    { id: 'halifax', name: 'Halifax', lat: 44.65, lon: -63.57, year: '1750', note: "St. Andrew's Lodge in Halifax is commonly dated 1750. Canadian grand lodges later became sovereign, beginning with the Grand Lodge of Canada in 1855.", kind: 'spread' },
    { id: 'sydney', name: 'Sydney', lat: -33.87, lon: 151.21, year: '1803 onward', note: 'Australian lodges grew under British warrants. Colonial grand lodges formed in the later nineteenth century, including New South Wales in the 1880s.', kind: 'spread' },
    { id: 'capetown', name: 'Cape Town', lat: -33.92, lon: 18.42, year: '1772', note: 'A Dutch lodge was founded at the Cape in 1772. English lodges followed after British occupation.', kind: 'spread' },
  ];

  const LINKS = [
    { from: 'london', to: 'dublin', label: 'Ireland 1725', highlight: false },
    { from: 'london', to: 'paris', label: 'France, mid-1720s', highlight: false },
    { from: 'edinburgh', to: 'boston', label: 'St. Andrew 1756', highlight: false },
    { from: 'london', to: 'philadelphia', label: 'Coxe 1730; Antients 1761', highlight: true },
    { from: 'london', to: 'boston', label: 'Price 1733', highlight: false },
    { from: 'london', to: 'savannah', label: 'Georgia lodge 1734', highlight: false },
    { from: 'london', to: 'charleston', label: 'Solomon\'s 1735', highlight: false },
    { from: 'boston', to: 'portsmouth', label: 'Portsmouth 1736', highlight: false },
    { from: 'philadelphia', to: 'alexandria', label: 'Lodge No. 39, 1783', highlight: true },
    { from: 'london', to: 'calcutta', label: 'India 1729', highlight: false },
    { from: 'london', to: 'gibraltar', label: 'Gibraltar', highlight: false },
    { from: 'dublin', to: 'jamaica', label: 'Irish warrants', highlight: false },
    { from: 'london', to: 'halifax', label: 'Canada', highlight: false },
    { from: 'london', to: 'sydney', label: 'Australia', highlight: false },
    { from: 'paris', to: 'charleston', label: 'French degrees / La Candeur', highlight: false },
    { from: 'alexandria', to: 'fredericksburg', label: 'Virginia lodges', highlight: false },
  ];

  const LAND = [
    [[-168,65],[-140,70],[-95,72],[-80,73],[-60,60],[-55,52],[-67,45],[-70,42],[-74,40],[-76,35],[-81,31],[-81,25],[-90,29],[-97,26],[-97,16],[-87,13],[-83,9],[-77,8],[-81,25],[-80,32],[-75,35],[-70,42],[-67,45],[-60,47],[-56,52],[-64,60],[-78,62],[-95,60],[-110,58],[-125,50],[-130,54],[-140,60],[-153,58],[-165,64],[-168,65]],
    [[-80,8],[-77,7],[-70,12],[-62,10],[-60,5],[-50,0],[-35,-5],[-35,-8],[-40,-20],[-48,-28],[-52,-33],[-58,-38],[-65,-45],[-68,-55],[-75,-52],[-74,-42],[-72,-30],[-71,-18],[-77,-12],[-80,-5],[-79,0],[-80,8]],
    [[-10,36],[-9,42],[-8,43],[-2,43],[3,42],[3,46],[-1,49],[-5,50],[-5,58],[-2,58],[2,51],[5,52],[8,54],[8,57],[10,58],[12,56],[12,55],[10,54],[14,54],[19,54],[21,56],[24,60],[25,65],[28,71],[20,70],[12,66],[5,62],[5,58],[8,57],[10,54],[8,54],[4,52],[0,51],[-5,50],[-5,43],[-9,42],[-10,36]],
    [[-17,21],[-16,28],[-10,31],[-6,35],[10,37],[11,33],[20,32],[25,32],[32,31],[34,28],[43,12],[51,12],[43,-1],[40,-10],[35,-20],[32,-26],[28,-33],[18,-34],[12,-17],[9,-1],[9,4],[5,4],[-5,5],[-8,4],[-16,12],[-17,15],[-17,21]],
    [[28,41],[32,31],[34,28],[43,12],[51,12],[56,26],[60,25],[67,24],[72,21],[77,8],[80,6],[80,10],[88,21],[92,21],[98,8],[100,6],[104,1],[109,1],[109,7],[105,10],[109,14],[109,20],[120,22],[122,30],[122,37],[128,35],[129,42],[132,43],[135,35],[140,36],[142,45],[145,43],[142,50],[135,45],[130,42],[128,38],[126,35],[122,30],[120,22],[110,20],[108,16],[105,10],[100,13],[98,8],[97,16],[94,16],[92,21],[88,22],[80,15],[77,8],[72,21],[67,24],[60,25],[56,26],[48,30],[44,38],[40,41],[36,36],[28,41]],
    [[113,-22],[114,-28],[115,-34],[118,-35],[123,-34],[129,-32],[136,-35],[140,-38],[145,-38],[150,-37],[153,-28],[153,-25],[146,-19],[145,-15],[142,-11],[136,-12],[132,-12],[129,-14],[125,-14],[114,-22],[113,-22]],
    [[166,-46],[168,-44],[174,-41],[178,-38],[178,-37],[175,-37],[174,-41],[168,-46],[166,-46]],
  ];

  const svg = document.getElementById('masonry-map');
  const detail = document.getElementById('map-detail');
  const W = 1000, H = 500;

  function xy(lon, lat) {
    return [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
  }

  function el(name, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  }

  LAND.forEach((ring) => {
    const d = ring.map((p, i) => {
      const [x, y] = xy(p[0], p[1]);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ') + ' Z';
    svg.appendChild(el('path', { d, class: 'land' }));
  });

  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  LINKS.forEach((link) => {
    const a = byId[link.from], b = byId[link.to];
    const [x1, y1] = xy(a.lon, a.lat);
    const [x2, y2] = xy(b.lon, b.lat);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - Math.min(40, Math.abs(x2 - x1) * 0.12);
    svg.appendChild(el('path', {
      d: `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`,
      class: link.highlight ? 'link highlight' : 'link',
    }));
  });

  const picks = document.getElementById('map-picks');

  function show(node) {
    detail.innerHTML = '<b>' + node.name + '</b><span>' + node.year + '</span><p>' + node.note + '</p>';
    svg.querySelectorAll('.node').forEach((n) => n.classList.toggle('on', n.dataset.id === node.id));
    picks.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === node.id));
  }

  NODES.forEach((node) => {
    const [x, y] = xy(node.lon, node.lat);
    const g = el('g', { class: 'node' + (node.kind === 'focus' ? ' focus' : ''), 'data-id': node.id, tabindex: '0', role: 'button', 'aria-label': node.name });
    g.appendChild(el('circle', { cx: x, cy: y, r: 11, fill: 'transparent', stroke: 'none' }));
    g.appendChild(el('circle', { cx: x, cy: y, r: node.kind === 'focus' ? 8 : 6 }));
    const label = el('text', { x: x + 9, y: y + 4 });
    label.textContent = node.name;
    g.appendChild(label);
    g.addEventListener('click', () => show(node));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(node); } });
    svg.appendChild(g);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = node.id;
    btn.textContent = node.name;
    btn.addEventListener('click', () => show(node));
    picks.appendChild(btn);
  });

  show(byId.alexandria);
})();
