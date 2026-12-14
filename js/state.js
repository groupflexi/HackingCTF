/* HackHub - shared game state: levels, tasks, hacks, points, coins, saving.
 *
 * Points  = lifetime score. Never goes down. Unlocks hacks (commands).
 * Coins   = spendable wallet. Earned at the same rate as points. Spent in
 *           the Connect app on hints and solutions.
 */
(function () {
  'use strict';
  const HH = (window.HH = window.HH || {});

  HH.SAVE_KEY = 'hackhub.save.v2';
  HH.LOGIN = { username: 'gada.priyank', password: 'access' };
  HH.TARGET = '10.0.0.42';

  // Machine identity. Product names are game-original on purpose.
  HH.OS = {
    linux: { name: 'HackHub Linux', short: 'HackHub Linux 2026.12 LTS' },
    windows: { name: 'NovaWin 11' }
  };
  HH.BIOS_VENDOR = 'HackHub BIOS v4.12.0';
  HH.BIOS_SERIAL = 'HHB-26-7Q4K1X';
  HH.SUPERVISOR_PASSWORD = HH.BIOS_SERIAL.slice(-6); // vendor default: last 6 characters of the serial
  HH.DEFAULT_WIN_PASSWORD = 'Summer!2026-lab';

  HH.HINT_COST = 5;
  HH.SOLUTION_COST = 15;

  HH.LEVELS = [
    { id: 1, name: 'BIOS hacking', os: 'bios' },
    { id: 2, name: 'HackHub Linux lab', os: 'linux' },
    { id: 3, name: 'Cracking the NovaWin 11 password', os: 'windows' }
  ];

  // Each task awards fixed points (and the same number of coins) when solved.
  HH.TASKS = [
    {
      id: 'bios_setup', level: 1, os: 'bios', points: 10,
      title: 'Unlock the BIOS setup',
      desc: 'Setup asks for a supervisor password. Find the board serial and work out the vendor default.',
      hint: 'The board serial is printed on the POST screen. Vendors often derive the default password from it.',
      solution: 'Press DEL at POST. At the password prompt, type the last 6 characters of the Board S/N, in uppercase. The setup opens and shows the flag.',
      flag: 'FLAG{bios_default_pw}'
    },
    {
      id: 'secure_boot', level: 1, os: 'bios', points: 15,
      title: 'Disable Secure Boot',
      desc: 'Secure Boot only lets trusted code run before the OS. Switch it off through the firmware.',
      hint: 'Security tab. Look for an option that resets the Secure Boot keys to Setup Mode.',
      solution: 'Open the Security tab, select Reset Secure Boot keys (Setup Mode) and press Enter. Secure Boot changes to Disabled and the flag appears.',
      flag: 'FLAG{secure_boot_off}'
    },
    {
      id: 'boot_hijack', level: 1, os: 'bios', points: 20,
      title: 'Boot an unsigned recovery image',
      desc: 'A recovery stick is plugged in. Make the firmware boot it first.',
      hint: 'Boot tab. Secure Boot must be off, or the unsigned image is rejected. Save with F10 so the new order applies.',
      solution: 'Disable Secure Boot first (previous task). In the Boot tab select USB0 and press + until it is first. Press F10 and confirm. The recovery image loads and shows the flag.',
      flag: 'FLAG{boot_hijacked}'
    },
    {
      id: 'welcome', level: 2, os: 'linux', points: 10,
      title: 'Read the welcome note',
      desc: 'Someone left a note in your Documents folder. Read it.',
      hint: 'ls ~/Documents, then cat the file.',
      solution: 'Run: ls ~/Documents, then cat ~/Documents/welcome.txt. The flag is in the file.',
      flag: 'FLAG{welcome_gada}'
    },
    {
      id: 'config', level: 2, os: 'linux', points: 20,
      title: 'Decode the hidden config',
      desc: 'A hidden config sits under your home folder. It is encoded, not encrypted.',
      hint: 'ls -a ~/.config/.secret, then base64 -d on the file you find.',
      solution: 'Run: ls -a ~/.config/.secret, then base64 -d ~/.config/.secret/config.b64. The decoded text contains the flag.',
      flag: 'FLAG{base64_is_not_encryption}'
    },
    {
      id: 'scan', level: 2, os: 'linux', points: 20,
      title: 'Map the lab network',
      desc: 'Scan the lab subnet and find the host that answers.',
      hint: 'Run: scan',
      solution: 'Run: scan. The banner of host 10.0.0.42 shows the flag.',
      flag: 'FLAG{network_mapped}'
    },
    {
      id: 'crack', level: 2, os: 'linux', points: 50,
      title: 'Crack the admin hash',
      desc: 'Crack the admin password hash with the hash cracker.',
      hint: 'Run: crack (unlocks at 50 points)',
      solution: 'Run: crack. The cracker prints the recovered token.',
      flag: 'FLAG{hash_cracked}'
    },
    {
      id: 'exploit', level: 2, os: 'linux', points: 60,
      title: 'Gain root on the lab target',
      desc: 'Exploit the host you scanned. Use the IP the scanner reported.',
      hint: 'Run: exploit 10.0.0.42 (unlocks at 100 points)',
      solution: 'Run: exploit 10.0.0.42. The root shell prints the flag.',
      flag: 'FLAG{root_obtained}'
    },
    {
      id: 'clean', level: 2, os: 'linux', points: 30,
      title: 'Clear your tracks',
      desc: 'Wipe the logs your exploit left behind.',
      hint: 'Run: clean (unlocks at 150 points, and after exploit)',
      solution: 'Run: clean. It prints the flag after the logs are wiped.',
      flag: 'FLAG{logs_wiped}'
    },
    {
      id: 'sethc_plant', level: 3, os: 'linux', points: 20,
      title: 'Plant the Sticky Keys hook',
      desc: 'NovaWin 11 is on the second disk. Get into its files from Linux and swap the Sticky Keys program for a command prompt.',
      hint: 'Mount /dev/sda2 on /mnt/win, then copy cmd.exe over sethc.exe.',
      solution: 'Run: mount /dev/sda2 /mnt/win, then cp /mnt/win/NovaWin/System32/cmd.exe /mnt/win/NovaWin/System32/sethc.exe. The flag prints after the copy.',
      flag: 'FLAG{sethc_planted}'
    },
    {
      id: 'sticky_shell', level: 3, os: 'windows', points: 25,
      title: 'Get a SYSTEM shell at the lock screen',
      desc: 'Boot NovaWin 11. Sticky Keys normally opens a harmless dialog. Make it open something else.',
      hint: 'Pick NovaWin 11 in the F12 boot menu. On the lock screen, press Shift five times.',
      solution: 'Choose NovaWin 11 in the F12 boot menu. On the lock screen press Shift five times. A SYSTEM command prompt opens and shows the flag. (This only works after the sethc.exe swap.)',
      flag: 'FLAG{sticky_keys_shell}'
    },
    {
      id: 'admin_reset', level: 3, os: 'windows', points: 40,
      title: 'Reset the admin password and log in',
      desc: 'You do not know the admin password. Replace it from the SYSTEM prompt, then sign in with the new one.',
      hint: 'In the SYSTEM prompt, run: net user admin <new password>. Then sign in as admin.',
      solution: 'In the SYSTEM prompt run: net user admin NewPass123 (pick your own). Close the prompt, then sign in as admin with that password. The welcome screen shows the flag.',
      flag: 'FLAG{admin_pwned}'
    }
  ];

  // Hacks (commands) unlock when lifetime points reach the threshold.
  HH.HACKS = [
    { cmd: 'scan', name: 'Network scanner', points: 0 },
    { cmd: 'crack', name: 'Hash cracker', points: 50 },
    { cmd: 'exploit', name: 'Exploit kit', points: 100 },
    { cmd: 'clean', name: 'Log cleaner', points: 150 }
  ];

  // Short help shown in notifications and in `help <command>`.
  HH.COMMAND_HELP = {
    ls: { what: 'Lists files. Hidden files need -a.', usage: 'ls [-a] [path]' },
    cd: { what: 'Changes folder.', usage: 'cd <path>' },
    cat: { what: 'Prints a file.', usage: 'cat <file>' },
    base64: { what: 'Encodes or decodes a file.', usage: 'base64 [-d] <file>' },
    mount: { what: 'Attaches a disk to a folder so you can read its files.', usage: 'mount /dev/sda2 /mnt/win' },
    cp: { what: 'Copies a file. Overwrites the destination.', usage: 'cp <source> <destination>' },
    scan: { what: 'Scans the lab subnet for hosts.', usage: 'scan' },
    crack: { what: 'Cracks the admin hash from the target.', usage: 'crack' },
    exploit: { what: 'Runs an exploit against a scanned host.', usage: 'exploit <ip>' },
    clean: { what: 'Removes logs left by an exploit.', usage: 'clean' },
    submit: { what: 'Submits a flag you found. Correct flags give points.', usage: 'submit FLAG{...}' },
    hint: { what: 'Shows the hint for the next task.', usage: 'hint [task number]' }
  };

  HH.TOTAL_POINTS = HH.TASKS.reduce((sum, t) => sum + t.points, 0);

  function freshState() {
    return {
      points: 0,
      coins: 0,
      solved: [],
      bought: {},                 // { taskId: { hint: true, solution: true } }
      scanned: false,
      exploited: false,
      bios: {
        unlocked: false,
        secureBootOff: false,
        bootOrder: ['linux', 'windows', 'usb']
      },
      winMounted: false,
      sethcReplaced: false,
      winPassword: HH.DEFAULT_WIN_PASSWORD
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(HH.SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const base = freshState();
        const merged = Object.assign(base, saved);
        merged.bios = Object.assign(base.bios, saved.bios || {});
        return merged;
      }
    } catch (e) { /* storage unavailable: play without saving */ }
    return freshState();
  }

  function save() {
    try { localStorage.setItem(HH.SAVE_KEY, JSON.stringify(HH.state)); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('hh:state'));
  }

  HH.state = load();
  HH.save = save;

  HH.reset = function () {
    HH.state = freshState();
    save();
  };

  HH.taskById = id => HH.TASKS.find(t => t.id === id) || null;
  HH.isSolved = id => HH.state.solved.includes(id);
  HH.tasksFor = os => HH.TASKS.filter(t => t.os === os);
  HH.hackFor = cmd => HH.HACKS.find(h => h.cmd === cmd) || null;
  HH.hackUnlocked = cmd => {
    const h = HH.hackFor(cmd);
    return !!h && HH.state.points >= h.points;
  };
  HH.nextHack = () => HH.HACKS.find(h => HH.state.points < h.points) || null;
  HH.nextObjective = os => HH.tasksFor(os).find(t => !HH.isSolved(t.id)) || null;

  HH.submitFlag = function (input) {
    const flag = String(input || '').trim();
    const task = HH.TASKS.find(t => t.flag === flag);
    if (!task) return { ok: false, reason: 'wrong' };
    if (HH.isSolved(task.id)) return { ok: false, reason: 'dupe', task };

    const before = HH.HACKS.filter(h => HH.hackUnlocked(h.cmd)).map(h => h.cmd);
    HH.state.solved.push(task.id);
    HH.state.points += task.points;
    HH.state.coins += task.points;
    save();
    const unlocked = HH.HACKS.filter(h => HH.hackUnlocked(h.cmd) && !before.includes(h.cmd));
    const result = { ok: true, task, points: HH.state.points, coins: HH.state.coins, unlocked };
    if (HH.onSolved) HH.onSolved(result);
    return result;
  };

  // Coin shop used by the Connect app.
  HH.buy = function (taskId, kind) {
    const task = HH.taskById(taskId);
    if (!task) return { ok: false, reason: 'unknown' };
    const cost = kind === 'hint' ? HH.HINT_COST : HH.SOLUTION_COST;
    const bought = HH.state.bought[taskId] || {};
    if (bought[kind]) return { ok: true, already: true };
    if (HH.state.coins < cost) return { ok: false, reason: 'coins', cost };
    HH.state.coins -= cost;
    bought[kind] = true;
    HH.state.bought[taskId] = bought;
    save();
    return { ok: true, cost };
  };

  HH.markScanned = function () {
    HH.state.scanned = true;
    save();
  };

  HH.markExploited = function () {
    HH.state.exploited = true;
    save();
  };
})();
