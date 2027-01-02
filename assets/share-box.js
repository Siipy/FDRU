/* The "share your picture" panel, used after the quiz (quiz.js) and after a sign-up (card.js): a preview that builds
   itself up, a story / square switch, buttons to share or save the picture, and the link with a copy button.
   The picture is drawn on the visitor's own device by share-art.js. Nothing leaves it until they press a button.

   const box = ShareBox(element, {
     draw(canvas, { format, scale })   draws the picture and returns the function that redraws it part-way (share-art.js)
     link(), text(), alt()             the link to pass on, the message that goes with it, the picture in words
     file                              file name, without the size and .png
     labels: { story, square, share, save, copy, copied, saved, hold, tip, privacy }
     extra                             element with the owner's own options (show my score, first name, country)
     onShare(method, format)           method: image / save / whatsapp / link, for the statistics
   });
   box.refresh()                       draw again after one of those options has changed; refresh(true) replays the opening */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, SECONDS = 2.4;
  // browsers inside apps such as Instagram can't download files, but a finger held on a picture often saves it
  const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|\bLine\/|TikTok|musical_ly|Bytedance|Snapchat|; wv\)/i.test(navigator.userAgent);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };
  const canShare = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (_) { return false; } })();

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {} // blocked or missing: the older way
    const t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} t.remove(); return ok;
  }

  window.ShareBox = (root, o) => {
    const T = o.labels, pic = el('div', 'sbox-pic'), canvas = el('canvas'), img = el('img'), side = el('div', 'sbox-side'), foot = el('div', 'sbox-foot');
    let format = matchMedia('(max-width: 760px)').matches ? 'story' : 'square', file = null, making = null, turn = 0, address = '', frame = 0, played = RM, redraw = null, watching = false;

    canvas.setAttribute('role', 'img'); img.hidden = true; pic.append(canvas, img);
    const sizes = el('div', 'sbox-sizes'), kinds = ['story', 'square'].map(f => { const b = button('', T[f]); b.addEventListener('click', () => { if (format === f) return; format = f; played = true; refresh(); }); sizes.append(b); return [f, b]; });
    sizes.setAttribute('role', 'group');
    const share = button('sbox-btn main', T.share), save = button('sbox-btn' + (canShare ? '' : ' main'), T.save), whatsapp = el('a', 'sbox-btn', 'WhatsApp');
    whatsapp.target = '_blank'; whatsapp.rel = 'noopener';
    const go = el('div', 'sbox-go'); go.append(...(canShare ? [share] : []), save, whatsapp);
    const row = el('div', 'sbox-link'), shown = el('span'), copy = button('', T.copy); row.append(shown, copy);
    const msg = el('p', 'sbox-msg'); msg.setAttribute('role', 'status');
    side.append(sizes, ...(o.extra ? [o.extra] : []), go, el('p', 'sbox-note', T.tip), msg);
    foot.append(row, el('p', 'sbox-note', T.privacy));
    const inner = el('div', 'sbox-in'); inner.append(pic, side, foot); root.classList.add('sbox'); root.replaceChildren(inner);
    const say = t => { msg.textContent = t || ''; };

    // The full-size file is made ahead of time, because browsers only open the share sheet straight from a tap.
    function make() {
      const mine = ++turn; file = null;
      making = new Promise(done => setTimeout(() => {
        if (mine !== turn) return done(null);
        const c = document.createElement('canvas'); o.draw(c, { format, scale: 1 });
        c.toBlob(blob => {
          if (mine !== turn || !blob) return done(null);
          file = new File([blob], o.file + '-' + format + '.png', { type: 'image/png' });
          URL.revokeObjectURL(address); img.src = address = URL.createObjectURL(file); // a real picture on top of the canvas, so it can be held, dragged or saved
          img.hidden = false; canvas.setAttribute('aria-hidden', 'true'); done(file);
        }, 'image/png');
      }, 30));
      return making;
    }
    const ready = async () => { for (let i = 0; i < 9 && !file; i++) await (making || make()); return file; }; // null if the browser can't make one

    function refresh(replay) {
      if (replay && !RM) played = watching = false;
      cancelAnimationFrame(frame); turn++; file = making = null; img.hidden = true; say('');
      kinds.forEach(([f, b]) => b.setAttribute('aria-pressed', String(f === format)));
      root.dataset.format = format;
      img.alt = o.alt(); canvas.setAttribute('aria-label', o.alt()); canvas.removeAttribute('aria-hidden');
      shown.textContent = o.link().replace(/^https?:\/\/|\/$/g, '');
      whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(o.text() + ' ' + o.link());
      const size = window.ShareArt.SIZES[format]; pic.style.aspectRatio = size.join('/');
      redraw = o.draw(canvas, { format, scale: Math.min(1, (pic.clientWidth || 320) * Math.min(2, window.devicePixelRatio || 1) / size[0]) });
      if (played) make(); else open();
    }
    // the opening animation, once, when the preview comes into view
    function open() {
      redraw(0);
      if (watching) return; watching = true;
      const play = () => {
        if (played) return; played = true; let t0 = 0;
        const step = now => { t0 = t0 || now; const p = Math.min(1, (now - t0) / 1000 / SECONDS); redraw(p); if (p < 1) frame = requestAnimationFrame(step); else make(); };
        frame = requestAnimationFrame(step);
      };
      if (!('IntersectionObserver' in window)) return play();
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); play(); } }, { threshold: .35 });
      io.observe(pic);
    }

    async function download() {
      if (IN_APP) return say(T.hold);
      const f = await ready(), a = el('a'); if (!f) return say(T.hold);
      a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); say(T.saved);
    }
    share.addEventListener('click', async () => {
      const f = file || await ready(); if (!f) return say(T.hold);
      try { await navigator.share({ files: [f], text: o.text() + ' ' + o.link() }); o.onShare('image', format); }
      catch (e) { if (e && e.name !== 'AbortError') download(); } // closing the share sheet is not an error
    });
    save.addEventListener('click', () => { download(); o.onShare('save', format); });
    whatsapp.addEventListener('click', () => o.onShare('whatsapp', format));
    copy.addEventListener('click', async () => { say(await copyText(o.link()) ? T.copied : o.link()); o.onShare('link', format); });
    refresh();
    return { refresh };
  };
})();
