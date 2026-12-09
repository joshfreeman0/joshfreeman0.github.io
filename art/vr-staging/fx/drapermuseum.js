/* John Draper Exhibition (staging, Nov 28 2026). Upgrades the Cap'n Crunch
   Phreaking Lab into a walk-through museum on the open ground north of the
   Bridgewater launch pad (same t30site mount, ?spot=phreaklab / draper).
   Chapter panels and the "What I'm Building" bench are taken from John Draper's
   own account (new.johndraper.us, Nov 2026), quoted or paraphrased accurately.
   No email address, no private client names, no home address. Period props only;
   his site's AI-generated pictures are not used. Lean for Quest: one merged
   parts() mesh plus canvas panels. Replaces FPX.phreaklab.build. */
(function () {
  'use strict';
  const FPX = window.FPX = window.FPX || {};
  const FY = 0.25, W = 14, D = 22, H = 4.0, FOOT = "In John's own words, 2026";
  const LX = -W / 2 + 0.38, RX = W / 2 - 0.38, BZ = -D + 0.18, RY = Math.PI / 2;
  const WHO = [{t: 'John Draper', s: 'title', k: 0.9}, {t: "Explorer \u00b7 Hacker \u00b7 Programmer \u00b7 Author \u00b7 Radio Amateur", s: 'sub', k: 0.72},
    {t: "Some people know him as Cap'n Crunch. Some know him as the guy with the blue box. A few know him as the guy who still spends his nights watching the ionosphere to figure out if he can bounce a radio signal off it."},
    {t: 'All of that is true, he writes, and none of it is the whole story.'}];
  const CH1 = [{t: '1 \u00b7 The Early Years', s: 'title', k: 0.78}, {t: 'Crystal sets, a Knight-Kit, and WB6EWU', s: 'sub', k: 0.8},
    {t: 'Long before the blue box, there was a kid with a screwdriver. He took apart radios and built crystal sets \u2014 no battery, no amplifier, just a coil, a crystal detector and an earpiece, pulling a signal straight out of the air. That was the first time he understood, physically, that information was just riding on a wave, waiting for someone curious enough to go find it.'},
    {t: 'Around 1961, at the thrift shop on Travis Air Force Base, he talked his mom into buying a six-dollar Knight-Kit wireless broadcaster. It transmitted on the AM band. A long-wire antenna did not carry far; the signal carried surprisingly far along the power lines. That, he says, was his first real foray into transmitting.'},
    {t: 'By the early 1960s, still in high school, he had a ham radio license and the call sign WB6EWU.'}];
  const CH2 = [{t: '2 \u00b7 United States Air Force', s: 'title', k: 0.72}, {t: 'Keesler, Alaska, and GATR in Maine', s: 'sub', k: 0.85},
    {t: 'He joined the Air Force by choice, not by the draft, and asked for electronics, radio communications and radar \u2014 anything that put him inside the equipment. Basic training turned up a degenerative spine condition; a try at pilot training ended over eyesight. He went in enlisted, trained in electronics at Keesler Air Force Base, and spent his last two and a half years on the job.'},
    {t: 'That job ended with orders to Indian Mountain Air Force Station, Alaska, from 1966 to 1967 \u2014 the worst assignment the Air Force could have handed him, he writes. From there he went to Maine: first radar systems, then GATR (Ground Air Transmitter Receiver), keeping airborne pilots and ground operations in contact. That is where his four years in the Air Force came to a close.'}];
  const CH3 = [{t: '3 \u00b7 2600 Hz and the whistle', s: 'title', k: 0.72}, {t: "A cereal-box whistle, and a network with rules", s: 'sub', k: 0.8},
    {t: "After the Air Force, the telephone network became the next enormous machine to figure out \u2014 one of the largest engineered systems humans have ever built, and almost nobody who used it every day understood what was happening underneath."},
    {t: "A toy whistle, free in boxes of Cap'n Crunch cereal, happened to produce a tone at exactly 2600 Hz: the tone AT&T's long-distance network used internally to signal that a trunk line was free. Blow the stand's whistle to hear that pitch."},
    {t: 'The whistle, he writes, was not the real discovery. Anyone can learn a trick. The discovery was realizing that a nationwide phone network was actually just a system with rules \u2014 and that if you learned the rules, you could have a conversation with the machine instead of just using it.'}];
  const CH4 = [{t: '4 \u00b7 Phone phreaking and the blue box', s: 'title', k: 0.68}, {t: 'A community, and a tone generator', s: 'sub'},
    {t: 'He was not the only one who had figured out the phone system had a back door. A small, scattered community of phone phreaks was already trading what they knew about tones, trunk lines and switching equipment, mostly by word of mouth. It was early hacking culture before anyone called it that.'},
    {t: 'The blue box grew out of that community: a small device that could generate 2600 Hz and the multi-frequency (MF) digits the network used for routing, played through an acoustic coupler. Press the replica keys to hear the historical tone pairs. KP starts a number, ST ends it.'},
    {t: "These tones no longer control any phone network: today's networks signal on separate digital channels.", s: 'small', c: '#ffe9a8'}];
  const CH5 = [{t: '5 \u00b7 Steve Wozniak and Steve Jobs', s: 'title', k: 0.68}, {t: 'Esquire, KPFA, and Homebrew', s: 'sub'},
    {t: 'In October 1971, Esquire published Ron Rosenbaum\'s article "Secrets of the Little Blue Box." In 1973, KPFA invited John on the air to talk about it, and he demonstrated a blue box live. A young Steve Wozniak happened to be listening. Steve Jobs had a copy of the article; Woz called and told him to tune in.'},
    {t: "Wozniak contacted the station, and John ended up with Steve's phone number at his dorm at UC Berkeley. That call has been told and retold since; there is even a documentary about it, The Secret History of Hacking. They have been close friends ever since."},
    {t: "On March 5, 1975, the Homebrew Computer Club held its first meeting in Gordon French's garage in Menlo Park \u2014 about 32 people. It is also the meeting Steve Wozniak attended, after John told him about a club he had never heard of. Wozniak built his own digital blue box. John writes: he did not build Apple, but he was part of the world that helped produce the people who did."}];
  const CH6 = [{t: '6 \u00b7 The bust and the first case', s: 'title', k: 0.7}, {t: 'The FBI investigation; Lompoc is still to come', s: 'sub', k: 0.8},
    {t: "A digital blue box sold by Wozniak led to trouble cards at the phone company and, eventually, to an FBI investigation that made the first documented link between the \"Captain Crunch\" of the Esquire article and John. He was arrested, released on his own recognizance, and in the end that first case cost him five years of probation and a $5,000 fine."},
    {t: 'A later probation matter led to a meeting in San Francisco with the FBI, telco security and members of the military brass. He was cooperative, he writes, because he was not being asked to give anyone up. What they wanted to know was how someone could reach AUTOVON, the military\'s internal telephone network, from an ordinary subscriber phone.'},
    {t: 'The story continues from here \u2014 more of what happened is still coming, in John\'s own words. The investigation is told in more detail in Phil Lapsley\'s book Exploding the Phone (2013).', s: 'small'}];
  const CH7 = [{t: '7 \u00b7 Personal computing and EasyWriter', s: 'title', k: 0.65}, {t: 'From exploring the network to building software', s: 'sub', k: 0.8},
    {t: 'Somewhere in there, he writes, he stopped only exploring technology and started building it. EasyWriter was one of the first word processors available for personal computers \u2014 real, shipped software that people used to actually get work done, at a moment when "personal computer" itself was still a new and slightly ridiculous idea to most people.'},
    {t: 'That is the point of the chapter: the same person who spent years figuring out how to talk to a phone network by ear turned around and wrote software real people relied on. Exploring and building were never two different phases of his life. They were always the same instinct pointed in different directions.', s: 'quote'}];
  const CH89 = [{t: '8\u20139 \u00b7 Hacker culture, PGP and the cypherpunks', s: 'title', k: 0.6}, {t: 'Conferences, Pretty Good Privacy, and Clipper', s: 'sub', k: 0.8},
    {t: 'The small phone-phreak community did not stay small. It grew into a much bigger hacker culture, with its own conferences, gatherings and arguments about ethics and curiosity. John has spent a lot of years on planes and in conference halls because of it.'},
    {t: 'Around June 1991 \u2014 right as Apple shipped System 7 \u2014 he got hold of a freshly released piece of software called PGP, Pretty Good Privacy, written by Phil Zimmermann, and volunteered to get it running on the Macintosh. Two years later, the government tried to push through the Clipper Chip, a proposal that would have given federal agencies a backdoor key to any encrypted call or file. PGP, he writes, was already the obvious answer: strong encryption that put the keys in your own hands, not in a government escrow vault.'},
    {t: 'That work put him in the orbit of the cypherpunks. His story, he says, did not end with the blue box.'}];
  const WW = [{t: "What I'm Building \u00b7 WaveWatch", s: 'title', k: 0.7}, {t: 'Where can I communicate right now, and why?', s: 'sub', k: 0.85},
    {t: 'He has been asking some version of that question since he was a teenager hunched over a DX-100 and an ARC-5 receiver, trying to figure out why he could raise Japan one night and hear nothing but static the next. The ionosphere is not a fixed ceiling \u2014 it shifts hour by hour with the sun and the seasons.'},
    {t: 'WaveWatch is his answer now: not just another static MUF chart, but something that watches the ionosphere the way he used to watch a signal meter, using solar data (SFI, Kp, the A-index), SDR observations and machine learning. It is a live web app at wavewatch.online \u2014 open to anyone, with a ham-radio mode for licensed operators.'},
    {t: 'He also works with Meshtastic, an open-source off-grid LoRa mesh for short text messages that does not depend on cell towers, Wi-Fi or the internet.'}];
  const TT = [{t: "What I'm Building \u00b7 TimeTrack&Invoice", s: 'title', k: 0.62}, {t: 'EasyWriter to the App Store', s: 'sub'},
    {t: 'TimeTrack&Invoice is a direct bridge across five decades, from EasyWriter to today: his first app on the Apple App Store, with an Android version in the works. He built it because he needed an easy way to track how long he was spending on a given project, so he could bill for it accurately. He had planned to call it just "Time Tracker," but Apple\'s App Store asked for a more distinctive name.'},
    {t: 'He has put about three months into it, in off-and-on stretches alongside WaveWatch. It is live now on the Apple App Store, and it is the app he uses every day to track and bill his own work.'}];
  const HAM = [{t: 'The WB6EWU station', s: 'sub', c: '#111'}, {t: 'A DX-100 transmitter with an ARC-5 surplus receiver on top. He built a Q multiplier to improve the receiver\'s poor selectivity. After upgrading from Novice to General, his first contact was JA1EQZ in Japan; he later worked UA0ESE in Russia, and even the South Pole, mostly Morse on an inverted-V at about 200 watts CW, using a bug key. He drifted away around 1970 and renewed the license in 2022, keeping his General class privileges after sitting the Technician exam.', s: 'small', c: '#2a2410'}];
  const BOX = [{t: 'Blue box (replica)', s: 'sub', c: '#FFD700'}, {t: 'Press a key to hear its historical MF tone pair. These tones no longer control any phone network.', s: 'small'}];
  const KEYS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['KP', '0', 'ST']];
  const QUOTE = [{t: '"I never wanted to simply use technology. I wanted to understand what was happening inside it."', s: 'quote', k: 1.15}, {t: '\u2014 John Draper', s: 'sub', k: 0.9}];

  function build(opts) { opts = opts || {}; const group = new THREE.Group(); group.name = 'fpx-phreaklab';
    const P = FPX.parts(), brick = 0x8a4b36, trim = 0xd8cdb4, wood = 0x7b5a3a, iron = 0x333333, desk = 0x5b4636;
    P.box(W + 1.4, 2.4, D + 3.2, 0, FY - 1.2, -D / 2 + 1, 0x8f8a80);
    P.box(W - 0.3, 0.04, D - 0.3, 0, FY + 0.02, -D / 2, 0x3a3f46);
    P.box(W, H, 0.3, 0, FY + H / 2, -D, brick);
    for (const s of [-1, 1]) P.box(0.3, H, D, s * (W / 2 - 0.15), FY + H / 2, -D / 2, brick);
    for (const s of [-1, 1]) P.box(W / 2 - 1.7, H, 0.3, s * (W / 4 + 0.85), FY + H / 2, -0.15, brick);
    P.box(3.4, H - 2.6, 0.3, 0, FY + 2.6 + (H - 2.6) / 2, -0.15, brick);
    P.box(W + 0.8, 0.28, D + 0.8, 0, FY + H + 0.14, -D / 2, trim);
    // crystal set (in front of chapter 1)
    P.box(0.7, 0.72, 0.45, -4.4, FY + 0.36, -5.5, desk); P.box(0.5, 0.03, 0.28, -4.4, FY + 0.74, -5.5, 0xc4a574);
    P.cyl(0.07, 0.07, 0.1, 14, -4.55, FY + 0.82, -5.5, 0xb08a4a); P.cyl(0.012, 0.012, 0.16, 6, -4.28, FY + 0.86, -5.48, 0xcccccc, 0, 0, Math.PI / 2);
    P.cyl(0.03, 0.035, 0.05, 10, -4.22, FY + 0.8, -5.42, 0x222222, Math.PI / 2);
    // Knight-Kit box beside it
    P.box(0.28, 0.16, 0.2, -3.95, FY + 0.84, -5.55, 0x3d4a28); P.cyl(0.03, 0.03, 0.04, 10, -3.95, FY + 0.94, -5.48, 0xc0c0c0);
    // whistle stand (chapter 3)
    P.box(0.12, 1.1, 0.12, -4.4, FY + 0.55, -13.5, iron); P.box(0.4, 0.05, 0.4, -4.4, FY + 1.12, -13.5, iron);
    P.cyl(0.018, 0.022, 0.1, 10, -4.4, FY + 1.2, -13.5, 0xf0c020, 0, 0, Math.PI / 2);
    // blue-box table (chapter 4)
    P.box(1.8, 0.85, 0.9, -4.2, FY + 0.42, -17.5, desk); P.box(1.9, 0.05, 1.0, -4.2, FY + 0.87, -17.5, 0x2b2b2b);
    P.box(0.62, 0.14, 0.44, -4.2, FY + 0.96, -17.5, 0x1f55c8);
    // ham desk (back left) \u2014 DX-100 + ARC-5 + bug key
    P.box(2.4, 0.06, 0.85, -3.6, FY + 0.78, -20.2, wood); for (const sx of [-1, 1]) P.box(0.06, 0.78, 0.75, -3.6 + sx * 1.15, FY + 0.39, -20.2, iron);
    P.box(0.95, 0.32, 0.48, -4.05, FY + 0.97, -20.25, 0x26292e); P.box(0.55, 0.22, 0.36, -3.15, FY + 1.16, -20.25, 0x3c3f44);
    P.cyl(0.05, 0.05, 0.03, 12, -4.05, FY + 0.99, -19.98, 0xb0b0b0, Math.PI / 2);
    P.box(0.16, 0.03, 0.1, -3.15, FY + 0.9, -19.95, 0x222); P.box(0.08, 0.02, 0.03, -3.12, FY + 0.92, -19.9, 0xc0c0c0);
    // WaveWatch / TimeTrack bench (back center-right)
    P.box(3.6, 0.06, 0.9, 2.4, FY + 0.78, -20.2, wood); for (const sx of [-1, 1]) P.box(0.06, 0.78, 0.8, 2.4 + sx * 1.7, FY + 0.39, -20.2, iron);
    P.box(0.7, 0.45, 0.12, 1.5, FY + 1.12, -20.35, 0x111618); P.box(0.36, 0.16, 0.28, 2.15, FY + 0.9, -20.15, 0x2a3036);
    P.cyl(0.16, 0.16, 0.03, 16, 2.15, FY + 1.12, -20.15, 0x8899aa, Math.PI / 2);
    P.box(0.28, 0.02, 0.18, 3.3, FY + 0.83, -20.1, 0x1a1a1a);   // TimeTrack "tablet"
    // roof mast + inverted-V above the ham desk
    P.cyl(0.05, 0.07, 7, 8, -3.6, FY + H + 3.5, -20.0, 0x9aa0a6);
    P.cyl(0.012, 0.012, 9, 4, -3.6, FY + H + 6.6, -20.0, iron, 0, 0, Math.PI / 2 - 0.35);
    // payphone on the east wall near the door
    P.box(0.12, 0.8, 0.45, W / 2 - 0.36, FY + 1.5, -2.4, 0x6d7378); P.box(0.08, 0.35, 0.12, W / 2 - 0.48, FY + 1.55, -2.2, 0x111111);
    // links pedestal in the gap between the ham desk and the building bench
    P.box(1.6, 0.9, 0.4, 0, FY + 0.45, -19.55, 0x5b4636); P.box(1.7, 0.04, 0.46, 0, FY + 0.92, -19.55, 0x2b2b2b);
    group.add(P.mesh({rough: 0.85}));

    function add(w, h, blocks, x, y, z, ry, opts) {
      const p = FPX.panel(w, h, blocks, opts || {}); p.position.set(x, y, z); if (ry) p.rotation.y = ry; group.add(p); return p; }
    const py = FY + 1.85;
    add(5.2, 0.55, [{t: 'JOHN DRAPER EXHIBITION', s: 'title', fit: true}], 0, FY + 3.35, 0.02);
    add(3.4, 0.32, [{t: "Cap'n Crunch  \u00b7  a walk-through museum", s: 'sub', fit: true, c: '#111'}], 0, FY + 2.95, 0.03, 0, {bg: '#FFD700', frame: '#7a5c12', center: true});
    add(8.2, 1.15, QUOTE, 0, FY + 3.2, -2.6, 0, {center: true, double: true, bg: '#08141b'});
    add(2.8, 2.2, WHO, LX, FY + 1.7, -2.2, RY, {foot: FOOT});
    add(3.4, 2.7, CH1, LX, py, -5.5, RY, {foot: FOOT});
    add(3.4, 2.7, CH2, LX, py, -9.5, RY, {foot: FOOT});
    add(3.4, 2.7, CH3, LX, py, -13.5, RY, {foot: FOOT});
    add(3.4, 2.7, CH4, LX, py, -17.5, RY, {foot: FOOT});
    add(3.4, 2.7, CH5, RX, py, -5.5, -RY, {foot: FOOT});
    add(3.4, 2.7, CH6, RX, py, -9.5, -RY, {foot: FOOT});
    add(3.4, 2.7, CH7, RX, py, -13.5, -RY, {foot: FOOT});
    add(3.4, 2.7, CH89, RX, py, -17.5, -RY, {foot: FOOT});
    add(5.6, 0.42, [{t: "WHAT I'M BUILDING  \u00b7  on the bench right now", s: 'title', fit: true}], 0, FY + 3.35, BZ);
    add(4.2, 2.55, WW, -3.4, FY + 1.8, BZ, 0, {foot: FOOT});
    add(4.2, 2.55, TT, 3.4, FY + 1.8, BZ, 0, {foot: FOOT});
    add(1.4, 0.85, HAM, -4.85, FY + 1.5, -20.2, RY, {bg: '#f3e6c4', frame: '#7a5c12'});
    const kpX = -4.2, kpZ = -17.5, kpY = FY + 1.04;
    const kp = FPX.panel(0.56, 0.4, [], {bg: '#1f55c8', frame: '#0e2a66', draw(g, w, h) {
      g.font = 'bold 42px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = 140 + c * 190, y = 70 + r * 140; g.fillStyle = '#e8e8e8'; g.fillRect(x - 70, y - 50, 140, 100); g.fillStyle = '#111'; g.fillText(KEYS[r][c], x, y); }
      g.fillStyle = '#f0c020'; g.fillRect(w - 230, 20, 200, h - 40); g.fillStyle = '#111'; g.fillText('2600', w - 130, h / 2); }, px: 1024});
    kp.rotation.x = -Math.PI / 2 + 0.35; kp.position.set(kpX, kpY, kpZ); group.add(kp);
    add(1.8, 0.85, BOX, kpX, FY + 1.6, kpZ - 0.9, 0, {center: true});
    add(1.2, 0.55, [{t: 'Blow the whistle', s: 'sub', c: '#111'}, {t: '2600 Hz', s: 'small', c: '#2a2410'}], -4.4, FY + 1.7, -13.28, 0, {bg: '#FFD700', frame: '#7a5c12', center: true});
    add(1.15, 0.32, [{t: 'Listen: Morse "CQ"', s: 'sub', c: '#111', fit: true}], -3.6, FY + 1.02, -19.74, 0, {bg: '#9ffcff', frame: '#2a5a66', center: true});
    const wwScr = FPX.panel(0.68, 0.42, [{t: 'WaveWatch', s: 'title', k: 0.55, fit: true}, {t: 'wavewatch.online', s: 'small', c: '#9ffcff'}], {bg: '#0a1520', frame: '#3a6a80', center: true, px: 512});
    wwScr.position.set(1.5, FY + 1.12, -20.28); group.add(wwScr);
    add(1.6, 0.55, [{t: 'Visit, watch, follow', s: 'sub', k: 0.8}, {t: 'johndraper.us  \u00b7  YouTube  \u00b7  X', s: 'small', c: '#ffe9a8'}], 0, FY + 1.52, -19.32, 0, {center: true});
    add(0.5, 0.26, [{t: 'johndraper.us', s: 'sub', c: '#111', fit: true}], -0.52, FY + 1.12, -19.32, 0, {bg: '#9ffcff', frame: '#2a5a66', center: true});
    add(0.5, 0.26, [{t: 'YouTube', s: 'sub', c: '#111', fit: true}], 0, FY + 1.12, -19.32, 0, {bg: '#FFD700', frame: '#7a5c12', center: true});
    add(0.5, 0.26, [{t: 'X', s: 'sub', c: '#111', fit: true}], 0.52, FY + 1.12, -19.32, 0, {bg: '#9ffcff', frame: '#2a5a66', center: true});

    const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.05), new THREE.MeshBasicMaterial({color: 0xffff66, transparent: true, opacity: 0.6, toneMapped: false})); hl.visible = false; group.add(hl);
    const kq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.35, 0, 0));
    const onPad = (u, v) => new THREE.Vector3(u, v, 0.004).applyQuaternion(kq).add(new THREE.Vector3(kpX, kpY, kpZ));
    let btns = null, hlT = 0;
    function press(k, pos) { if (k === '2600') FPX.audio.whistle(1.0); else FPX.audio.mf(k); hl.position.copy(pos); hl.quaternion.copy(kq); hl.visible = true; clearTimeout(hlT); hlT = setTimeout(() => { hl.visible = false; }, 180); }
    function mountButtons() { if (btns) return btns; const specs = [], e = new THREE.Euler().setFromQuaternion(kq);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const u = -0.28 + (140 + c * 190) / 1024 * 0.56, v = 0.2 - (70 + r * 140) / 731 * 0.4, p = onPad(u, v), k = KEYS[r][c];
        specs.push({x: p.x, y: p.y, z: p.z, w: 0.075, h: 0.055, rx: e.x, onClick: () => press(k, p)}); }
      { const p = onPad(0.28 - 130 / 1024 * 0.56, 0); specs.push({x: p.x, y: p.y, z: p.z, w: 0.11, h: 0.36, rx: e.x, onClick: () => press('2600', p)}); }
      specs.push({x: -4.4, y: FY + 1.7, z: -13.26, w: 1.2, h: 0.55, onClick: () => FPX.audio.whistle(1.2)});
      specs.push({x: -3.6, y: FY + 1.02, z: -19.72, w: 1.15, h: 0.32, onClick: () => FPX.audio.morse('CQ CQ DE WB6EWU')});
      specs.push({x: -0.52, y: FY + 1.12, z: -19.30, w: 0.5, h: 0.26, onClick: () => FPX.link('https://johndraper.us', 'johndraper.us')});
      specs.push({x: 0, y: FY + 1.12, z: -19.30, w: 0.5, h: 0.26, onClick: () => FPX.link('https://www.youtube.com/@jdcrunchman999', 'YouTube @jdcrunchman999')});
      specs.push({x: 0.52, y: FY + 1.12, z: -19.30, w: 0.5, h: 0.26, onClick: () => FPX.link('https://x.com/jdcrunchman', 'X @jdcrunchman')});
      specs.push({x: 1.5, y: FY + 1.12, z: -20.26, w: 0.68, h: 0.42, onClick: () => FPX.link('https://wavewatch.online', 'wavewatch.online')});
      btns = FPX.buttons(group, specs); return btns; }
    return {group, mountButtons, get buttons() { return btns; }, press,
      footprint: {x0: -W / 2 - 0.7, x1: W / 2 + 0.7, z0: -D - 0.5, z1: 2}, floorY: FY,
      walls: [{x0: -W / 2, x1: W / 2, z0: -D - 0.15, z1: -D + 0.15}, {x0: -W / 2 - 0.15, x1: -W / 2 + 0.3, z0: -D, z1: 0}, {x0: W / 2 - 0.3, x1: W / 2 + 0.15, z0: -D, z1: 0},
        {x0: -W / 2, x1: -1.7, z0: -0.3, z1: 0}, {x0: 1.7, x1: W / 2, z0: -0.3, z1: 0}],
      spawn: {x: 0, z: 5, yawDeg: 0},
      dispose() { if (btns) btns.dispose(); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); if (group.parent) group.parent.remove(group); }};
  }
  FPX.phreaklab = {build};
})();
