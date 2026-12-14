/* gada.priyank - firmware: POST screen, F12 boot menu, BIOS Setup utility, USB recovery boot. */
(function () {
  'use strict';
  const HH = window.HH;

  const DEVICE_NAMES = {
    linux: 'gada.priyank Linux (SATA0)',
    windows: 'NovaWin 11 (SATA1)',
    usb: 'USB0: RECOVERY-STICK',
    usbarch: 'USB1: ARCH-LIVE',
    arch: 'Arch Linux (SATA2)'
  };
  HH.DEVICE_NAMES = DEVICE_NAMES;

  // A device is bootable only when it has something on it.
  HH.deviceAvailable = function (d) {
    if (d === 'usbarch') return !!HH.state.archUsbWritten;
    if (d === 'arch') return !!HH.state.archInstalled;
    return true;
  };

  const biosEl = document.getElementById('bios');

  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  function firstBootable(order) {
    return order.find(d => HH.deviceAvailable(d)) || 'linux';
  }

  /* ---------- POST screen ---------- */

  // Resolves to 'setup', 'menu' or 'auto' (the first boot device after the countdown).
  HH.post = function () {
    return new Promise(resolve => {
      let secs = 5;
      let timer = null;
      const draw = () => {
        const order = HH.state.bios.bootOrder;
        HH.screenText([
          `${HH.BIOS_VENDOR}   (c) 2026 gada.priyank Labs`,
          `Board S/N: ${HH.BIOS_SERIAL}`,
          'CPU: x86_64 octa-core @ 3.60GHz',
          'Memory test: 16384MB ........................ OK',
          '',
          'Storage:  SATA0 GADA-VDISK 256GB   SATA1 NOVAWIN-VDISK 128GB   SATA2 ARCH-TARGET 64GB',
          '          USB0  RECOVERY-STICK 8GB   USB1  BLANK-STICK 16GB',
          '',
          '[DEL] BIOS Setup     [F12] Boot Menu',
          '',
          `Booting ${DEVICE_NAMES[firstBootable(order)]} in ${secs}s...`
        ].join('\n'));
      };

      const finish = action => {
        clearInterval(timer);
        document.removeEventListener('keydown', onKey, true);
        resolve(action);
      };

      const onKey = e => {
        if (e.key === 'Delete' || e.key === 'Del' || e.key === 'F2') { e.preventDefault(); finish('setup'); }
        else if (e.key === 'F12') { e.preventDefault(); finish('menu'); }
      };

      document.addEventListener('keydown', onKey, true);
      draw();
      timer = setInterval(() => {
        secs--;
        if (secs <= 0) finish('auto');
        else draw();
      }, 1000);
    });
  };

  /* ---------- F12 boot menu ---------- */

  // Resolves to 'linux' | 'windows' | 'usb' | 'setup' | 'back'.
  HH.bootMenu = function () {
    return new Promise(resolve => {
      const items = ['linux', 'windows', 'usb', 'usbarch', 'arch']
        .filter(d => HH.deviceAvailable(d))
        .map(d => ({ id: d, label: DEVICE_NAMES[d] }));
      items.push({ id: 'setup', label: 'Enter BIOS Setup' });
      items.push({ id: 'back', label: 'Return to POST screen' });
      let idx = 0;
      const draw = () => {
        HH.screenText([
          'Boot Menu        (Up/Down to choose, Enter to boot, Esc to go back)',
          '',
          ...items.map((it, i) => (i === idx ? '  > ' : '    ') + it.label)
        ].join('\n'));
      };

      const onKey = e => {
        if (e.key === 'ArrowUp') { e.preventDefault(); idx = (idx + items.length - 1) % items.length; draw(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); idx = (idx + 1) % items.length; draw(); }
        else if (e.key === 'Enter') { e.preventDefault(); done(items[idx].id); }
        else if (e.key === 'Escape') { e.preventDefault(); done('back'); }
      };
      const done = id => {
        document.removeEventListener('keydown', onKey, true);
        resolve(id);
      };
      document.addEventListener('keydown', onKey, true);
      draw();
    });
  };

  /* ---------- USB recovery stick (boot hijack task) ---------- */

  // Resolves to true if the recovery image ran, false if Secure Boot rejected it.
  HH.usbBoot = async function () {
    if (!HH.state.bios.secureBootOff) {
      HH.screenText([
        'RECOVERY-STICK  (USB0)',
        'Loading RECOVERY.efi ...',
        '',
        'Secure Boot violation: unsigned image rejected.',
        'Skipping device.'
      ].join('\n'));
      await delay(3500);
      return false;
    }
    HH.screenText([
      'RECOVERY-STICK  (USB0)',
      'Loading RECOVERY.efi ... (unsigned, Secure Boot disabled)',
      '',
      'Recovery environment ready.',
      'Recovery flag: FLAG{boot_hijacked}',
      '',
      'Press any key to continue.'
    ].join('\n'));
    await HH.waitKey();
    return true;
  };

  /* ---------- BIOS Setup utility ---------- */

  const TABS = ['Main', 'Advanced', 'Security', 'Boot', 'Save & Exit'];

  // Resolves to 'saved' (F10) or 'discarded' (Esc, or too many wrong passwords).
  HH.openSetup = async function () {
    let note = '';
    if (!HH.state.bios.unlocked) {
      const ok = await askSupervisorPassword();
      if (!ok) return 'discarded';
      note = 'Setup unlocked. Flag: FLAG{bios_default_pw}';
    }
    return runSetup(note);
  };

  async function askSupervisorPassword() {
    HH.screenText('BIOS Setup Utility\n\nSupervisor password required to enter Setup.\n');
    for (let attempt = 1; attempt <= 3; attempt++) {
      const pass = await HH.readLine('Enter Supervisor Password: ', true);
      if (pass.trim() === HH.SUPERVISOR_PASSWORD) {
        HH.state.bios.unlocked = true;
        HH.save();
        return true;
      }
      HH.screenText(`BIOS Setup Utility\n\nIncorrect password (${attempt} of 3).\n`);
    }
    HH.screenText('BIOS Setup Utility\n\nToo many incorrect attempts. Returning to POST.\n');
    await delay(1500);
    return false;
  }

  function runSetup(initialMsg) {
    return new Promise(resolve => {
      let tab = 0;
      let sel = 0;
      let msg = initialMsg || '';
      const advanced = { virt: 'Enabled', ht: 'Enabled', fastBoot: 'Enabled', serial: 'Disabled' };
      const pendingOrder = HH.state.bios.bootOrder.slice();

      biosEl.hidden = false;
      HH.hideBootScreen();
      document.getElementById('winos').hidden = true;
      document.getElementById('desktop').hidden = true;

      const items = () => {
        switch (TABS[tab]) {
          case 'Main':
            return [
              ['BIOS Version', 'HB 4.12.0'],
              ['Build Date', '12/14/2026'],
              ['Board Serial', HH.BIOS_SERIAL],
              ['Processor', 'x86_64 octa-core @ 3.60GHz'],
              ['Total Memory', '16384 MB'],
              ['Storage', 'SATA0 GADA-VDISK 256GB'],
              ['System Time', new Date().toLocaleTimeString()]
            ];
          case 'Advanced':
            return [
              ['CPU Virtualization', advanced.virt, () => { advanced.virt = toggle(advanced.virt); }],
              ['Hyper-Threading', advanced.ht, () => { advanced.ht = toggle(advanced.ht); }],
              ['Fast Boot', advanced.fastBoot, () => { advanced.fastBoot = toggle(advanced.fastBoot); }],
              ['Serial Debug Port', advanced.serial, () => { advanced.serial = toggle(advanced.serial); }]
            ];
          case 'Security':
            return [
              ['Supervisor Password', 'Set'],
              ['Secure Boot', HH.state.bios.secureBootOff ? 'Disabled (Setup Mode)' : 'Enabled'],
              ['Reset Secure Boot keys (Setup Mode)', '', () => {
                if (HH.state.bios.secureBootOff) {
                  msg = 'Secure Boot is already in Setup Mode.';
                  return;
                }
                HH.state.bios.secureBootOff = true;
                HH.save();
                msg = 'Secure Boot keys cleared. Secure Boot is now Disabled. Flag: FLAG{secure_boot_off}';
              }]
            ];
          case 'Boot':
            return [
              ...pendingOrder.map((id, i) => [
                `${i + 1}. ${DEVICE_NAMES[id]}`,
                HH.deviceAvailable(id) ? (i === 0 ? 'first' : '') : '(not present)'
              ]),
              ['Fast Boot', advanced.fastBoot]
            ];
          case 'Save & Exit':
            return [
              ['Save Changes and Exit (F10)', '', () => finish('saved')],
              ['Discard Changes and Exit (Esc)', '', () => finish('discarded')],
              ['Restore Defaults', '', () => {
                pendingOrder.splice(0, pendingOrder.length, ...HH.DEFAULT_ORDER);
                msg = 'Defaults restored. Press F10 to save.';
              }]
            ];
          default:
            return [];
        }
      };

      function toggle(v) { return v === 'Enabled' ? 'Disabled' : 'Enabled'; }

      function render() {
        const list = items();
        if (sel >= list.length) sel = Math.max(0, list.length - 1);
        const header = TABS.map((t, i) => (i === tab ? `[ ${t} ]` : `  ${t}  `)).join(' ');
        const rows = list.map((row, i) => {
          const [label, value] = row;
          const marker = i === sel ? '>' : ' ';
          const pad = label.padEnd(40, ' ');
          return `${marker} ${pad} ${value || ''}`;
        });
        const lines = [
          `${HH.BIOS_VENDOR}  BIOS Setup Utility`,
          '',
          header,
          '',
          ...rows,
          '',
          msg ? msg : '',
          '',
          '  F1 Help   Left/Right Screen   Up/Down Item   Enter Select   +/- Change Order   F10 Save & Exit   Esc Exit'
        ];
        biosEl.textContent = lines.join('\n');
      }

      function finish(result) {
        if (result === 'saved') {
          HH.state.bios.bootOrder = pendingOrder.slice();
          HH.save();
        }
        document.removeEventListener('keydown', onKey, true);
        biosEl.hidden = true;
        resolve(result);
      }

      function onKey(e) {
        const list = items();
        if (e.key === 'ArrowLeft') { e.preventDefault(); tab = (tab + TABS.length - 1) % TABS.length; sel = 0; msg = ''; }
        else if (e.key === 'ArrowRight') { e.preventDefault(); tab = (tab + 1) % TABS.length; sel = 0; msg = ''; }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(list.length - 1, sel + 1); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          const row = list[sel];
          if (row && row[2]) row[2]();
          if (TABS[tab] === 'Boot') msg = 'Use + or - to move the selected device. Press F10 to apply.';
        }
        else if ((e.key === '+' || e.key === '=') && TABS[tab] === 'Boot' && sel > 0 && sel < pendingOrder.length) {
          e.preventDefault();
          [pendingOrder[sel - 1], pendingOrder[sel]] = [pendingOrder[sel], pendingOrder[sel - 1]];
          sel--;
          msg = 'Boot order changed. Press F10 to save.';
        }
        else if (e.key === '-' && TABS[tab] === 'Boot' && sel < pendingOrder.length - 1) {
          e.preventDefault();
          [pendingOrder[sel], pendingOrder[sel + 1]] = [pendingOrder[sel + 1], pendingOrder[sel]];
          sel++;
          msg = 'Boot order changed. Press F10 to save.';
        }
        else if (e.key === 'F10') { e.preventDefault(); finish('saved'); return; }
        else if (e.key === 'Escape') { e.preventDefault(); finish('discarded'); return; }
        render();
      }

      document.addEventListener('keydown', onKey, true);
      render();
    });
  }

  HH.firstBootable = firstBootable;
})();
