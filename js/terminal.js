/* HackHub - terminal emulator. Used by the Linux shell and the NovaWin 11 command prompt. */
(function () {
  'use strict';
  const HH = window.HH;

  const HELP = `Core commands:
  help [command]       show this list, or help for one command
  ls [-a] [path]       list directory contents
  cd [path]            change directory
  pwd                  print working directory
  cat <file>           print a file
  base64 [-d] <file>   encode or decode a file
  mount [dev] [dir]    list disks, or attach one to a folder
  cp <src> <dst>       copy a file
  echo <text>          print text
  whoami, id           show the current user
  uname -a             system information
  history              show command history
  clear                clear the screen (Ctrl+L)
  exit                 close this terminal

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

    hostname(t) { t.print('hackhub-lab'); },

    uname(t) { t.print('HackHub Linux 2026.12 LTS hackhub-lab 6.18.0-hackhub x86_64'); },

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
      let target = t.cwd;
      for (const a of args) {
        if (a.startsWith('-')) { if (a.includes('a')) all = true; }
        else target = a;
      }
      const abs = HH.resolvePath(t.cwd, target);
      const node = HH.getNode(abs);
      if (!node) return t.print(`ls: cannot access '${target}': No such file or directory`, 'err');
      if (node.type === 'file') return t.print(target);

      const list = [];
      if (all) list.push('.', '..');
      Object.keys(node.children).sort().forEach(name => {
        if (!all && name.startsWith('.')) return;
        const child = node.children[name];
        list.push(child.type === 'dir' ? name + '/' : name);
      });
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
        dstPath = dstPath + '/' + srcPath.split('/').pop();
        dstNode = HH.getNode(dstPath);
      }
      const parentPath = dstPath.slice(0, dstPath.lastIndexOf('/')) || '/';
      const parent = HH.getNode(parentPath);
      if (!parent || parent.type !== 'dir') return t.print(`cp: cannot create '${files[1]}': No such directory`, 'err');
      if (dstNode && dstNode.restricted) return t.print(`cp: cannot overwrite '${files[1]}': Permission denied`, 'err');

      const name = dstPath.split('/').pop();
      parent.children[name] = JSON.parse(JSON.stringify(src));
      t.print(`'${files[0]}' -> '${files[1]}'`);

      if (dstPath === '/mnt/win/NovaWin/System32/sethc.exe' && srcPath.endsWith('/cmd.exe')) {
        HH.state.sethcReplaced = true;
        HH.save();
        t.print('Sticky Keys hook planted. Flag: FLAG{sethc_planted}', 'ok');
      }
    },

    tasks(t) {
      const lines = [];
      HH.LEVELS.forEach(level => {
        const tasks = HH.TASKS.filter(task => task.level === level.id);
        lines.push(`Level ${level.id}: ${level.name}`);
        tasks.forEach((task, i) => {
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
      t.print('HackHub scanner 2026.12   target: 10.0.0.0/24\nScanning 256 hosts...');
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
        '[3/4] hackhub2026 .... no\n' +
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
        `${HH.OS.linux.short} (lab-tty1)`,
        'Welcome gada.priyank. Type "help" for commands, "tasks" for objectives.'
      ];
      banner.forEach(l => this.print(l));
      this.renderPrompt();
      this.input.focus();
    }

    promptText() {
      if (this.customPrompt) return this.customPrompt();
      return `gada.priyank@hackhub-lab:${HH.displayPath(this.cwd)}$`;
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
      const fn = Object.prototype.hasOwnProperty.call(this.commands, cmd) ? this.commands[cmd] : null;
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
        const matches = Object.keys(this.commands).filter(c => c.startsWith(value));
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
})();
