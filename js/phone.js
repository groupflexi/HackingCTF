/* gada.priyank - Mango Phone: home screen, Messages (SMS codes), Scan (QR passwords), Authenticator (TOTP). */
(function () {
  'use strict';
  const HH = window.HH;

  const GUEST_PASSWORD = 'guest-lab-4471';

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function svg(html, size = 30) {
    return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${html}</svg>`;
  }

  // Mango logo: a mango shape with a leaf.
  const MANGO_LOGO =
    '<svg viewBox="0 0 64 64" width="44" height="44">' +
    '<path d="M34 20c12 0 20 9 20 20s-8 16-18 16-18-4-18-16c0-10 8-20 16-20z" fill="#ffb020"/>' +
    '<path d="M34 20c-4-2-6-6-5-10 3 0 6 2 7 5" fill="none" stroke="#2f9e44" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M32 22c2-4 6-6 10-6-2 4-6 6-10 6z" fill="#37b24d"/>' +
    '<ellipse cx="26" cy="34" rx="4" ry="6" fill="#ffd86b" opacity=".7"/>' +
    '</svg>';

  const APPS = [
    { id: 'messages', label: 'Messages', bg: 'linear-gradient(145deg,#5ee37a,#1fbf4a)',
      icon: svg('<path d="M8 12a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H22l-8 6v-6h-0a6 6 0 0 1-6-6z"/>') },
    { id: 'scan', label: 'Scan', bg: 'linear-gradient(145deg,#8e9aaf,#4b5566)',
      icon: svg('<path d="M10 18V12a2 2 0 0 1 2-2h6M30 10h6a2 2 0 0 1 2 2v6M38 30v6a2 2 0 0 1-2 2h-6M18 38h-6a2 2 0 0 1-2-2v-6"/><path d="M16 24h16"/>') },
    { id: 'auth', label: 'Authenticator', bg: 'linear-gradient(145deg,#6ab0ff,#1e6fe0)',
      icon: svg('<path d="M24 6l14 5v10c0 9-6 16-14 20-8-4-14-11-14-20V11z"/><circle cx="24" cy="22" r="4"/><path d="M24 26v5"/>') },
    { id: 'settings', label: 'Settings', bg: 'linear-gradient(145deg,#c9ced6,#8a919c)',
      icon: svg('<circle cx="24" cy="24" r="6"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M11 37l4-4M33 15l4-4"/>') }
  ];

  // Deterministic fake QR pattern so each code looks the same on every visit.
  function qrSvg(seed) {
    let s = seed;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    let cells = '';
    for (let y = 0; y < 21; y++) {
      for (let x = 0; x < 21; x++) {
        const corner = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
        if (corner || rnd() > 0.55) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      }
    }
    return `<svg viewBox="0 0 21 21" class="ph-qr-svg" shape-rendering="crispEdges"><rect width="21" height="21" fill="#fff"/><g fill="#111">${cells}</g></svg>`;
  }

  const QR_CODES = [
    { id: 'guest', title: 'GuestNet router sticker', payload: 'WIFI:S:GuestNet;T:WPA;P:' + GUEST_PASSWORD + ';;', seed: 7 },
    { id: 'menu', title: 'Cafe menu', payload: 'https://menu.cafefree.example/today', seed: 42 }
  ];

  // Sends a text to the phone. Called by the browser when a code is generated.
  HH.sendSms = function (from, text) {
    HH.session.sms.unshift({ from, text, time: new Date() });
    HH.notify({ app: 'Mango Messages', title: from, body: 'New message. Open Messages on Mango Phone to read it.', timeout: 6000 });
    document.dispatchEvent(new CustomEvent('hh:sms'));
  };

  HH.openPhone = function () {
    if (HH.focusIfOpen('phone')) return;
    const body = el('div', 'phone-host');
    HH.makeWindow('phone', 'Mango Phone', body, { w: 340, h: 660, onClose: cleanup });
    render(body);
  };

  // Timers and listeners for the current screen. The status-bar clock lives outside these.
  let timers = [];
  let onSms = null;
  let statusTimer = null;
  function cleanup() {
    timers.forEach(clearInterval);
    timers = [];
    if (onSms) document.removeEventListener('hh:sms', onSms);
    onSms = null;
  }

  function render(host) {
    host.innerHTML = '';
    const frame = el('div', 'phone');
    const notch = el('div', 'ph-notch');
    const screen = el('div', 'ph-screen');
    frame.append(notch, screen);
    host.append(frame);

    const status = el('div', 'ph-status');
    const statusTime = el('span', '', '');
    status.append(statusTime, el('span', '', '●●●  ▮'));
    const content = el('div', 'ph-content');
    screen.append(status, content);

    const tickStatus = () => {
      statusTime.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    tickStatus();
    if (statusTimer) clearInterval(statusTimer);
    statusTimer = setInterval(tickStatus, 15000);

    function goHome() {
      showHome();
    }

    function showHome() {
      cleanup();
      content.innerHTML = '';
      const home = el('div', 'ph-home');
      const logo = el('div', 'ph-logo');
      logo.innerHTML = MANGO_LOGO;
      logo.append(el('div', 'ph-logo-name', 'Mango'));
      home.append(logo);
      const grid = el('div', 'ph-grid');
      APPS.forEach(app => {
        const b = el('button', 'ph-app');
        const ic = el('div', 'ph-app-icon');
        ic.style.background = app.bg;
        ic.innerHTML = app.icon;
        b.append(ic, el('div', 'ph-app-label', app.label));
        b.addEventListener('click', () => open(app.id));
        grid.append(b);
      });
      home.append(grid);
      content.append(home);
    }

    function header(title) {
      const h = el('div', 'ph-header');
      const back = el('button', 'ph-back', '‹ Home');
      back.addEventListener('click', goHome);
      h.append(back, el('div', 'ph-title', title));
      return h;
    }

    function open(id) {
      cleanup();
      content.innerHTML = '';
      if (id === 'messages') openMessages();
      else if (id === 'scan') openScan();
      else if (id === 'auth') openAuth();
      else openSettings();
    }

    function openSettings() {
      content.append(header('Settings'));
      const list = el('div', 'ph-list');
      list.append(el('div', 'ph-row', 'Mango ID: gada.priyank'), el('div', 'ph-row', 'Wi-Fi: GuestNet (saved)'), el('div', 'ph-row', 'Storage: 48 GB free'));
      content.append(list);
    }

    function openMessages() {
      content.append(header('Messages'));
      const list = el('div', 'ph-list msgs');
      content.append(list);
      const renderMsgs = () => {
        list.innerHTML = '';
        if (!HH.session.sms.length) {
          list.append(el('div', 'ph-empty', 'No messages yet. Verification codes appear here.'));
          return;
        }
        HH.session.sms.forEach(m => {
          const row = el('div', 'ph-thread');
          row.append(el('div', 'ph-from', m.from), el('div', 'ph-time', m.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })));
          row.append(el('div', 'ph-bubble', m.text));
          list.append(row);
        });
      };
      renderMsgs();
      onSms = () => renderMsgs();
      document.addEventListener('hh:sms', onSms);
    }

    function openScan() {
      content.append(header('Scan'));
      const view = el('div', 'ph-viewfinder');
      view.append(el('div', 'ph-scanline'));
      view.append(el('div', 'ph-scan-hint', 'Point at a code, then tap it below'));
      content.append(view);
      const list = el('div', 'ph-list');
      content.append(list);
      const result = el('div', 'ph-result');
      content.append(result);

      QR_CODES.forEach(code => {
        const card = el('button', 'ph-qr-card');
        const pic = el('div', 'ph-qr');
        pic.innerHTML = qrSvg(code.seed);
        card.append(pic, el('div', 'ph-qr-title', code.title));
        card.addEventListener('click', () => showScanResult(code, result));
        list.append(card);
      });
    }

    function showScanResult(code, box) {
      box.innerHTML = '';
      if (code.id === 'guest') {
        box.append(el('div', 'ph-result-title', 'Wi-Fi network found'));
        box.append(el('div', 'ph-row', 'Network: GuestNet'));
        box.append(el('div', 'ph-row', 'Security: WPA2'));
        box.append(el('div', 'ph-row ph-pw', 'Password: ' + GUEST_PASSWORD));
        box.append(el('div', 'ph-row', 'Flag: FLAG{qr_scanned}'));
      } else {
        box.append(el('div', 'ph-result-title', 'Website'));
        box.append(el('div', 'ph-row', code.payload));
      }
    }

    function openAuth() {
      content.append(header('Authenticator'));
      const list = el('div', 'ph-list');
      content.append(list);

      const acct = el('div', 'ph-auth');
      const info = el('div', 'ph-auth-info');
      info.append(el('div', 'ph-auth-issuer', 'Tweet'), el('div', 'ph-auth-user', 'admin_lab'));
      const codeRow = el('div', 'ph-auth-code-row');
      const code = el('div', 'ph-auth-code', '------');
      const ring = el('div', 'ph-ring');
      codeRow.append(code, ring);
      acct.append(info, codeRow);
      list.append(acct);
      list.append(el('div', 'ph-empty', 'Codes refresh every 30 seconds.'));

      let lastStep = -1;
      const update = async () => {
        const now = Date.now();
        const left = 30 - (Math.floor(now / 1000) % 30);
        ring.textContent = left + 's';
        ring.style.setProperty('--p', String(left / 30));
        const step = Math.floor(now / 30000);
        if (step !== lastStep) {
          lastStep = step;
          const c = await HH.totp(HH.TWEET_TOTP_SECRET, now);
          code.textContent = c ? c.slice(0, 3) + ' ' + c.slice(3) : 'unavailable';
        }
      };
      update();
      timers.push(setInterval(update, 1000));
    }

    showHome();
  }

  HH.phoneCleanup = function () {
    cleanup();
    if (statusTimer) clearInterval(statusTimer);
    statusTimer = null;
  };
})();
