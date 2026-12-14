/* gada.priyank - virtual Linux filesystem the player explores in the terminal. */
(function () {
  'use strict';
  const HH = window.HH;

  HH.HOME = '/home/gada.priyank';

  const dir = (children = {}) => ({ type: 'dir', children });
  const file = (content, extra = {}) => Object.assign({ type: 'file', content }, extra);

  const WELCOME = `Welcome to the gada.priyank lab, gada.priyank.

This workstation is your practice box. The lab network stays off-limits
until you have proven your skills here.

Start by looking around. Hidden things stay hidden unless you ask for
them (ls -a is your friend).

Your first flag: FLAG{welcome_gada}

 - Lab admin
`;

  const NOTES = `TODO
- rotate the admin password (still the old one, I know)
- lab target is 10.0.0.42, do NOT touch the production box
- the scanner token lives in .config/.secret, keep it private
- lab mail (Gomale): gada.priyank@gomale.lab / Lab#Mail2026
`;

  const SECRET_CONFIG = 'scanner_token=FLAG{base64_is_not_encryption}\nowner=gada.priyank\n';

  const WORDLIST = 'password\n12345678\nletmein2026\nLab-Summer26!\nqwertyuiop\n';

  // Arch mirror. The ISO is a small placeholder image; its checksum is real SHA-256.
  HH.ISO_URL = 'https://mirror.arch-lab.example/iso/archlinux-x86_64.iso';
  HH.SUMS_URL = 'https://mirror.arch-lab.example/iso/sha256sums.txt';
  HH.ISO_CONTENT = 'ARCH-ISO-IMAGE\n';
  HH.ISO_SHA256 = '233d6f9aa858889d97c61360df90ae29fb58845a032bab2e0386bfaa0d7097c4';
  HH.SUMS_CONTENT = `${HH.ISO_SHA256}  archlinux-x86_64.iso\n`;

  HH.ROOT = dir({
    etc: dir({
      hostname: file('gada-lab\n'),
      shadow: file('admin:$6$lab$cLwVq2mXoa9RrWxHn1uBd7sFpE0KtYZyJ3aG8dQeN4f:19700:0:99999:7:::\n', { restricted: true })
    }),
    var: dir({
      log: dir({
        'auth.log': file(
          'Dec 14 08:02:11 gada-lab sshd[812]: Server listening on 0.0.0.0 port 22.\n' +
          'Dec 14 08:44:27 gada-lab sudo: gada.priyank : command not allowed\n'
        )
      })
    }),
    usr: dir({
      share: dir({
        wordlists: dir({ 'lab-small.txt': file(WORDLIST) })
      })
    }),
    tmp: dir(),
    mnt: dir({ win: dir() }),
    home: dir({
      'gada.priyank': dir({
        Documents: dir({ 'welcome.txt': file(WELCOME) }),
        Downloads: dir({
          'invoice_2026.pdf.exe': file('Lab sample for the TotalVirus exercise. Harmless placeholder.\n')
        }),
        'notes.txt': file(NOTES),
        '.bash_history': file('ls\ncd Documents\ncat welcome.txt\nls -a\n'),
        '.config': dir({
          '.secret': dir({
            'config.b64': file(btoa(SECRET_CONFIG))
          })
        })
      })
    })
  });

  // The NovaWin 11 disk (/dev/sda2). It only appears under /mnt/win after `mount`.
  HH.WIN_DISK = dir({
    NovaWin: dir({
      System32: dir({
        'cmd.exe': file('MZ..binary..NovaWin Command Processor\n'),
        'sethc.exe': file('MZ..binary..Sticky Keys accessibility helper\n')
      })
    }),
    Users: dir({
      admin: dir({
        Desktop: dir({ 'notes.txt': file('Admin password is in the usual place. Do not forget it.\n') })
      }),
      Public: dir()
    })
  });

  // Rebuilds the mount point from saved state (called at startup and after mount).
  HH.syncMounts = function () {
    const win = HH.ROOT.children.mnt.children.win;
    if (!HH.state.winMounted) {
      win.children = {};
      return;
    }
    win.children = JSON.parse(JSON.stringify(HH.WIN_DISK.children));
    if (HH.state.sethcReplaced) {
      win.children.NovaWin.children.System32.children['sethc.exe'] =
        JSON.parse(JSON.stringify(win.children.NovaWin.children.System32.children['cmd.exe']));
    }
  };
  HH.syncMounts();

  // Turn "~/x", "../y", "./z" or a relative path into an absolute path.
  HH.resolvePath = function (cwd, input) {
    let p = input || '';
    if (p === '~' || p.startsWith('~/')) p = HH.HOME + p.slice(1);
    if (!p.startsWith('/')) p = cwd + '/' + p;
    const parts = [];
    for (const seg of p.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return '/' + parts.join('/');
  };

  HH.getNode = function (abs) {
    let node = HH.ROOT;
    if (abs === '/') return node;
    for (const seg of abs.split('/').filter(Boolean)) {
      if (!node || node.type !== 'dir') return null;
      node = node.children[seg];
      if (!node) return null;
    }
    return node;
  };

  // Creates or replaces a file at an absolute path whose parent folder exists.
  HH.writeFile = function (abs, content) {
    const i = abs.lastIndexOf('/');
    const parent = HH.getNode(abs.slice(0, i) || '/');
    if (!parent || parent.type !== 'dir') return false;
    parent.children[abs.slice(i + 1)] = file(content);
    return true;
  };

  HH.displayPath = function (abs) {
    if (abs === HH.HOME) return '~';
    if (abs.startsWith(HH.HOME + '/')) return '~' + abs.slice(HH.HOME.length);
    return abs;
  };
})();
