/* gada.priyank - desktop, windows, icons, taskbar and apps. */
(function () {
  'use strict';
  const HH = window.HH;

  const $ = s => document.querySelector(s);
  const desktop = $('#desktop');
  const iconsEl = $('#icons');
  const windowsEl = $('#windows');
  const taskButtons = $('#task-buttons');
  const startBtn = $('#start-btn');
  const startMenu = $('#start-menu');
  const clockEl = $('#clock');
  const pointsEl = $('#points-tray');
  const logoutBtn = $('#logout-btn');

  const openWins = [];
  let zTop = 10;
  let cascade = 0;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function focusWin(rec) {
    zTop += 1;
    rec.win.style.zIndex = zTop;
    rec.win.hidden = false;
    openWins.forEach(w => w.btn.classList.toggle('active', w === rec));
  }

  function focusIfOpen(key) {
    const rec = openWins.find(w => w.key === key);
    if (rec) focusWin(rec);
    return !!rec;
  }

  function closeWin(rec) {
    rec.win.remove();
    rec.btn.remove();
    const i = openWins.indexOf(rec);
    if (i >= 0) openWins.splice(i, 1);
    if (rec.onClose) rec.onClose();
  }

  function bindDrag(bar, win) {
    let dx = 0;
    let dy = 0;
    let dragging = false;
    bar.addEventListener('mousedown', e => {
      if (e.target.closest('.win-btn')) return;
      dragging = true;
      dx = e.clientX - win.offsetLeft;
      dy = e.clientY - win.offsetTop;
      e.preventDefault();
    });
    document.addEventListener('mousemove', e => {
      if (!dragging) return;
      win.style.left = Math.max(0, e.clientX - dx) + 'px';
      win.style.top = Math.max(0, e.clientY - dy) + 'px';
    });
    document.addEventListener('mouseup', () => { dragging = false; });
  }

  function makeWindow(key, title, content, opts = {}) {
    const win = el('div', 'win');
    const bar = el('div', 'win-bar');
    const btns = el('div', 'win-btns');
    const minB = el('button', 'win-btn', '–');
    const closeB = el('button', 'win-btn close', '✕');
    btns.append(minB, closeB);
    bar.append(el('span', 'win-title', title), btns);

    const body = el('div', 'win-body');
    body.append(content);
    win.append(bar, body);

    const off = (cascade++ % 6) * 26;
    win.style.left = (140 + off) + 'px';
    win.style.top = (50 + off) + 'px';
    win.style.width = (opts.w || 560) + 'px';
    win.style.height = (opts.h || 380) + 'px';
    windowsEl.append(win);

    const btn = el('button', 'task-btn', title);
    taskButtons.append(btn);

    const rec = { key, win, btn, onClose: opts.onClose || null };
    openWins.push(rec);

    bindDrag(bar, win);
    win.addEventListener('mousedown', () => focusWin(rec));
    minB.addEventListener('click', () => { win.hidden = true; });
    closeB.addEventListener('click', () => closeWin(rec));
    btn.addEventListener('click', () => {
      if (win.hidden) focusWin(rec);
      else if (Number(win.style.zIndex) === zTop) win.hidden = true;
      else focusWin(rec);
    });

    focusWin(rec);
    return rec;
  }

  /* ---------- Apps ---------- */

  function openTerminal() {
    const host = el('div', 'term-host');
    const rec = makeWindow(null, 'Terminal', host, { w: 720, h: 440 });
    new HH.Terminal(host, { onExit: () => closeWin(rec) });
  }

  function openTasks() {
    if (focusIfOpen('tasks')) return;

    const body = el('div', 'panel');
    const expanded = new Set();
    const messages = {};

    function render() {
      body.innerHTML = '';

      const pct = Math.min(100, Math.round((HH.state.points / HH.TOTAL_POINTS) * 100));
      body.append(el('div', '', `Points: ${HH.state.points} / ${HH.TOTAL_POINTS}`));
      const bar = el('div', 'progress');
      const fill = el('div');
      fill.style.width = pct + '%';
      bar.append(fill);
      body.append(bar);
      body.append(el('div', 'tiny', `Solved ${HH.state.solved.length} of ${HH.TASKS.length} tasks`));

      body.append(el('div', 'section', 'Objectives'));
      HH.TASKS.forEach((task, i) => {
        if (i === 0 || HH.TASKS[i - 1].level !== task.level) {
          const lvl = HH.LEVELS.find(l => l.id === task.level);
          body.append(el('div', 'level-head', `Level ${task.level}: ${lvl ? lvl.name : ''}`));
        }
        const solved = HH.isSolved(task.id);
        const card = el('div', 'task' + (solved ? ' done' : ''));
        const row = el('div', 'row');
        row.append(
          el('span', 't-title', `${solved ? '[x]' : '[ ]'} ${i + 1}. ${task.title}`),
          el('span', 'tiny', `${task.points} pts`)
        );
        card.append(row);

        card.addEventListener('click', () => {
          if (expanded.has(task.id)) expanded.delete(task.id);
          else expanded.add(task.id);
          render();
        });

        if (expanded.has(task.id)) {
          const detail = el('div', 'task-detail');
          detail.addEventListener('click', e => e.stopPropagation());
          detail.append(el('div', '', task.desc));

          if (solved) {
            detail.append(el('div', 'msg-ok', 'Solved.'));
          } else {
            detail.append(el('div', 'tiny', 'Hint: ' + task.hint));
            const form = el('div', 'flag-row');
            const input = el('input', 'flag-input');
            input.placeholder = 'FLAG{...}';
            const go = el('button', 'btn', 'Submit');
            const submit = () => {
              const r = HH.submitFlag(input.value);
              if (r.ok) messages[task.id] = { ok: true, text: `Correct! +${r.task.points} points.` };
              else if (r.reason === 'dupe') messages[task.id] = { ok: false, text: 'Already solved.' };
              else messages[task.id] = { ok: false, text: 'Wrong flag. Keep digging.' };
              render();
            };
            go.addEventListener('click', submit);
            input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
            form.append(input, go);
            detail.append(form);
            const m = messages[task.id];
            if (m) detail.append(el('div', m.ok ? 'msg-ok' : 'msg-err', m.text));
          }
          card.append(detail);
        }
        body.append(card);
      });

      body.append(el('div', 'section', 'Hacks'));
      HH.HACKS.forEach(h => {
        const un = HH.hackUnlocked(h.cmd);
        const r = el('div', 'hack');
        r.append(
          el('span', '', `${h.name} (${h.cmd})`),
          el('span', un ? 'unlocked' : 'locked', un ? 'UNLOCKED' : `${h.points} pts`)
        );
        body.append(r);
      });
    }

    const onState = () => render();
    document.addEventListener('hh:state', onState);
    render();
    makeWindow('tasks', 'Tasks', body, {
      w: 560,
      h: 500,
      onClose: () => document.removeEventListener('hh:state', onState)
    });
  }

  function openFiles() {
    if (focusIfOpen('files')) return;

    let cur = HH.HOME;
    const body = el('div', 'win-body');
    const bar = el('div', 'files-bar');
    const upBtn = el('button', 'btn', '↑ Up');
    const pathEl = el('span', 'tiny');
    bar.append(upBtn, pathEl);
    const grid = el('div', 'files-grid');
    body.append(bar, grid);

    function go(p) {
      cur = p;
      render();
    }

    function render() {
      const node = HH.getNode(cur);
      pathEl.textContent = HH.displayPath(cur);
      grid.innerHTML = '';
      if (!node || node.type !== 'dir') return;
      Object.keys(node.children).sort().forEach(name => {
        const child = node.children[name];
        const isDir = child.type === 'dir';
        const full = cur === '/' ? '/' + name : cur + '/' + name;
        const item = el('button', 'file-item', (isDir ? '▸ ' : '▪ ') + name);
        item.title = 'Double-click to open';
        item.addEventListener('dblclick', () => {
          if (isDir) go(full);
          else openViewer(full, name);
        });
        grid.append(item);
      });
    }

    upBtn.addEventListener('click', () => {
      if (cur !== '/') go(cur.replace(/\/[^/]*$/, '') || '/');
    });

    render();
    makeWindow('files', 'Files', body, { w: 560, h: 380 });
  }

  function openViewer(path, name) {
    const node = HH.getNode(path);
    const view = el('pre', 'viewer');
    if (!node) view.textContent = '(missing)';
    else if (node.restricted) view.textContent = 'Permission denied';
    else view.textContent = node.content;
    makeWindow(null, name, view, { w: 480, h: 300 });
  }

  function openIntranet() {
    if (focusIfOpen('intranet')) return;
    const body = el('div', 'panel');
    body.append(el('div', '', 'gada.priyank Lab Intranet — http://' + HH.TARGET));
    body.append(el('div', 'tiny', 'ACCESS RESTRICTED. Authorized lab staff only.'));
    body.append(el('div', '', 'Status: host unreachable from this workstation. Use the Terminal to scan the network and find it.'));
    makeWindow('intranet', 'Lab Intranet', body, { w: 540, h: 200 });
  }

  function openTrash() {
    if (focusIfOpen('trash')) return;
    const body = el('div', 'panel', 'Trash is empty. Nothing to see here, gada.priyank.');
    makeWindow('trash', 'Trash', body, { w: 360, h: 140 });
  }

  /* ---------- Icons ---------- */

  function openConnectApp() { HH.openConnect(); }
  function openPhoneApp() { HH.openPhone(); }
  function openBrowserApp() { HH.openBrowser(); }
  function openStoreApp() { HH.openStore(); }
  function openGhidraApp() { HH.openGhidra(); }
  const ghidraInstalled = () => !!HH.state.apps.ghidra;

  const ICONS = [
    { label: 'Terminal', glyph: '>_', open: openTerminal },
    { label: 'Connect @gada.priyank', svg: HH.CONNECT_ICON, open: openConnectApp },
    { label: 'Tasks', glyph: '✔', open: openTasks },
    { label: 'Files', glyph: '▤', open: openFiles },
    { label: 'GChromo', glyph: '◐', open: openBrowserApp },
    { label: 'Mango Phone', glyph: '▯', open: openPhoneApp },
    { label: 'Lab Intranet', glyph: '◎', open: openIntranet },
    { label: 'Software Center', glyph: '⬇', open: openStoreApp },
    { label: 'Ghidra', glyph: '◈', open: openGhidraApp, when: ghidraInstalled },
    { label: 'Trash', glyph: '⌫', open: openTrash }
  ];

  function renderIcons() {
    iconsEl.innerHTML = '';
    ICONS.filter(ic => !ic.when || ic.when()).forEach(ic => {
      const b = el('button', 'icon');
      const glyph = el('span', 'glyph');
      if (ic.svg) glyph.innerHTML = ic.svg;
      else glyph.textContent = ic.glyph;
      b.append(glyph, el('span', 'label', ic.label));
      b.addEventListener('click', e => {
        e.stopPropagation();
        iconsEl.querySelectorAll('.icon').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
      b.addEventListener('dblclick', () => ic.open());
      b.addEventListener('keydown', e => { if (e.key === 'Enter') ic.open(); });
      iconsEl.append(b);
    });
  }

  /* ---------- Start menu, tray, clock ---------- */

  const MENU = [
    ['Terminal', openTerminal],
    ['Connect @gada.priyank', openConnectApp],
    ['Tasks', openTasks],
    ['Files', openFiles],
    ['GChromo', openBrowserApp],
    ['Mango Phone', openPhoneApp],
    ['Lab Intranet', openIntranet],
    ['Software Center', openStoreApp],
    ['Ghidra', openGhidraApp, ghidraInstalled],
    ['Trash', openTrash],
    null,
    ['Log out', () => HH.logout()],
    ['Shut down', () => location.reload()]
  ];

  function buildMenu() {
    startMenu.innerHTML = '';
    MENU.forEach(item => {
      if (!item) { startMenu.append(el('hr')); return; }
      if (item[2] && !item[2]()) return;
      const b = el('button', '', item[0]);
      b.addEventListener('click', () => {
        startMenu.hidden = true;
        item[1]();
      });
      startMenu.append(b);
    });
  }

  startBtn.addEventListener('click', e => {
    e.stopPropagation();
    startMenu.hidden = !startMenu.hidden;
  });
  document.addEventListener('click', e => {
    if (!startMenu.contains(e.target) && e.target !== startBtn) startMenu.hidden = true;
  });

  function updateTray() {
    pointsEl.textContent = `Coins: ${HH.state.coins}   Points: ${HH.state.points}`;
  }
  // Installing an app (Software Center) adds its icon and menu entry straight away.
  document.addEventListener('hh:state', () => {
    updateTray();
    if (!desktop.hidden) { renderIcons(); buildMenu(); }
  });

  function tick() {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  setInterval(tick, 15000);

  logoutBtn.addEventListener('click', () => HH.logout());

  /* ---------- Public API used by main.js ---------- */

  HH.enterDesktop = function () {
    HH.hideBootScreen();
    desktop.hidden = false;
    renderIcons();
    buildMenu();
    updateTray();
    tick();
  };

  HH.hideDesktop = function () {
    desktop.hidden = true;
    startMenu.hidden = true;
  };

  HH.closeAllWindows = function () {
    openWins.slice().forEach(closeWin);
  };

  HH.makeWindow = makeWindow;
  HH.focusIfOpen = focusIfOpen;
})();
