/* gada.priyank - Software Center: the app store where the player installs Ghidra (and two
 * extra apps that do nothing in the lab). Installs take a few seconds, then the card shows
 * the install report, which holds the Ghidra flag.
 */
(function () {
  'use strict';
  const HH = window.HH;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  const APPS = [
    {
      key: 'ghidra',
      name: 'Ghidra',
      publisher: 'Lab Tools Collective',
      size: '412 MB',
      desc: 'Free, open-source reverse engineering suite. Disassembles, decompiles and analyses compiled programs.',
      flag: 'FLAG{ghidra_installed}'
    },
    {
      key: 'hexwise',
      name: 'Hexwise',
      publisher: 'Lab Tools Collective',
      size: '18 MB',
      desc: 'Hex editor for binary files. Not needed for the lab exercises.'
    },
    {
      key: 'packetpeek',
      name: 'Packet Peek',
      publisher: 'Packet Peek Team',
      size: '64 MB',
      desc: 'Network traffic viewer. Not needed for the lab exercises.'
    }
  ];

  HH.openStore = function () {
    if (HH.focusIfOpen('store')) return;

    const body = el('div', 'store');
    const installing = {}; // key -> percent

    function render() {
      body.innerHTML = '';
      body.append(
        el('div', 'store-head', 'Software Center'),
        el('div', 'tiny', 'Apps for Kali Linux. Installs run in the background.')
      );

      APPS.forEach(app => {
        const card = el('div', 'store-card');
        const info = el('div', 'store-info');
        info.append(
          el('div', 'store-name', app.name),
          el('div', 'tiny', `${app.publisher}  ·  ${app.size}`),
          el('div', '', app.desc)
        );

        const side = el('div', 'store-side');
        const installed = !!HH.state.apps[app.key];
        if (installed) {
          side.append(el('span', 'store-ok', 'Installed'));
          if (app.key === 'ghidra') {
            const open = el('button', 'btn', 'Open');
            open.addEventListener('click', () => HH.openGhidra());
            side.append(open);
          }
        } else if (installing[app.key] !== undefined) {
          const bar = el('div', 'progress');
          const fill = el('div');
          fill.style.width = installing[app.key] + '%';
          bar.append(fill);
          side.append(bar, el('span', 'tiny', `Installing ${installing[app.key]}%`));
        } else {
          const b = el('button', 'btn', 'Install');
          b.addEventListener('click', () => startInstall(app));
          side.append(b);
        }
        card.append(info, side);

        // The install report stays on the card once the app is installed.
        if (installed && app.flag) {
          card.append(el('div', 'msg-ok', `Install report: ${app.name} installed. Flag: ${app.flag}`));
        }
        body.append(card);
      });
    }

    function startInstall(app) {
      installing[app.key] = 0;
      render();
      const timer = setInterval(() => {
        installing[app.key] += 10;
        if (installing[app.key] >= 100) {
          clearInterval(timer);
          delete installing[app.key];
          HH.state.apps[app.key] = true;
          HH.save();
          if (HH.notify) {
            HH.notify({
              app: 'Software Center',
              title: `${app.name} installed`,
              body: app.flag ? `Install report flag: ${app.flag}` : 'Installed. Open it from the start menu.'
            });
          }
        }
        render();
      }, 240);
    }

    const onState = () => render();
    document.addEventListener('hh:state', onState);
    render();
    HH.makeWindow('store', 'Software Center', body, {
      w: 620,
      h: 440,
      onClose: () => document.removeEventListener('hh:state', onState)
    });
  };
})();
