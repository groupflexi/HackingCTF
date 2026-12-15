/* gada.priyank - extra Linux commands for the command-line and static analysis levels:
 * find, df, file, strings, xxd, objdump and ghidra.
 * They are added to the same command table the terminal uses.
 * Sample files (samples/crackme.exe) carry their analysis output in a `sample` field.
 */
(function () {
  'use strict';
  const HH = window.HH;
  const C = HH.LINUX_COMMANDS;

  function globToRegex(glob) {
    const esc = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
    return new RegExp('^' + esc + '$');
  }

  function parseNumber(v) {
    if (v === undefined) return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  function isText(s) {
    return /^[\x09\x0a\x0d\x20-\x7e]*$/.test(s);
  }

  // Lines of a plain hex dump built from the file's bytes (used for files without a sample).
  function hexLinesFor(content) {
    const bytes = unescape(encodeURIComponent(content));
    const lines = [];
    for (let off = 0; off < bytes.length; off += 16) {
      const chunk = bytes.slice(off, off + 16);
      const hex = [];
      for (let i = 0; i < chunk.length; i += 2) {
        const pair = chunk.slice(i, i + 2);
        hex.push(Array.from(pair, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
      }
      const ascii = Array.from(chunk, c => {
        const code = c.charCodeAt(0);
        return code >= 0x20 && code < 0x7f ? c : '.';
      }).join('');
      lines.push(`${off.toString(16).padStart(8, '0')}: ${hex.join(' ').padEnd(39)}  ${ascii}`);
    }
    return lines;
  }

  C.find = function (t, args) {
    let start = '.';
    let pattern = null;
    let type = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-name') pattern = args[++i];
      else if (a === '-type') type = args[++i];
      else if (!a.startsWith('-')) start = a;
    }
    const abs = HH.resolvePath(t.cwd, start);
    const root = HH.getNode(abs);
    if (!root) return t.print(`find: '${start}': No such file or directory`, 'err');
    if (!pattern) return t.print('find: usage: find <folder> -name <pattern>', 'err');

    const re = globToRegex(pattern);
    const hits = [];
    const walk = (base, node) => {
      Object.keys(node.children).sort().forEach(name => {
        const child = node.children[name];
        const full = (base === '/' ? '' : base) + '/' + name;
        const typeOk = !type || (type === 'd' ? child.type === 'dir' : child.type === 'file');
        if (re.test(name) && typeOk) hits.push(full);
        if (child.type === 'dir') walk(full, child);
      });
    };
    if (re.test(abs.split('/').pop() || '') && (!type || type === 'd')) hits.push(abs);
    if (root.type === 'dir') walk(abs === '/' ? '/' : abs, root);
    if (!hits.length) return;
    t.print(hits.join('\n'));
  };

  C.df = function (t) {
    t.print(
      'Filesystem      Size  Used Avail Use% Mounted on\n' +
      '/dev/sda1       256G   12G  232G   5% /\n' +
      'tmpfs           1.9G     0  1.9G   0% /dev/shm\n' +
      'tmpfs           774M  1.2M  773M   1% /run\n' +
      'tmpfs           5.0M     0  5.0M   0% /run/lock'
    );
  };

  C.file = function (t, args) {
    const f = args.find(a => !a.startsWith('-'));
    if (!f) return t.print('Usage: file <path>', 'err');
    const node = HH.getNode(HH.resolvePath(t.cwd, f));
    if (!node) return t.print(`${f}: cannot open '${f}' (No such file or directory)`, 'err');
    if (node.type === 'dir') return t.print(`${f}: directory`);
    if (node.sample) {
      t.print(`${f}: ${node.sample.fileType}`);
      return t.print(`lab sample tag: FLAG{static_file_identified}`, 'ok');
    }
    if (node.fileType) return t.print(`${f}: ${node.fileType}`);
    t.print(`${f}: ${isText(node.content) ? 'ASCII text' : 'data'}`);
  };

  C.strings = function (t, args) {
    const f = args.find(a => !a.startsWith('-'));
    if (!f) return t.print('Usage: strings <file>', 'err');
    const node = HH.getNode(HH.resolvePath(t.cwd, f));
    if (!node) return t.print(`strings: '${f}': No such file`, 'err');
    if (node.type !== 'file') return t.print(`strings: '${f}': Is a directory`, 'err');
    const list = node.sample ? node.sample.strings : (node.content.match(/[\x20-\x7e]{4,}/g) || []);
    if (!list.length) return;
    t.print(list.join('\n'));
  };

  C.xxd = function (t, args) {
    let start = 0;
    let length = null;
    let f = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-s') start = parseNumber(args[++i]) || 0;
      else if (a === '-l') length = parseNumber(args[++i]);
      else if (!a.startsWith('-')) f = a;
    }
    if (!f) return t.print('Usage: xxd [-s offset] [-l length] <file>', 'err');
    const node = HH.getNode(HH.resolvePath(t.cwd, f));
    if (!node) return t.print(`xxd: ${f}: No such file or directory`, 'err');
    if (node.type !== 'file') return t.print(`xxd: ${f}: Is a directory`, 'err');

    const lines = node.sample ? node.sample.hexdump : hexLinesFor(node.content);
    const shown = lines.filter(line => {
      const off = parseInt(line.slice(0, 8), 16);
      if (off + 16 <= start) return false;
      if (length !== null && off >= start + length) return false;
      return true;
    });
    t.print(shown.join('\n'));
  };

  C.objdump = function (t, args) {
    const f = args.find(a => !a.startsWith('-'));
    if (!args.includes('-d')) return t.print('objdump: use objdump -d <file> to disassemble code', 'err');
    if (!f) return t.print('objdump: no input file', 'err');
    const node = HH.getNode(HH.resolvePath(t.cwd, f));
    if (!node) return t.print(`objdump: '${f}': No such file`, 'err');
    if (!node.sample) return t.print(`objdump: ${f}: file format not recognized`, 'err');
    t.print(node.sample.disasm.replace(/^\n/, ''));
  };

  C.ghidra = function (t) {
    if (!HH.state.apps.ghidra) {
      return t.print('bash: ghidra: command not found. Install Ghidra from Software Center first.', 'err');
    }
    t.print('Starting Ghidra ...', 'ok');
    if (HH.openGhidra) HH.openGhidra();
  };
})();
