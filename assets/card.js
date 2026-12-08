/* Shareable member card: after joining (or opening your own invite link) a member can make a picture
   to post on Instagram or send to friends. Drawn in the visitor's own browser on a canvas: nothing is
   uploaded and nothing is stored on a server.

   What goes on the card: "I've added my star for a federal Europe", their first name only if they
   choose to show it (they typed it themselves; the box is theirs to untick), and their personal invite
   link. No email, no star number: the database deliberately never tells a member their position.

   Events: "Card opened", "Card download", "Card share" ({format: story|square, name: yes|no, method}).
   Reads window.feMember ({url, name}) set by main.js, and the fonts the page already loads. */
(function () {
  'use strict';
  var btn = document.getElementById('cardBtn');
  if (!btn || !window.HTMLDialogElement) { if (btn) btn.hidden = true; return; }

  var GOLD = '#FFCC00', INK = '#001A57', NIGHT = '#00174D', BLUE = '#003399';
  var DISPLAY = '"Unbounded", system-ui, sans-serif', BODY = '"Bricolage Grotesque", system-ui, sans-serif', SERIF = '"Instrument Serif", Georgia, serif';
  var fmt = 'story', showName = true, dlg = null, cv = null, nameBox = null, status = null;

  function track(name, extra) {
    if (window.track) window.track(name, Object.assign({ format: fmt, name: showName && member().name ? 'yes' : 'no' }, extra || {}));
  }
  function member() { return window.feMember || { url: 'https://federalise.eu/', name: '' }; }

  // a five-pointed star, point up
  function star(c, x, y, r) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.382 : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function spaced(c, text, x, y, px, align) { // letter-spaced capitals
    c.letterSpacing = px + 'px'; c.textAlign = align || 'left'; c.fillText(text, x, y); c.letterSpacing = '0px';
  }
  function wrap(c, text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }

  function draw(canvas, format) {
    var W = 1080, H = format === 'story' ? 1920 : 1080, c = canvas.getContext('2d'), m = member();
    canvas.width = W; canvas.height = H;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, NIGHT); g.addColorStop(0.55, BLUE); g.addColorStop(1, '#002A85');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // a quiet sky: small stars at fixed positions so the picture is the same every time
    var r = rng(12), i;
    for (i = 0; i < (format === 'story' ? 70 : 40); i++) {
      c.fillStyle = 'rgba(255,255,255,' + (0.12 + r() * 0.35).toFixed(2) + ')';
      star(c, r() * W, r() * H, 3 + r() * 6);
    }
    var story = format === 'story';
    var cx = W / 2, cy = story ? 760 : 335, R = story ? 330 : 180, sr = story ? 52 : 30;
    c.fillStyle = GOLD; c.textBaseline = 'alphabetic';
    c.font = '700 ' + (story ? 28 : 24) + 'px ' + DISPLAY;
    spaced(c, 'FEDERALISE EUROPE', cx, story ? 270 : 62, story ? 6 : 5, 'center');
    // the ring: eleven stars, and the twelfth, bigger, is theirs
    for (i = 0; i < 12; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 6, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      if (i === 0) { c.fillStyle = '#FFFFFF'; star(c, x, y, sr * 1.9); c.fillStyle = GOLD; star(c, x, y, sr * 1.45); }
      else { c.fillStyle = GOLD; star(c, x, y, sr); }
    }
    // headline
    var hx = 90, hw = W - 180, y0 = story ? 1230 : 650, fs = story ? 92 : 66, lh = fs * 1.12;
    c.textAlign = 'left'; c.fillStyle = '#FFFFFF'; c.font = '800 ' + fs + 'px ' + DISPLAY;
    var lines = wrap(c, "I've added my star", hw);
    lines.forEach(function (l, k) { c.fillText(l, hx, y0 + k * lh); });
    var yy = y0 + lines.length * lh;
    c.fillStyle = GOLD; c.font = 'italic 400 ' + Math.round(fs * 1.12) + 'px ' + SERIF;
    c.fillText('for a federal Europe.', hx, yy + 6);
    yy += fs * 1.2;
    if (showName && m.name) {
      c.fillStyle = 'rgba(255,255,255,.78)'; c.font = '500 ' + (story ? 38 : 32) + 'px ' + BODY;
      c.fillText('— ' + m.name, hx, yy + 14); yy += 54;
    }
    if (story) {
      c.fillStyle = 'rgba(255,255,255,.82)'; c.font = '400 40px ' + BODY;
      wrap(c, 'One veto can stop all 27 governments. Become a member too.', hw).forEach(function (l, k) { c.fillText(l, hx, 1590 + k * 54); });
    }
    // link pill
    var link = (m.url || 'https://federalise.eu/').replace(/^https?:\/\//, '').replace(/\/$/, '');
    var py = story ? 1705 : 905, ph = story ? 92 : 80;
    c.font = '700 ' + (story ? 36 : 32) + 'px ' + DISPLAY;
    var tw = Math.min(c.measureText(link).width, W - 260), pw = tw + 80;
    c.fillStyle = GOLD; c.beginPath(); c.roundRect ? c.roundRect(hx, py, pw, ph, ph / 2) : c.rect(hx, py, pw, ph); c.fill();
    c.fillStyle = INK; c.textBaseline = 'middle'; c.fillText(link, hx + 40, py + ph / 2 + 2, W - 260); c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '400 ' + (story ? 24 : 22) + 'px ' + BODY;
    c.fillText("An independent citizens' campaign. Not affiliated with the European Union.", hx, story ? 1840 : 1030);
  }

  function ready() { // make sure the site's fonts are in before drawing
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['800 40px Unbounded', '700 40px Unbounded', 'italic 400 40px "Instrument Serif"', '400 40px "Bricolage Grotesque"', '500 40px "Bricolage Grotesque"'].map(function (f) { return document.fonts.load(f); })).catch(function () {});
  }
  function render() { ready().then(function () { draw(cv, fmt); }); }

  function toBlob() { return new Promise(function (ok) { var o = document.createElement('canvas'); draw(o, fmt); o.toBlob(ok, 'image/png'); }); }
  var fileName = function () { return 'federalise-europe-star-' + fmt + '.png'; };
  function say(s) { status.textContent = s || ''; }

  function download() {
    ready().then(toBlob).then(function (b) {
      var a = document.createElement('a'), u = URL.createObjectURL(b);
      a.href = u; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      track('Card download'); say('Saved. Post it and add the link.');
    });
  }
  function share() {
    ready().then(toBlob).then(function (b) {
      var f = new File([b], fileName(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], text: member().url }).then(function () { track('Card share', { method: 'share sheet' }); }, function () {});
      } else download();
    });
  }

  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'card-dlg'; dlg.setAttribute('aria-label', 'Your shareable card');
    dlg.innerHTML =
      '<div class="card-box"><button type="button" class="card-x" aria-label="Close">×</button>' +
      '<h3>Your card</h3><p>A picture for Instagram or a message. It carries your personal link, so everyone who joins from it counts as yours.</p>' +
      '<div class="card-seg" role="group" aria-label="Size"><button type="button" data-f="story" aria-pressed="true">Story</button><button type="button" data-f="square" aria-pressed="false">Square post</button></div>' +
      '<canvas class="card-cv" aria-label="Preview of your card"></canvas>' +
      '<label class="card-name"><input type="checkbox" checked> Show my first name</label>' +
      '<div class="card-act"><button type="button" class="btn again" data-a="share">Share</button><button type="button" class="btn" data-a="dl">Download</button></div>' +
      '<p class="card-msg" aria-live="polite"></p></div>';
    document.body.appendChild(dlg);
    cv = dlg.querySelector('canvas'); status = dlg.querySelector('.card-msg'); nameBox = dlg.querySelector('input');
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.card-x')) dlg.close(); });
    dlg.querySelectorAll('.card-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        fmt = b.dataset.f; dlg.querySelectorAll('.card-seg button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        cv.classList.toggle('sq', fmt === 'square'); say(''); render();
      });
    });
    nameBox.addEventListener('change', function () { showName = nameBox.checked; render(); });
    dlg.querySelector('[data-a=dl]').addEventListener('click', download);
    dlg.querySelector('[data-a=share]').addEventListener('click', share);
  }

  btn.addEventListener('click', function () {
    if (!dlg) build();
    var has = !!member().name; nameBox.parentNode.hidden = !has; showName = has && nameBox.checked;
    say(''); render(); dlg.showModal(); track('Card opened');
  });
  window.feCardDraw = draw; // for testing
})();
