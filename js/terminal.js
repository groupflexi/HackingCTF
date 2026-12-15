/* gada.priyank - terminal emulator. Used by the Linux shell, the NovaWin 11 prompt and the Arch live shell. */
(function () {
  'use strict';
  const HH = window.HH;

  const HELP = `Core commands:
  help [command]       show this list, or help for one command
  ls [-a] [-l] [path]  list directory contents
  cd [path]            change directory
  pwd                  print working directory
  cat <file>           print a file
  find <dir> -name <p> search for files by name
  df -h                show disk space
  file <path>          identify a file type
  strings <file>       print readable text in a binary
  xxd [-s o] [-l n] f  hex dump a file
  objdump -d <file>    disassemble a binary
  ghidra               start Ghidra (install it in Software Center)
  base64 [-d] <file>   encode or decode a file
  mount [dev] [dir]    list disks, or attach one to a folder
  cp <src> <dst>       copy a file
  lsblk                list disks and partitions
  wget <url>           download a file
  sha256sum [-c] <f>   check a file against a checksum list
  dd if= of= bs=       copy raw data (writes to disks)
  echo <text>          print text
  whoami, id           show the current user
  uname -a             system information
  history              show command history
  clear                clear the screen (Ctrl+L)
  man <command>        read a manual page (man -k <word> searches)
  browser <address>    open GChromo at a website, e.g. chodan.website
  exit                 close this terminal

Wi-Fi tools:
  iwconfig, iw, ip link show
  airmon-ng start wlan0
  airodump-ng wlan0mon
  aireplay-ng -0 5 -a <BSSID> wlan0mon
  airodump-ng -c <ch> --bssid <BSSID> -w capture wlan0mon
  hcxdumptool -i wlan0mon -o pmkid.pcap
  hcxpcaptool -z pmkid.hash pmkid.pcap
  aircrack-ng -w <wordlist> <capture.cap>
  hashcat -m 16800 <hashes> <wordlist>

Game commands:
  tasks                list objectives and status
  points               show points, coins and next unlock
  hacks                list hacks and unlock status
  hint [task]          hint for the next (or a named) task
  submit FLAG{...}     submit a flag you found
  scan                 scan the lab network
  crack                crack the admin hash
  exploit <ip>         exploit a scanned host
  clean                clear logs left by an exploit
  reset --confirm      reset all progress`;

  // Wi-Fi environment around the lab.
  const LABNET_BSSID = 'D8:3A:5C:7E:22:0B';
  const WIFI_NETS = [
    { essid: 'GuestNet', bssid: 'C4:2B:91:10:AA:01', ch: 1, enc: 'WPA2', pwr: -48 },
    { essid: 'LabNet-5G', bssid: LABNET_BSSID, ch: 6, enc: 'WPA2', pwr: -39, comment: 'FLAG{ssid_found}' },
    { essid: 'CafeFree', bssid: '9E:44:12:6A:F1:33', ch: 11, enc: 'OPEN', pwr: -71 }
  ];

  const notifiedCommands = new Set();

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Splits a command line into words, honouring simple "quotes".
  function tokenize(line) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(line))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]);
    return out;
  }

  function requireHack(t, cmd) {
    if (HH.hackUnlocked(cmd)) return true;
    const h = HH.hackFor(cmd);
    t.print(`${cmd}: hack locked. Needs ${h.points} points (you have ${HH.state.points}).`, 'err');
    return false;
  }

  function fileName(path) {
    return path.split('/').pop();
  }

  // Returns the value after a flag like -c 6 or --bssid X or -w name.
  function optValue(args, names) {
    for (let i = 0; i < args.length - 1; i++) if (names.includes(args[i])) return args[i + 1];
    return null;
  }

  function lsblkText() {
    const rows = [
      ['NAME', 'SIZE', 'TYPE', 'LABEL'],
      ['sda', '256G', 'disk', 'kali (system)'],
      ['└─sda2', '128G', 'part', 'NOVAWIN (ntfs)'],
      ['sdb', '8G', 'usb', 'RECOVERY-STICK'],
      ['sdc', '16G', 'usb', HH.state.archUsbWritten ? 'ARCH-LIVE' : 'BLANK-STICK'],
      ['sdd', '64G', 'disk', HH.state.archPart ? 'ARCH-TARGET (sdd1)' : 'ARCH-TARGET (empty)']
    ];
    return rows.map(r => r.map((c, i) => (i === 0 ? c.padEnd(8) : c.padEnd(i === 3 ? 0 : 6))).join(' ')).join('\n');
  }

  const LINUX_COMMANDS = {
    help(t, args) {
      if (args[0]) {
        const h = HH.COMMAND_HELP[args[0]];
        if (!h) return t.print(`help: no entry for ${args[0]}`, 'err');
        return t.print(`${args[0]}: ${h.what}\nUsage: ${h.usage}`);
      }
      t.print(HELP);
    },

    clear(t) { t.out.innerHTML = ''; },

    exit(t) {
      t.print('logout');
      if (t.onExit) t.onExit();
    },

    whoami(t) { t.print('gada.priyank'); },

    id(t) { t.print('uid=1000(gada.priyank) gid=1000(gada.priyank) groups=1000(gada.priyank),27(sudo)'); },

    hostname(t) { t.print('kali'); },

    uname(t, args) {
      const all = args.some(a => a === '-a' || a === '--all');
      t.print(all ? 'Linux kali 6.18.0-kali #1 SMP PREEMPT_DYNAMIC 2026-12-01 x86_64 GNU/Linux' : 'Linux');
    },

    date(t) { t.print(new Date().toString()); },

    pwd(t) { t.print(t.cwd); },

    echo(t, args) { t.print(args.join(' ')); },

    history(t) {
      t.print(t.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n'));
    },

    sudo(t) {
      t.print('gada.priyank is not in the sudoers file. This incident will be reported.', 'err');
    },

    ls(t, args) {
      let all = false;
      let long = false;
      let target = t.cwd;
      for (const a of args) {
        if (a.startsWith('-')) {
          if (a.includes('a')) all = true;
          if (a.includes('l')) long = true;
        }
        else target = a;
      }
      const abs = HH.resolvePath(t.cwd, target);
      const node = HH.getNode(abs);
      if (!node) return t.print(`ls: cannot access '${target}': No such file or directory`, 'err');
      if (node.type === 'file') return t.print(target);

      const names = Object.keys(node.children).sort().filter(name => all || !name.startsWith('.'));
      if (long) {
        const rows = [];
        if (all) {
          rows.push(`drwxr-xr-x 2 gada.priyank gada.priyank 4096 Dec 14 08:44 .`);
          rows.push(`drwxr-xr-x 3 root        root        4096 Dec 10 09:02 ..`);
        }
        names.forEach(name => {
          const child = node.children[name];
          const isDir = child.type === 'dir';
          const size = isDir ? 4096 : (child.content || '').length;
          const perm = isDir ? 'drwxr-xr-x' : '-rw-r--r--';
          const links = isDir ? 2 : 1;
          rows.push(`${perm} ${links} gada.priyank gada.priyank ${String(size).padStart(5)} Dec 14 08:44 ${name}${isDir ? '/' : ''}`);
        });
        if (rows.length) t.print(`total ${rows.length}\n` + rows.join('\n'));
        return;
      }
      const list = [];
      if (all) list.push('.', '..');
      names.forEach(name => list.push(node.children[name].type === 'dir' ? name + '/' : name));
      if (list.length) t.print(list.join('  '));
    },

    cd(t, args) {
      const target = args[0] || '~';
      const abs = HH.resolvePath(t.cwd, target);
      const node = HH.getNode(abs);
      if (!node) return t.print(`cd: no such file or directory: ${target}`, 'err');
      if (node.type !== 'dir') return t.print(`cd: not a directory: ${target}`, 'err');
      t.cwd = abs;
    },

    cat(t, args) {
      for (const a of args) {
        const node = HH.getNode(HH.resolvePath(t.cwd, a));
        if (!node) t.print(`cat: ${a}: No such file or directory`, 'err');
        else if (node.type === 'dir') t.print(`cat: ${a}: Is a directory`, 'err');
        else if (node.restricted) t.print(`cat: ${a}: Permission denied`, 'err');
        else t.print(node.content.replace(/\n$/, ''));
      }
    },

    base64(t, args) {
      const decode = args.includes('-d') || args.includes('--decode');
      const f = args.find(a => !a.startsWith('-'));
      if (!f) return t.print('base64: missing operand', 'err');
      const node = HH.getNode(HH.resolvePath(t.cwd, f));
      if (!node) return t.print(`base64: ${f}: No such file or directory`, 'err');
      if (node.type !== 'file') return t.print(`base64: ${f}: Is a directory`, 'err');
      try {
        t.print(decode ? atob(node.content.trim()) : btoa(node.content));
      } catch (e) {
        t.print('base64: invalid input', 'err');
      }
    },

    mount(t, args) {
      const winState = HH.state.winMounted ? 'mounted on /mnt/win' : 'not mounted';
      if (!args.length) {
        return t.print(`/dev/sda2  NTFS  NovaWin 11 system disk  [${winState}]`);
      }
      if (args.length < 2) return t.print('usage: mount <device> <folder>', 'err');
      const [dev, dir] = args;
      if (dev === '/dev/sdd1') {
        if (!HH.state.archFormatted) return t.print('mount: /dev/sdd1: wrong fs type, bad option, bad superblock', 'err');
        if (HH.resolvePath(t.cwd, dir) !== '/mnt') return t.print(`mount: ${dir}: wrong mount point. Use /mnt`, 'err');
        return LINUX_COMMANDS.__archMount(t);
      }
      if (dev !== '/dev/sda2') return t.print(`mount: ${dev}: special device does not exist`, 'err');
      if (HH.resolvePath(t.cwd, dir) !== '/mnt/win') return t.print(`mount: ${dir}: wrong mount point. Use /mnt/win`, 'err');
      if (HH.state.winMounted) return t.print('mount: /dev/sda2 is already mounted on /mnt/win', 'err');
      HH.state.winMounted = true;
      HH.syncMounts();
      HH.save();
      t.print('Mounted /dev/sda2 on /mnt/win (ntfs, read-write)', 'ok');
    },

    cp(t, args) {
      const files = args.filter(a => !a.startsWith('-'));
      if (files.length < 2) return t.print('usage: cp <source> <destination>', 'err');
      const srcPath = HH.resolvePath(t.cwd, files[0]);
      const src = HH.getNode(srcPath);
      if (!src) return t.print(`cp: cannot stat '${files[0]}': No such file or directory`, 'err');
      if (src.type !== 'file') return t.print(`cp: -r not specified; omitting directory '${files[0]}'`, 'err');

      let dstPath = HH.resolvePath(t.cwd, files[1]);
      let dstNode = HH.getNode(dstPath);
      if (dstNode && dstNode.type === 'dir') {
        dstPath = dstPath + '/' + fileName(srcPath);
        dstNode = HH.getNode(dstPath);
      }
      const parentPath = dstPath.slice(0, dstPath.lastIndexOf('/')) || '/';
      const parent = HH.getNode(parentPath);
      if (!parent || parent.type !== 'dir') return t.print(`cp: cannot create '${files[1]}': No such directory`, 'err');
      if (dstNode && dstNode.restricted) return t.print(`cp: cannot overwrite '${files[1]}': Permission denied`, 'err');

      parent.children[fileName(dstPath)] = JSON.parse(JSON.stringify(src));
      t.print(`'${files[0]}' -> '${files[1]}'`);

      if (dstPath === '/mnt/win/NovaWin/System32/sethc.exe' && srcPath.endsWith('/cmd.exe')) {
        HH.state.sethcReplaced = true;
        HH.save();
        t.print('Sticky Keys hook planted. Flag: FLAG{sethc_planted}', 'ok');
      }
    },

    lsblk(t) { t.print(lsblkText()); },

    wget(t, args) {
      const url = args.find(a => !a.startsWith('-'));
      if (!url) return t.print('wget: missing URL', 'err');
      let content = null;
      if (url === HH.ISO_URL) content = HH.ISO_CONTENT;
      else if (url === HH.SUMS_URL) content = HH.SUMS_CONTENT;
      if (content === null) return t.print(`wget: unable to resolve host address '${url.split('/')[2] || url}'`, 'err');

      const name = fileName(url);
      t.print(`--2026-12-14 10:20:00--  ${url}\nResolving mirror... ok\nSaving to: '${name}'`);
      HH.writeFile(HH.resolvePath(t.cwd, name), content);
      t.print(`100%  ${content.length}B/s  done\n'${name}' saved`, 'ok');
      if (url === HH.ISO_URL) { HH.state.archIsoDownloaded = true; HH.save(); }
    },

    sha256sum(t, args) {
      const check = args.includes('-c');
      const f = args.find(a => !a.startsWith('-'));
      if (!f) return t.print('usage: sha256sum [-c] <file>', 'err');
      const node = HH.getNode(HH.resolvePath(t.cwd, f));
      if (!node || node.type !== 'file') return t.print(`sha256sum: ${f}: No such file`, 'err');

      if (check) {
        // Checksum list: each line is "<hash>  <name>"
        const lines = node.content.split('\n').filter(Boolean);
        const results = [];
        let ok = true;
        lines.forEach(line => {
          const [hash, name] = line.split(/\s+/);
          const target = HH.getNode(HH.resolvePath(t.cwd, name));
          const matches = target && target.type === 'file' && target.content === HH.ISO_CONTENT && hash === HH.ISO_SHA256;
          results.push(`${name}: ${matches ? 'OK' : 'FAILED'}`);
          if (!matches) ok = false;
        });
        t.print(results.join('\n'), ok ? 'ok' : 'err');
        if (ok) {
          HH.state.archIsoVerified = true;
          HH.save();
          t.print('Checksum verified. Flag: FLAG{iso_verified}', 'ok');
        }
        return;
      }

      if (node.content !== HH.ISO_CONTENT) return t.print(`sha256sum: ${f}: only the Arch image is supported in this lab`, 'err');
      t.print(`${HH.ISO_SHA256}  ${fileName(f)}`);
    },

    dd(t, args) {
      const opts = {};
      args.forEach(a => { const m = a.match(/^(\w+)=(.*)$/); if (m) opts[m[1]] = m[2]; });
      if (!opts.if || !opts.of) return t.print('usage: dd if=<file> of=<device> bs=4M', 'err');
      const src = HH.getNode(HH.resolvePath(t.cwd, opts.if));
      if (!src || src.type !== 'file') return t.print(`dd: failed to open '${opts.if}': No such file or directory`, 'err');
      if (opts.of === '/dev/sda' || opts.of === '/dev/sda2') return t.print(`dd: refusing to write to ${opts.of}: system disk`, 'err');
      if (opts.of === '/dev/sdb') return t.print('dd: /dev/sdb is the RECOVERY-STICK. Use /dev/sdc for the Arch image.', 'err');
      if (opts.of !== '/dev/sdc') return t.print(`dd: ${opts.of}: no such device`, 'err');
      if (src.content !== HH.ISO_CONTENT) return t.print('dd: input is not an Arch image', 'err');
      if (!HH.state.archIsoVerified) return t.print('dd: warning: image not verified. Check it with sha256sum -c first.', 'err');
      HH.state.archUsbWritten = true;
      HH.save();
      t.print(`1+0 records in\n1+0 records out\n${src.content.length} bytes copied to /dev/sdc`);
      t.print('Written. ARCH-LIVE stick is ready. Flag: FLAG{usb_written}', 'ok');
    },

    iwconfig(t) {
      const mon = HH.state.wifiMonitor;
      t.print(
        (mon ? 'wlan0mon' : 'wlan0') + `   IEEE 802.11  Mode:${mon ? 'Monitor' : 'Managed'}  Frequency:2.437 GHz\n` +
        '          Tx-Power=20 dBm   Retry short limit:7\n' +
        'lo        no wireless extensions.\n' +
        'eth0      no wireless extensions.'
      );
    },

    ip(t, args) {
      if (args[0] !== 'link') return t.print('usage: ip link show', 'err');
      const mon = HH.state.wifiMonitor;
      t.print(
        '1: lo: <LOOPBACK,UP> mtu 65536\n' +
        '2: eth0: <BROADCAST,UP> mtu 1500\n' +
        `3: ${mon ? 'wlan0mon' : 'wlan0'}: <BROADCAST> mtu 1500 mode ${mon ? 'monitor' : 'managed'}`
      );
    },

    iw(t, args) {
      if (args[0] !== 'dev' || args[2] !== 'scan') return t.print('usage: iw dev wlan0 scan', 'err');
      t.print(WIFI_NETS.map(n => `BSS ${n.bssid}  freq ${2407 + n.ch * 5}  signal ${n.pwr} dBm  SSID: ${n.essid}`).join('\n'));
    },

    'airmon-ng'(t, args) {
      if (!args.length) {
        return t.print('PHY     Interface   Driver         Chipset\nphy0    wlan0       lab_wifi_drv   LabChip 8812AU');
      }
      if (args[0] !== 'start' || args[1] !== 'wlan0') return t.print('usage: airmon-ng start wlan0', 'err');
      if (HH.state.wifiMonitor) return t.print('monitor mode already enabled on wlan0mon');
      HH.state.wifiMonitor = true;
      HH.save();
      t.print('(mac80211 monitor mode vif enabled for [phy0]wlan0 on [phy0]wlan0mon)\n(mac80211 station mode vif disabled for [phy0]wlan0)');
      t.print('Monitor mode enabled on wlan0mon. Flag: FLAG{monitor_on}', 'ok');
    },

    'airodump-ng'(t, args) {
      if (!HH.state.wifiMonitor) return t.print('airodump-ng: no monitor interface. Run airmon-ng start wlan0 first.', 'err');
      const iface = args.find(a => a.startsWith('wlan'));
      if (!iface) return t.print('usage: airodump-ng wlan0mon', 'err');
      const ch = optValue(args, ['-c']);
      const bssid = optValue(args, ['--bssid']);
      const out = optValue(args, ['-w']);

      if (!ch && !bssid) {
        const lines = ['BSSID              PWR  CH  ENC   ESSID'];
        WIFI_NETS.forEach(n => {
          lines.push(`${n.bssid}  ${String(n.pwr).padStart(4)}  ${String(n.ch).padStart(2)}  ${n.enc.padEnd(5)} ${n.essid}`);
          if (n.comment) lines.push(`    comment: ${n.comment}`);
        });
        return t.print(lines.join('\n'), '');
      }

      const net = WIFI_NETS.find(n => n.bssid === bssid);
      if (!net || String(net.ch) !== String(ch)) return t.print('airodump-ng: no access point matches that BSSID and channel', 'err');
      if (!out) return t.print('airodump-ng: pass -w <name> to save a capture', 'err');
      if (!HH.state.wifiDeauthed) {
        return t.print(`CH ${ch}  listening on ${bssid}\nWPA handshake: none yet. Deauthenticate a client with aireplay-ng, then try again.`, 'err');
      }
      HH.writeFile(HH.resolvePath(t.cwd, `${out}-01.cap`), `EAPOL handshake for ${bssid} essid ${net.essid}\n`);
      HH.state.wifiHandshake = true;
      HH.save();
      t.print(`CH ${ch}  listening on ${bssid}\nWPA handshake: ${bssid}\nCapture saved to ${out}-01.cap`);
      t.print('Handshake captured. Flag: FLAG{handshake_captured}', 'ok');
    },

    'aireplay-ng'(t, args) {
      if (!HH.state.wifiMonitor) return t.print('aireplay-ng: wlan0mon is not in monitor mode', 'err');
      const bssid = optValue(args, ['-a']);
      const iface = args.find(a => a.startsWith('wlan'));
      if (!args.includes('-0') || !bssid || !iface) return t.print('usage: aireplay-ng -0 <count> -a <BSSID> wlan0mon', 'err');
      if (!WIFI_NETS.some(n => n.bssid === bssid)) return t.print(`aireplay-ng: no access point ${bssid}`, 'err');
      t.print(`Sending 64 directed DeAuth frames to ${bssid} (count ${optValue(args, ['-0']) || args[1]}) ...`);
      HH.state.wifiDeauthed = true;
      HH.save();
      t.print('Client deauthenticated. Start airodump-ng on the channel now to catch the handshake.', 'ok');
    },

    hcxdumptool(t, args) {
      if (!HH.state.wifiMonitor) return t.print('hcxdumptool: interface is not in monitor mode', 'err');
      const out = optValue(args, ['-o']);
      if (!out) return t.print('usage: hcxdumptool -i wlan0mon -o pmkid.pcap', 'err');
      t.print('hcxdumptool: scanning for PMKIDs ...\nPMKID found for LabNet-5G (' + LABNET_BSSID + ')\nCapture saved to ' + out);
      HH.writeFile(HH.resolvePath(t.cwd, out), 'PMKID capture for ' + LABNET_BSSID + '\n');
      HH.state.wifiHandshake = true;
      HH.state.wifiPmkid = true;
      HH.save();
      t.print('PMKID captured. Flag: FLAG{handshake_captured}', 'ok');
    },

    hcxpcaptool(t, args) {
      const z = optValue(args, ['-z']);
      const f = args.find(a => a.endsWith('.pcap'));
      if (!z || !f) return t.print('usage: hcxpcaptool -z pmkid.hash pmkid.pcap', 'err');
      const src = HH.getNode(HH.resolvePath(t.cwd, f));
      if (!src) return t.print(`hcxpcaptool: ${f}: No such file`, 'err');
      HH.writeFile(HH.resolvePath(t.cwd, z), `WPA*01*PMKID*${LABNET_BSSID.replace(/:/g, '')}*essid:LabNet-5G\n`);
      t.print(`hash written to ${z}`);
    },

    'aircrack-ng'(t, args) {
      const wl = optValue(args, ['-w']);
      const cap = args.find(a => a.endsWith('.cap'));
      if (!wl || !cap) return t.print('usage: aircrack-ng -w <wordlist> <capture.cap>', 'err');
      const cf = HH.getNode(HH.resolvePath(t.cwd, cap));
      if (!cf) return t.print(`aircrack-ng: ${cap}: No such file`, 'err');
      const wf = HH.getNode(HH.resolvePath(t.cwd, wl));
      if (!wf || wf.type !== 'file') return t.print(`aircrack-ng: ${wl}: No such file`, 'err');
      t.print(`Opening ${cap}\nReading packets ... 1 handshake for LabNet-5G\nTesting ${wf.content.split('\n').filter(Boolean).length} keys ...`);
      const key = wf.content.split('\n').find(k => k === 'Lab-Summer26!');
      if (!key) return t.print('KEY NOT FOUND', 'err');
      t.print(`KEY FOUND! [ ${key} ]`, 'ok');
      t.print('Wi-Fi password cracked. Flag: FLAG{wifi_key_cracked}', 'ok');
      HH.state.wifiCracked = true;
      HH.save();
    },

    hashcat(t, args) {
      const mode = optValue(args, ['-m']);
      const files = args.filter(a => !a.startsWith('-') && a !== mode);
      if (mode !== '16800') return t.print('hashcat: only mode 16800 (WPA PMKID) is available in this lab', 'err');
      if (files.length < 2) return t.print('usage: hashcat -m 16800 <hashes> <wordlist>', 'err');
      const hf = HH.getNode(HH.resolvePath(t.cwd, files[0]));
      const wf = HH.getNode(HH.resolvePath(t.cwd, files[1]));
      if (!hf || !wf) return t.print('hashcat: hash or wordlist file not found', 'err');
      if (!hf.content.startsWith('WPA*01*')) return t.print('hashcat: no valid hashes found', 'err');
      const key = wf.content.split('\n').find(k => k === 'Lab-Summer26!');
      t.print(`hashcat (lab build) mode 16800 ... ${wf.content.split('\n').filter(Boolean).length} candidates`);
      if (!key) return t.print('Exhausted. No password found.', 'err');
      t.print(`${hf.content.trim()}:${key}`, 'ok');
      t.print('Wi-Fi password cracked. Flag: FLAG{wifi_key_cracked}', 'ok');
      HH.state.wifiCracked = true;
      HH.save();
    },

    tasks(t) {
      const lines = [];
      HH.LEVELS.forEach(level => {
        const tasks = HH.TASKS.filter(task => task.level === level.id);
        lines.push(`Level ${level.id}: ${level.name}`);
        tasks.forEach(task => {
          lines.push(`  ${HH.isSolved(task.id) ? '[x]' : '[ ]'} ${task.title} (${task.points} pts)`);
        });
      });
      t.print(lines.join('\n') + `\n\nPoints: ${HH.state.points} / ${HH.TOTAL_POINTS}   Coins: ${HH.state.coins}`);
    },

    points(t) {
      const next = HH.nextHack();
      t.print(
        `Points: ${HH.state.points} / ${HH.TOTAL_POINTS}\n` +
        `Coins: ${HH.state.coins}\n` +
        `Tasks solved: ${HH.state.solved.length} / ${HH.TASKS.length}\n` +
        (next ? `Next hack: ${next.cmd} (${next.name}) at ${next.points} points` : 'All hacks unlocked.')
      );
    },

    hacks(t) {
      t.print(HH.HACKS.map(h =>
        `${HH.hackUnlocked(h.cmd) ? 'UNLOCKED' : 'LOCKED  '}  ${h.cmd.padEnd(8)} ${h.name} (${h.points} pts)`
      ).join('\n'));
    },

    hint(t, args) {
      let task;
      if (args[0]) {
        const n = Number(args[0]);
        task = HH.TASKS[n - 1] || HH.taskById(args[0]);
        if (!task) return t.print(`hint: no such task: ${args[0]}`, 'err');
      } else {
        task = HH.TASKS.find(x => !HH.isSolved(x.id));
      }
      if (!task) return t.print('All tasks solved. Nice work.', 'ok');
      t.print(`${task.title}: ${task.hint}`);
    },

    man(t, args) {
      if (!args.length) return t.print('usage: man <command>   or   man -k <keyword>', 'err');
      if (args[0] === '-k') {
        const key = (args[1] || '').toLowerCase();
        if (!key) return t.print('usage: man -k <keyword>', 'err');
        const hits = Object.keys(HH.MAN_PAGES).filter(n => HH.MAN_PAGES[n].summary.toLowerCase().includes(key));
        if (!hits.length) return t.print(`nothing appropriate for ${key}`, 'err');
        return t.print(hits.map(n => `${n} (${HH.MAN_PAGES[n].section})  - ${HH.MAN_PAGES[n].summary}`).join('\n'));
      }
      const page = HH.MAN_PAGES[args[0]];
      if (!page) return t.print(`No manual entry for ${args[0]}`, 'err');
      t.print(page.text);
    },

    browser(t, args) {
      const url = args[0];
      if (!url) return t.print('usage: browser <address>   e.g. browser chodan.website', 'err');
      HH.openBrowserAt(url);
      t.print(`Opening GChromo at ${url} ...`, 'ok');
    },

    submit(t, args) {
      const flag = args.join(' ');
      if (!flag) return t.print('usage: submit FLAG{...}', 'err');
      const r = HH.submitFlag(flag);
      if (r.reason === 'dupe') return t.print(`Already solved: ${r.task.title}`);
      if (!r.ok) return t.print('Wrong flag. Keep digging.', 'err');
      t.print(`Correct! Task solved: ${r.task.title}`, 'ok');
      t.print(`+${r.task.points} points, +${r.task.points} coins. Total points: ${r.points}`, 'ok');
      r.unlocked.forEach(h => t.print(`New hack unlocked: ${h.cmd} (${h.name})`, 'ok'));
    },

    scan(t) {
      if (!requireHack(t, 'scan')) return;
      t.print('gada.priyank scanner 2026.12   target: 10.0.0.0/24\nScanning 256 hosts...');
      HH.markScanned();
      t.print(
        `10.0.0.1    gateway      filtered\n` +
        `${HH.TARGET}   lab-target   22/tcp open  ssh  OpenSSH 9.6\n` +
        `             banner: FLAG{network_mapped}\n\n` +
        `Scan complete: 1 host up.`
      );
    },

    crack(t) {
      if (!requireHack(t, 'crack')) return;
      t.print(
        'hashcrack 2026.12   wordlist: lab-small (4 entries)\n' +
        'Target: /etc/shadow   user=admin\n' +
        '[1/4] password123 ... no\n' +
        '[2/4] letmein ........ no\n' +
        '[3/4] gada2026 ....... no\n' +
        '[4/4] s3cret-lab ..... MATCH'
      );
      t.print('Cracked admin password: s3cret-lab\nRecovered token: FLAG{hash_cracked}', 'ok');
    },

    exploit(t, args) {
      if (!requireHack(t, 'exploit')) return;
      if (!HH.state.scanned) return t.print('exploit: no target. Run scan first.', 'err');
      const ip = args[0];
      if (ip !== HH.TARGET) {
        return t.print(`exploit: ${ip || '(missing target)'} is not a known host. Usage: exploit ${HH.TARGET}`, 'err');
      }
      t.print(`Sending payload to ${ip}:22 ...\nAuthenticating ... ok\nSpawning shell ... ok`);
      t.print('uid=0(root) gid=0(root)\nRoot access obtained. Flag: FLAG{root_obtained}', 'ok');
      HH.markExploited();
    },

    clean(t) {
      if (!requireHack(t, 'clean')) return;
      if (!HH.state.exploited) return t.print('clean: nothing to clean yet. Exploit the target first.', 'err');
      t.print('Wiping /var/log/auth.log ... done\nWiping shell history ... done\nLogs clean. Flag: FLAG{logs_wiped}', 'ok');
    },

    reset(t, args) {
      if (!args.includes('--confirm')) {
        return t.print('This wipes all points, coins and tasks. Run: reset --confirm', 'err');
      }
      HH.reset();
      t.print('Progress reset. Points: 0   Coins: 0', 'ok');
    }
  };

  // Mounting the Arch target disk (kept out of the main list so `help` stays short).
  LINUX_COMMANDS.__archMount = function (t) {
    HH.state.archMounted = true;
    HH.save();
    t.print('Mounted /dev/sdd1 on /mnt (ext4, read-write)', 'ok');
    t.print('Target disk is ready. Flag: FLAG{disk_ready}', 'ok');
  };

  class Terminal {
    /**
     * opts.commands  command table (default: Linux)
     * opts.prompt    () => prompt string
     * opts.banner    array of lines
     * opts.noPaths   disable path completion (NovaWin prompt)
     * opts.onExit    called by `exit`
     */
    constructor(container, opts = {}) {
      this.commands = opts.commands || LINUX_COMMANDS;
      this.isLinux = !opts.commands;
      this.customPrompt = opts.prompt || null;
      this.noPaths = !!opts.noPaths;
      this.cwd = HH.HOME;
      this.history = [];
      this.hIndex = 0;
      this.onExit = opts.onExit || null;

      this.root = el('div', 'term');
      this.out = el('div');
      this.row = el('div', 'term-row');
      this.promptEl = el('span', 'term-prompt');
      this.input = el('input', 'term-input');
      this.input.type = 'text';
      this.input.autocomplete = 'off';
      this.input.spellcheck = false;
      this.row.append(this.promptEl, this.input);
      this.root.append(this.out, this.row);

      container.innerHTML = '';
      container.append(this.root);

      this.root.addEventListener('click', () => this.input.focus());
      this.input.addEventListener('keydown', e => this.onKey(e));

      const banner = opts.banner || [
        `${HH.OS.linux.short} (tty1)`,
        'Welcome gada.priyank. Type "help" for commands, "tasks" for objectives.'
      ];
      banner.forEach(l => this.print(l));
      this.renderPrompt();
      this.input.focus();
    }

    promptText() {
      if (this.customPrompt) return this.customPrompt();
      return `┌──(gada.priyank㉿kali)-[${HH.displayPath(this.cwd)}]\n└─$`;
    }

    renderPrompt() {
      this.promptEl.textContent = this.promptText() + ' ';
    }

    print(text, cls = '') {
      String(text).split('\n').forEach(line => {
        const d = el('div', 'term-line ' + cls);
        d.textContent = line || ' ';
        this.out.append(d);
      });
      this.root.scrollTop = this.root.scrollHeight;
    }

    onKey(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = this.input.value;
        this.input.value = '';
        this.run(v);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.hIndex > 0) {
          this.hIndex--;
          this.input.value = this.history[this.hIndex];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.hIndex < this.history.length) {
          this.hIndex++;
          this.input.value = this.history[this.hIndex] || '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.complete();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        this.out.innerHTML = '';
      } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        this.print(this.promptText() + ' ' + this.input.value + '^C');
        this.input.value = '';
      }
    }

    run(raw) {
      this.print(this.promptText() + ' ' + raw);
      const line = raw.trim();
      if (!line) return;

      this.history.push(line);
      this.hIndex = this.history.length;

      const [cmd, ...args] = tokenize(line);
      const fn = Object.prototype.hasOwnProperty.call(this.commands, cmd) && !cmd.startsWith('__') ? this.commands[cmd] : null;
      try {
        if (!fn) this.print(`bash: ${cmd}: command not found`, 'err');
        else fn(this, args);
      } catch (err) {
        this.print(`error: ${err.message}`, 'err');
      }

      // First time a Linux command is used, show a notification with how it works.
      if (this.isLinux && fn && HH.COMMAND_HELP[cmd] && !notifiedCommands.has(cmd) && HH.notify) {
        notifiedCommands.add(cmd);
        HH.notify({
          title: 'Command: ' + cmd,
          body: HH.COMMAND_HELP[cmd].what + ' Usage: ' + HH.COMMAND_HELP[cmd].usage
        });
      }
      this.renderPrompt();
    }

    complete() {
      if (this.noPaths) return;
      const value = this.input.value;
      const parts = value.split(' ');

      if (parts.length === 1) {
        const matches = Object.keys(this.commands).filter(c => !c.startsWith('__') && c.startsWith(value));
        if (matches.length === 1) this.input.value = matches[0] + ' ';
        else if (matches.length > 1) this.print(matches.join('  '));
        return;
      }

      const last = parts[parts.length - 1];
      const slash = last.lastIndexOf('/');
      const dirPart = slash >= 0 ? last.slice(0, slash + 1) : '';
      const base = slash >= 0 ? last.slice(slash + 1) : last;
      const node = HH.getNode(HH.resolvePath(this.cwd, dirPart || '.'));
      if (!node || node.type !== 'dir') return;

      const matches = Object.keys(node.children).filter(n => n.startsWith(base));
      if (matches.length === 1) {
        const child = node.children[matches[0]];
        parts[parts.length - 1] = dirPart + matches[0] + (child.type === 'dir' ? '/' : ' ');
        this.input.value = parts.join(' ');
      } else if (matches.length > 1) {
        this.print(matches.join('  '));
      }
    }
  }

  HH.Terminal = Terminal;
  HH.LINUX_COMMANDS = LINUX_COMMANDS;
  HH.WIFI_NETS = WIFI_NETS;
})();
