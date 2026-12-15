/* gada.priyank - "Connect @gada.priyank": guides, command reference, common details and the coin-based solutions shop. */
(function () {
  'use strict';
  const HH = window.HH;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  const GUIDES = [
    {
      title: 'BIOS basics',
      body: [
        'The firmware runs before any operating system. At power-on, the POST screen shows the board serial number and the keys you can press.',
        'DEL (or F2) opens BIOS Setup. F12 opens the boot menu, where you choose which disk or device to start.',
        'Setup has five tabs: Main, Advanced, Security, Boot, Save & Exit. Changes to the boot order apply only after you save with F10.'
      ]
    },
    {
      title: 'Firmware attack overview',
      body: [
        'Common ways firmware gets compromised: guessing or reusing default passwords, tampering with firmware code, booting unsigned images, running on legacy firmware without Secure Boot, and tampering in the supply chain.',
        'Each BIOS challenge in this game follows one of those methods.'
      ]
    },
    {
      title: 'Defending firmware (what the lab teaches)',
      body: [
        'Turn on Secure Boot so only signed code runs before the OS.',
        'Set a strong, unique supervisor password. Do not keep the vendor default.',
        'Install firmware updates only from the vendor.',
        'Limit physical access to the machine, since resetting firmware settings usually needs hands on the hardware.'
      ]
    },
    {
      title: 'Dual boot: Kali Linux and NovaWin 11',
      body: [
        'One machine can hold two systems on separate disks. The boot order decides which one starts by default.',
        'Press F12 at POST to pick a system once, without changing the boot order.',
        'Each system has its own accounts. Files on one disk are not visible from the other unless you mount that disk.'
      ]
    },
    {
      title: 'Linux basics for the lab',
      body: [
        'Paths use / as the root. ~ means your home folder. Hidden files start with a dot and need ls -a.',
        'Decode text with base64 -d. Mount another disk with mount <device> <folder>. Copy with cp <source> <destination>.',
        'Tab autocompletes commands and paths. Up and down arrows recall earlier commands.'
      ]
    },
    {
      title: 'NovaWin 11 and the Sticky Keys method',
      body: [
        'Sticky Keys is an accessibility feature. Pressing Shift five times on the lock screen starts its program, sethc.exe, which lives in the System32 folder.',
        'If that program is replaced with something else, the lock screen runs the replacement with SYSTEM rights.',
        'From a SYSTEM prompt you can change local account passwords with net user <account> <password>.',
        'Defense: protect System32, watch for changes to system programs, and keep the machine physically secured.'
      ]
    },
    {
      title: 'Browsing with GChromo',
      body: [
        'GChromo is the browser on the Linux desktop. Type an address in the bar, or open a site from a bookmark or a tile on the start page.',
        'Tabs keep several sites open. The + button opens a new tab and the × on a tab closes it.',
        'In the Linux terminal, browser <address> opens GChromo at a site, for example browser chodan.website.',
        'Files you download from a site are saved to ~/Downloads. Check them in Files or with ls ~/Downloads.'
      ]
    },
    {
      title: 'Internet scanners (Chodan)',
      body: [
        'Scanners like Chodan index internet-facing hosts. Each record has an IP address, the open ports, the organisation that owns the address, the hostname, and the server banner (User-Agent).',
        'Search for a service name such as apache, then read the table. Ports tell you what is listening. Banners often show the software and its version.',
        'Defense: close unused ports and do not publish version banners.'
      ]
    },
    {
      title: 'URL, file and IP scanning (TotalVirus)',
      body: [
        'Scanners check a URL, a file or an IP address against engine verdicts and reputation data.',
        'A double extension such as name.pdf.exe hides an executable behind a document name. Always check the full file name.',
        'Defense: scan downloads before opening them, and block known bad addresses at the firewall.'
      ]
    },
    {
      title: 'CVE databases (Vul-DB)',
      body: [
        'A CVE id, such as CVE-2026-1137, names one public vulnerability. Vul-DB stores three parts for each one: a summary, CVSS metrics, and the advisory with its references.',
        'CVSS gives a base score from 0 to 10 and a vector string. The vector says how the flaw is reached (network or local), whether a user must act, and what it affects.',
        'Always read the advisory for the fixed version and the workaround.'
      ]
    },
    {
      title: 'Reading manual pages (man)',
      body: [
        'man <command> opens the manual page for a command. Sections include NAME, SYNOPSIS, DESCRIPTION, OPTIONS and SEE ALSO.',
        'man -k <word> searches the manual index for pages that mention a word, for example man -k network.',
        'Follow SEE ALSO to find the next related command.'
      ]
    },
    {
      title: 'Mithub and proof-of-concept code',
      body: [
        'Code hosting sites keep proof-of-concept (PoC) code for a CVE: a README that explains the flaw, and a script such as exploit.py.',
        'Search by CVE id, open the repository, and read the README and LICENSE before you look at the code.',
        'Lab rule: the PoC files in this game are stubs that only print what they would test. Real exploits are only for systems you own or have permission to test.'
      ]
    },
    {
      title: 'Linux command line basics (1.1 Terminal)',
      body: [
        'In cyber security, Linux is everywhere: servers, security tools and hacking environments. Before you can defend systems or investigate incidents, you need to move around Kali Linux from the command line.',
        'The terminal is a text interface for controlling the system. You type a command and the system does exactly that. Analysts use it because it is faster than clicking, it gives more control, and many security tools only run there.',
        'Open it from the Desktop, or from the start menu. The prompt shows your user, the machine name and the folder you are in, for example ┌──(gada.priyank㉿kali)-[~] with └─$ on the line below.',
        'Lab storyline: you are the new IT support engineer on the Cyber Operations Support Team. Your supervisor left a note asking you to explore the terminal and collect a system report.'
      ]
    },
    {
      title: 'Navigating the file system (1.2 pwd, ls, cd, cat, find)',
      body: [
        'pwd (print working directory) shows the folder you are in. Your home folder is ~, which is /home/gada.priyank.',
        'ls lists the contents of a folder. ls -l adds details such as permissions, owner, size and date. Hidden files start with a dot, so use ls -a (or ls -al) to show them.',
        'cd <folder> moves into a folder. cd .. moves up one level. cd with no folder goes back to your home folder.',
        'cat <file> prints the content of a file. Use it to read text files such as notes and reports.',
        'find <folder> -name <name> searches a folder tree for a file by name and prints its full path. Use ~ as the folder to search your whole home folder. Searches can take a moment on large trees.',
        'Use the full path that find prints with cd, then ls to confirm the file is there, and cat to read it.'
      ]
    },
    {
      title: 'System information (1.3 uname, whoami, df -h)',
      body: [
        'whoami prints the user you are logged in as.',
        'uname -a prints a full line of system information: the kernel name (Linux), the machine name, the kernel version, the build date, the hardware type and the operating system. Plain uname prints only the kernel name.',
        'df -h shows disk space for each file system. -h means human-readable, so sizes read as 12G or 774M instead of long byte counts. tmpfs entries are temporary file systems kept in memory, not on the physical disk.',
        'cat /etc/os-release prints the distribution details (name, version and ID). It is clearer than uname for finding the distribution name.',
        'Each step in the system report is a small command. Combine them, write the results down, and check the answer against the file that the supervisor asked for.'
      ]
    },
    {
      title: 'Advanced static analysis (malware reverse engineering)',
      body: [
        'Static analysis studies a program without running it. You examine its code, its file headers and its static properties. The goal is to understand what the program does, find its weaknesses, and write signatures that detect it.',
        'Dynamic analysis runs the program in a controlled lab and watches what it does. Advanced static analysis goes deeper: it uncovers hidden or obfuscated code by reading the disassembly and the decompiled code.',
        'A compiler turns C or C++ source into an executable. A disassembler translates the machine code back into assembly instructions. Read them with the addresses, the opcodes (the raw bytes), the instruction (PUSH, MOV, CALL, CMP, JNE and so on), the operands, and any comments.',
        'Basic tools in this lab: file identifies the type of a file, strings lists readable text inside it, xxd shows raw bytes, and objdump -d disassembles code.',
        'Analysis steps: identify the entry point and the system calls it makes; find the code sections; follow the control flow (which branch runs under which condition); trace which functions are called; then decide what the program does and where its weak point is.',
        'Pattern to watch for: a comparison (CMP) followed by a conditional jump (JE, JNE, JG and so on). The jump decides which code path runs, such as access granted or access denied.'
      ]
    },
    {
      title: 'Ghidra reverse engineering tool',
      body: [
        'Ghidra is a free, open-source reverse engineering tool. It analyses compiled code and can decompile it into readable pseudo-C, disassemble it into assembly, and help you navigate the structure of a program. Install it from Software Center first.',
        'Workflow: open Ghidra and create a Non-Shared project (it stays private to you). Use File > Import File to bring in HelloWorld.exe from the Desktop. Double-click the program, answer Yes to analyse it, keep the default options and wait until the progress reaches 100%.',
        'Code Browser layout: Program Trees lists the sections (.text holds code, .rdata holds read-only data such as strings, .data holds variables). Symbol Tree lists Imports (functions from other libraries), Exports and Functions. Listing shows the disassembly with columns for address, bytes, instruction, operands and comments. Decompile shows the pseudo-C for the selected function.',
        'Search > For Strings lists every string Ghidra found in the program. Strings often reveal what the program prints and which APIs it uses.',
        'Ghidra usually opens at the entry point, not at main(). Two ways to reach main: follow the call chain from the entry (entry calls __tmainCRTStartup, which calls _main), or type main in the Symbol Tree filter and double-click _main.',
        'In this lab, _main calls MessageBoxA with the strings "Hello World" and "HelloWorld". Push instructions set up the arguments before the CALL. This is how you recognise a message box in assembly.'
      ]
    }
  ];

  const DETAILS = [
    'Flags look like FLAG{...}. Find one, then submit it with: submit FLAG{...}  (or in the Tasks window).',
    'Points are your lifetime score. They never go down. Points unlock hacks: crack at 50, exploit at 100, clean at 150.',
    'Coins are your spendable wallet. You earn one coin for each point from a solved task. Coins buy hints and solutions in the Solutions section.',
    'Keys: DEL or F2 opens BIOS Setup. F12 opens the boot menu. F10 saves in Setup. Esc goes back.',
    'Every hack starts with help: type help <command> in the Linux terminal for usage.',
    'Coins are optional. You can solve every task without buying anything; purchases only save time.'
  ];

  const SECTIONS = ['Guides', 'Commands', 'Common details', 'Solutions'];

  const ICON_SVG =
    '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">' +
    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22.5z"/>' +
    '<path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22.5z"/>' +
    '</svg>';

  HH.CONNECT_ICON = ICON_SVG;

  HH.openConnect = function () {
    if (HH.focusIfOpen('connect')) return;

    const app = el('div', 'connect');
    const head = el('div', 'connect-head');
    head.append(el('span', 'connect-logo', ''), el('span', 'connect-title', 'Connect @gada.priyank'));
    head.querySelector('.connect-logo').innerHTML = ICON_SVG;
    const wallet = el('span', 'connect-wallet');
    head.append(wallet);

    const nav = el('div', 'connect-nav');
    const main = el('div', 'connect-main');
    app.append(head, el('div', 'connect-split'));
    app.querySelector('.connect-split').append(nav, main);

    let current = 'Guides';
    const openGuides = new Set();

    function renderNav() {
      nav.innerHTML = '';
      SECTIONS.forEach(name => {
        const b = el('button', 'connect-nav-btn' + (name === current ? ' active' : ''), name);
        b.addEventListener('click', () => { current = name; render(); });
        nav.append(b);
      });
    }

    function renderGuides() {
      GUIDES.forEach((g, i) => {
        const card = el('div', 'connect-card');
        const title = el('div', 'connect-card-title', g.title);
        title.addEventListener('click', () => {
          if (openGuides.has(i)) openGuides.delete(i); else openGuides.add(i);
          render();
        });
        card.append(title);
        if (openGuides.has(i)) {
          g.body.forEach(p => card.append(el('p', 'connect-p', p)));
        }
        main.append(card);
      });
    }

    function renderCommands() {
      main.append(el('p', 'connect-p', 'Linux terminal commands. Each hack command unlocks with points.'));
      Object.keys(HH.COMMAND_HELP).forEach(cmd => {
        const h = HH.COMMAND_HELP[cmd];
        const card = el('div', 'connect-card');
        card.append(el('div', 'connect-card-title', cmd));
        card.append(el('div', 'connect-p', h.what));
        card.append(el('code', 'connect-code', 'Usage: ' + h.usage));
        main.append(card);
      });
      const win = el('div', 'connect-card');
      win.append(el('div', 'connect-card-title', 'NovaWin 11 prompt'));
      win.append(el('div', 'connect-p', 'help, whoami, cls, echo, dir, net user, exit. Reset an account password with: net user admin <new password>'));
      main.append(win);
    }

    function renderDetails() {
      DETAILS.forEach(d => main.append(el('p', 'connect-p', d)));
    }

    function renderSolutions() {
      main.append(el('p', 'connect-p',
        `Hint costs ${HH.HINT_COST} coins. Full solution costs ${HH.SOLUTION_COST} coins. Solving a task still needs its flag.`));
      HH.LEVELS.forEach(level => {
        main.append(el('div', 'connect-section', `Level ${level.id}: ${level.name}`));
        HH.TASKS.filter(t => t.level === level.id).forEach(task => {
          const bought = HH.state.bought[task.id] || {};
          const card = el('div', 'connect-card');
          const title = el('div', 'connect-card-title', (HH.isSolved(task.id) ? '[x] ' : '[ ] ') + task.title);
          card.append(title);

          const btns = el('div', 'connect-btns');
          const hintBtn = el('button', 'btn', bought.hint ? 'Hint shown' : `Hint (${HH.HINT_COST} coins)`);
          const solBtn = el('button', 'btn', bought.solution ? 'Solution shown' : `Solution (${HH.SOLUTION_COST} coins)`);
          hintBtn.addEventListener('click', () => buy(task, 'hint'));
          solBtn.addEventListener('click', () => buy(task, 'solution'));
          btns.append(hintBtn, solBtn);
          card.append(btns);

          if (bought.hint) card.append(el('div', 'connect-p', 'Hint: ' + task.hint));
          if (bought.solution) card.append(el('div', 'connect-p', 'Solution: ' + task.solution));
          main.append(card);
        });
      });
    }

    function buy(task, kind) {
      const r = HH.buy(task.id, kind);
      if (!r.ok && r.reason === 'coins') {
        HH.notify({
          app: 'Connect @gada.priyank',
          title: 'Not enough coins',
          body: `This costs ${r.cost} coins. You have ${HH.state.coins}. Solve tasks to earn coins.`
        });
      } else if (r.ok && !r.already) {
        HH.notify({
          app: 'Connect @gada.priyank',
          title: kind === 'hint' ? 'Hint unlocked' : 'Solution unlocked',
          body: `${task.title}: -${r.cost} coins. Coins left: ${HH.state.coins}.`
        });
      }
      render();
    }

    function render() {
      wallet.textContent = `Coins: ${HH.state.coins}   Points: ${HH.state.points}`;
      renderNav();
      main.innerHTML = '';
      if (current === 'Guides') renderGuides();
      else if (current === 'Commands') renderCommands();
      else if (current === 'Common details') renderDetails();
      else renderSolutions();
    }

    const onState = () => render();
    document.addEventListener('hh:state', onState);
    render();
    HH.makeWindow('connect', 'Connect @gada.priyank', app, {
      w: 760,
      h: 500,
      onClose: () => document.removeEventListener('hh:state', onState)
    });
  };
})();
