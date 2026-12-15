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

  const README_FIRST = `Welcome to your first day on the Cyber Operations Support Team.

Most of our work happens in the terminal. You will use:
  pwd           where am I?
  ls            what is here?
  cd <folder>   move into a folder
  cat <file>    read a file

Your supervisor left mission_brief.txt somewhere in your home folder.
Find it with: find ~ -name mission_brief.txt

Your first flag: FLAG{cli_where_am_i}
`;

  const LAB_NOTES = `Supervisor notes (hidden on purpose, because real systems hide things too)
Keep this file private. Do not copy it to shared folders.
Flag: FLAG{cli_hidden_files}
`;

  const ARCHIVE_README = `Archive folder. Old incident reports live here.
Flag: FLAG{cli_cd_navigated}
`;

  const MISSION_BRIEF = `Great job finding your way around the terminal.

Your next assignment is to collect a small system report:
- Who you're logged in as
- The kernel version
- Total disk space
- The name of this Linux distribution

Once you gather those details, you'll be ready for the next step.

FLAG: FLAG{cli_mission_brief}
`;

  const DAY1_REPORT = `Day 1 report - gada.priyank

Checked: home folder, hidden files, system report.
Result: all commands run without errors.
Next time: practise find and cd on the lab machine.

Flag: FLAG{cli_day1_report}
`;

  const OS_RELEASE = `NAME="Kali GNU/Linux"
VERSION="2026.4 (Lab)"
ID=kali
ID_LIKE=debian
PRETTY_NAME="Kali GNU/Linux 2026.4"
VERSION_ID="2026.4"
HOME_URL="https://lab.gada-lab.example/"
SUPPORT_URL="https://lab.gada-lab.example/help"
# System report flag: FLAG{cli_sysinfo_collected}
`;

  // Analysis data for samples/crackme.exe. The commands read these fields instead of real binary data.
  const CRACKME_SAMPLE = {
    fileType: 'PE32 executable (console) Intel 80386, for MS Windows, 4 sections',
    strings: [
      'This program cannot be run in DOS mode.',
      'KERNEL32.dll',
      'MSVCRT.dll',
      'puts',
      'strcmp',
      'Enter license key:',
      'Access granted.',
      'Access denied.',
      'check_license',
      'lab_flag: FLAG{static_strings_revealed}',
      '_start',
      'GetStdHandle'
    ],
    hexdump: [
      '00000000: 4d5a 9000 0300 0000 0400 0000 ffff 0000  MZ..............',
      '00000010: b800 0000 0000 0000 4000 0000 0000 0000  ........@.......',
      '00000020: 0000 0000 0000 0000 0000 0000 0000 0000  ................',
      '00000030: 0000 0000 0000 0000 0000 0000 8000 0000  ................',
      '00000040: 0e1f ba0e 00b4 09cd 21b8 014c cd21 5468  ........!..L.!Th',
      '00000050: 6973 2070 726f 6772 616d 2063 616e 6e6f  is program canno',
      '00000060: 7420 6265 2072 756e 2069 6e20 444f 5320  t be run in DOS ',
      '00000070: 6d6f 6465 2e0d 0d0a 2400 0000 0000 0000  mode....$.......',
      '00000080: 5045 0000 4c01 0400 0000 0000 0000 0000  PE..L...........  lab_marker FLAG{static_pe_header}',
      '00000090: 0000 0000 e000 0f01 0b01 0100 0000 0000  ................'
    ],
    disasm: `
crackme.exe:     file format pei-i386

Disassembly of section .text:

00401000 <_start>:
  401000:	55                   	push   ebp
  401001:	89 e5                	mov    ebp,esp
  401003:	68 40 20 40 00       	push   0x402040            ; "Enter license key:"
  401008:	e8 13 00 00 00       	call   401020 <check_license>
  40100d:	83 c4 04             	add    esp,0x4
  401010:	e8 2b 00 00 00       	call   401040 <puts>
  401015:	5d                   	pop    ebp
  401016:	c3                   	ret
  401017:	90                   	nop
  401018:	90                   	nop
  401019:	90                   	nop
  40101a:	90                   	nop
  40101b:	90                   	nop
  40101c:	90                   	nop
  40101d:	90                   	nop
  40101e:	90                   	nop
  40101f:	90                   	nop
                                   ; lab marker: FLAG{static_calls_mapped}

00401020 <check_license>:
  401020:	55                   	push   ebp
  401021:	89 e5                	mov    ebp,esp
  401023:	8b 45 08             	mov    eax,DWORD PTR [ebp+0x8]
  401026:	3d 37 13 00 00       	cmp    eax,0x1337
  40102b:	75 08                	jne    401035 <check_license+0x15>
  40102d:	b8 01 00 00 00       	mov    eax,0x1
  401032:	5d                   	pop    ebp
  401033:	c3                   	ret
                                   ; lab marker: FLAG{static_control_flow}
  401035:	b8 00 00 00 00       	mov    eax,0x0
  40103a:	5d                   	pop    ebp
  40103b:	c3                   	ret

00401040 <puts>:
  401040:	ff 25 00 30 40 00    	jmp    DWORD PTR ds:0x403000
`
  };

  const CRACKME_NOTE = 'Sample for the static analysis lab. Do not run it outside the lab.\n';

  HH.ROOT = dir({
    etc: dir({
      hostname: file('kali\n'),
      'os-release': file(OS_RELEASE),
      shadow: file('admin:$6$lab$cLwVq2mXoa9RrWxHn1uBd7sFpE0KtYZyJ3aG8dQeN4f:19700:0:99999:7:::\n', { restricted: true })
    }),
    var: dir({
      log: dir({
        'auth.log': file(
          'Dec 14 08:02:11 kali sshd[812]: Server listening on 0.0.0.0 port 22.\n' +
          'Dec 14 08:44:27 kali sudo: gada.priyank : command not allowed\n'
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
        Documents: dir({
          'welcome.txt': file(WELCOME),
          archive: dir({ 'README.txt': file(ARCHIVE_README) })
        }),
        Downloads: dir({
          'invoice_2026.pdf.exe': file('Lab sample for the TotalVirus exercise. Harmless placeholder.\n')
        }),
        Desktop: dir({
          'HelloWorld.exe': file('MZ..HelloWorld sample for the Ghidra lab. Harmless placeholder.\n', {
            fileType: 'PE32 executable (GUI) Intel 80386, for MS Windows'
          })
        }),
        samples: dir({
          'crackme.exe': file('MZ..static analysis sample. Harmless placeholder.\n', {
            fileType: CRACKME_SAMPLE.fileType,
            sample: CRACKME_SAMPLE
          }),
          'README.txt': file(CRACKME_NOTE)
        }),
        logs: dir({ ops: dir({ 'mission_brief.txt': file(MISSION_BRIEF) }) }),
        projects: dir({ day1: dir({ 'day1_report.txt': file(DAY1_REPORT) }) }),
        Music: dir(),
        Pictures: dir(),
        Public: dir(),
        Templates: dir(),
        Videos: dir(),
        'README_FIRST.txt': file(README_FIRST),
        '.lab_notes': file(LAB_NOTES),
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
