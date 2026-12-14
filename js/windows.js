/* gada.priyank - NovaWin 11: boot splash, lock screen, Sticky Keys, SYSTEM command prompt, desktop. */
(function () {
  'use strict';
  const HH = window.HH;

  const winos = document.getElementById('winos');
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function clock(d) {
    return {
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
    };
  }

  let lockActive = false;
  let overlay = null;

  function setOverlay(node) {
    if (overlay) overlay.remove();
    overlay = node;
    if (node) winos.append(node);
  }

  /* ---------- Splash ---------- */

  function showSplash() {
    winos.innerHTML = '';
    const splash = el('div', 'w-splash');
    splash.append(el('div', 'w-logo', 'NovaWin 11'), el('div', 'w-spinner'));
    winos.append(splash);
    winos.hidden = false;
  }

  /* ---------- Lock screen ---------- */

  function showLock() {
    winos.innerHTML = '';
    const lock = el('div', 'w-lock');
    const top = el('div', 'w-clock');
    const timeEl = el('div', 'w-time');
    const dateEl = el('div', 'w-date');
    top.append(timeEl, dateEl);

    const signin = el('div', 'w-signin');
    const avatar = el('div', 'w-avatar', 'A');
    const user = el('div', 'w-user', 'admin');
    const row = el('div', 'w-pw-row');
    const pw = el('input', 'w-pw');
    pw.type = 'password';
    pw.placeholder = 'Password';
    pw.autocomplete = 'off';
    const go = el('button', 'w-go', '\u2192');
    row.append(pw, go);
    const err = el('div', 'w-err');
    signin.append(avatar, user, row, err);
    lock.append(top, signin);
    winos.append(lock);

    const tickClock = () => {
      const c = clock(new Date());
      timeEl.textContent = c.time;
      dateEl.textContent = c.date;
    };
    tickClock();
    const timer = setInterval(tickClock, 15000);

    const tryLogin = () => {
      if (pw.value === HH.state.winPassword) {
        clearInterval(timer);
        lockActive = false;
        showDesktop();
      } else {
        err.textContent = 'The password is incorrect. Try again.';
        pw.value = '';
        pw.focus();
      }
    };
    go.addEventListener('click', tryLogin);
    pw.addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });

    lockActive = true;
    winos.hidden = false;
    pw.focus();
    HH.announceObjective('windows');
  }

  /* ---------- Sticky Keys (five Shift presses on the lock screen) ---------- */

  function showStickyDialog() {
    const box = el('div', 'w-dialog');
    box.append(
      el('div', 'w-dialog-title', 'Sticky Keys'),
      el('div', 'w-dialog-text', 'Do you want to turn on Sticky Keys?'),
      el('div', 'w-dialog-text tiny', 'Sticky Keys lets you press keyboard shortcuts one key at a time.')
    );
    const btns = el('div', 'w-dialog-btns');
    const yes = el('button', 'w-btn', 'Yes');
    const no = el('button', 'w-btn', 'No');
    const close = () => setOverlay(null);
    yes.addEventListener('click', close);
    no.addEventListener('click', close);
    btns.append(yes, no);
    box.append(btns);
    const wrap = el('div', 'w-overlay');
    wrap.append(box);
    setOverlay(wrap);
  }

  function openSystemShell() {
    const wrap = el('div', 'w-overlay');
    const win = el('div', 'w-cmd');
    const bar = el('div', 'w-cmd-bar', 'Administrator: Command Prompt');
    const host = el('div', 'w-cmd-body');
    win.append(bar, host);
    wrap.append(win);
    setOverlay(wrap);

    new HH.Terminal(host, {
      commands: WIN_COMMANDS,
      prompt: () => 'C:\\NovaWin\\system32>',
      noPaths: true,
      banner: [
        'NovaWin 11 [Version 11.0.26100.1]',
        '(c) NovaWin Labs. All rights reserved.',
        '',
        'Sticky Keys shell opened as SYSTEM. Flag: FLAG{sticky_keys_shell}',
        'Type "help" for commands. Reset the admin password with: net user admin <password>'
      ],
      onExit: () => setOverlay(null)
    });
  }

  // Five Shift presses within two seconds each.
  let shiftCount = 0;
  let lastShift = 0;
  document.addEventListener('keydown', e => {
    if (!lockActive || e.key !== 'Shift' || e.repeat) return;
    const now = Date.now();
    if (now - lastShift > 2000) shiftCount = 0;
    lastShift = now;
    shiftCount++;
    if (shiftCount >= 5) {
      shiftCount = 0;
      if (HH.state.sethcReplaced) openSystemShell();
      else showStickyDialog();
    }
  });

  /* ---------- Desktop after sign-in ---------- */

  function showDesktop() {
    winos.innerHTML = '';
    const desk = el('div', 'w-desktop');
    const welcome = el('div', 'w-welcome');
    welcome.append(
      el('div', 'w-welcome-title', 'Welcome back, admin'),
      el('div', '', 'You are signed in to NovaWin 11.'),
      el('div', 'w-flag', 'Flag: FLAG{admin_pwned}')
    );
    desk.append(welcome);

    const taskbar = el('div', 'w-taskbar');
    const start = el('button', 'w-start', '\u229E');
    const info = el('span', 'w-tray', 'admin');
    const shut = el('button', 'w-shut', 'Shut down');
    shut.addEventListener('click', () => location.reload());
    taskbar.append(start, info, shut);
    desk.append(taskbar);

    winos.append(desk);
    winos.hidden = false;
  }

  /* ---------- SYSTEM command prompt ---------- */

  const WIN_COMMANDS = {
    help(t) {
      t.print('Commands: help, whoami, cls, echo, dir, net user, exit\nnet user admin <password>   reset the admin password');
    },
    whoami(t) { t.print('novawin authority\\system'); },
    cls(t) { t.out.innerHTML = ''; },
    echo(t, args) { t.print(args.join(' ')); },
    dir(t) {
      t.print(' Directory of C:\\\n\n  Users\n  NovaWin\n\n              2 Dir(s)');
    },
    net(t, args) {
      if (args[0] !== 'user') return t.print('The syntax of this command is: net user', 'err');
      if (args.length === 1) {
        return t.print('\\\\NOVAWIN-PC User accounts\n\nadmin                    Guest\nThe command completed successfully.');
      }
      const name = args[1];
      if (name !== 'admin' && name !== 'Guest') {
        return t.print(`The user name could not be found. (${name})`, 'err');
      }
      if (args.length === 2) {
        return t.print(`User name                    ${name}\nAccount active               ${name === 'admin' ? 'Yes' : 'No'}`);
      }
      if (name !== 'admin') return t.print('Only the admin account can be changed here.', 'err');
      HH.state.winPassword = args.slice(2).join(' ');
      HH.save();
      t.print('The command completed successfully.', 'ok');
      t.print('Admin password changed. Close this prompt and sign in as admin with it.', 'ok');
      HH.notify({
        app: 'NovaWin 11',
        title: 'Admin password changed',
        body: 'Close the prompt, then sign in as admin with the new password.'
      });
    },
    exit(t) {
      t.print('Closing prompt.');
      if (t.onExit) t.onExit();
    }
  };
  /* ---------- Public ---------- */

  // Boots NovaWin 11: splash, then lock screen. Desktop follows sign-in.
  HH.windowsBoot = async function () {
    lockActive = false;
    HH.hideBootScreen();
    document.getElementById('bios').hidden = true;
    document.getElementById('desktop').hidden = true;
    showSplash();
    await delay(2200);
    showLock();
    return true;
  };
})();
