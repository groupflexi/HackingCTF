/* gada.priyank - text screens (POST, boot menu, kernel log, Linux login) and shared prompts. */
(function () {
  'use strict';
  const HH = window.HH;

  const bootEl = document.getElementById('boot');
  const textEl = document.getElementById('boot-text');
  const rowEl = document.getElementById('boot-input-row');
  const promptEl = document.getElementById('boot-prompt');
  const input = document.getElementById('boot-input');
  const biosEl = document.getElementById('bios');
  const winosEl = document.getElementById('winos');
  const desktopEl = document.getElementById('desktop');

  // Any key or click while the kernel log plays speeds it up.
  let skip = false;
  let reading = false;
  window.addEventListener('keydown', () => { if (!reading) skip = true; }, true);
  window.addEventListener('mousedown', () => { if (!reading) skip = true; }, true);

  const sleep = ms => new Promise(resolve => setTimeout(resolve, skip ? 0 : ms));

  function write(line = '') {
    textEl.textContent += line + '\n';
    bootEl.scrollTop = bootEl.scrollHeight;
  }

  // Shows the text screen with exactly this content and hides every other screen.
  HH.screenText = function (text) {
    biosEl.hidden = true;
    winosEl.hidden = true;
    desktopEl.hidden = true;
    bootEl.hidden = false;
    rowEl.hidden = true;
    textEl.textContent = text.endsWith('\n') ? text : text + '\n';
    bootEl.scrollTop = 0;
  };

  // Waits for one key press (used by "press any key" screens).
  HH.waitKey = function () {
    return new Promise(resolve => {
      const onKey = () => {
        document.removeEventListener('keydown', onKey, true);
        resolve();
      };
      document.addEventListener('keydown', onKey, true);
    });
  };

  // Reads one line at the bottom of the text screen. Used for passwords and login.
  HH.readLine = function (label, secret) {
    return new Promise(resolve => {
      reading = true;
      promptEl.textContent = label;
      input.type = secret ? 'password' : 'text';
      input.value = '';
      rowEl.hidden = false;
      input.focus();

      const onKey = e => {
        if (e.key !== 'Enter') return;
        input.removeEventListener('keydown', onKey);
        const value = input.value;
        rowEl.hidden = true;
        write(label + (secret ? '' : value));
        reading = false;
        resolve(value);
      };
      input.addEventListener('keydown', onKey);
    });
  };

  HH.loginPrompt = async function () {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const user = await HH.readLine('gada-lab login: ', false);
      const pass = await HH.readLine('Password: ', true);
      if (user.trim() === HH.LOGIN.username && pass === HH.LOGIN.password) {
        write(`Last login: ${new Date().toString().slice(0, 24)} on tty1`);
        return true;
      }
      write('Login incorrect');
      write('');
    }
    write('Too many failed attempts. Reload the page to try again.');
    return false;
  };

  const KERNEL_LOG = [
    'Loading kernel 6.18.0-gada ...',
    '[  OK  ] Started hardware abstraction layer',
    '[  OK  ] Mounted /home',
    '[  OK  ] Reached target lab network (10.0.0.0/24)',
    '[  OK  ] Started OpenSSH daemon',
    '[  OK  ] Started display manager'
  ];

  // Boots gada.priyank Linux: kernel log, then the login prompt.
  HH.linuxBoot = async function () {
    skip = false;
    HH.screenText('');
    for (const line of KERNEL_LOG) {
      write(line);
      await sleep(260);
    }
    write('');
    write(HH.OS.linux.short + ' lab-tty1');
    write('');
    return HH.loginPrompt();
  };

  HH.showBootScreen = function () {
    skip = false;
    HH.screenText(HH.OS.linux.short + ' lab-tty1\n');
  };

  HH.hideBootScreen = function () {
    bootEl.hidden = true;
  };
})();
