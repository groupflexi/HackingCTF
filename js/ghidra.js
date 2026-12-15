/* gada.priyank - Ghidra, the reverse engineering tool, as an in-game mock.
 * It follows the real program's layout: Project Manager, New Project, Import, the analysis
 * options, the Code Browser (Program Trees, Symbol Tree, Listing, Decompile) and the
 * For Strings search. It is only available after Ghidra is installed from Software Center.
 * Progress is saved in HH.state.ghidra (project, import, analysis).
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

  const PROGRAM_NAME = 'HelloWorld.exe';
  const PROJECT_DIR = '/home/gada.priyank/ghidra_projects';

  // Defined strings in .rdata (address, text).
  const STRINGS = [
    ['00402000', 'Hello World'],
    ['00402010', 'HelloWorld'],
    ['00402020', 'KERNEL32.dll'],
    ['00402030', 'USER32.dll'],
    ['00402040', 'MessageBoxA'],
    ['00402050', 'This program cannot be run in DOS mode.'],
    ['00402080', 'FLAG{ghidra_hidden_string}']
  ];

  // Disassembly of .text: [address, bytes, mnemonic, operands, comment, function-start name or '']
  const LISTING = [
    ['00401000', '55', 'PUSH', 'EBP', '', 'entry'],
    ['00401001', '8bec', 'MOV', 'EBP,ESP', ''],
    ['00401003', 'e828000000', 'CALL', '0x00401030', '; __tmainCRTStartup'],
    ['00401008', '5d', 'POP', 'EBP', ''],
    ['00401009', 'c3', 'RET', '', ''],
    ['00401030', '55', 'PUSH', 'EBP', '', '__tmainCRTStartup'],
    ['00401031', '8bec', 'MOV', 'EBP,ESP', ''],
    ['00401033', 'e848000000', 'CALL', '0x00401080', '; _main'],
    ['00401038', '5d', 'POP', 'EBP', ''],
    ['00401039', 'c3', 'RET', '', ''],
    ['00401080', '55', 'PUSH', 'EBP', '', '_main'],
    ['00401081', '8bec', 'MOV', 'EBP,ESP', ''],
    ['00401083', '6a00', 'PUSH', '0x0', ''],
    ['00401085', '68 10204000', 'PUSH', '0x00402010', '; "HelloWorld"'],
    ['0040108a', '68 00204000', 'PUSH', '0x00402000', '; "Hello World"'],
    ['0040108f', '6a00', 'PUSH', '0x0', ''],
    ['00401091', 'ff1500304000', 'CALL', 'dword ptr [->USER32.DLL::MessageBoxA]', '; lab marker: FLAG{ghidra_messagebox_call}'],
    ['00401097', '33c0', 'XOR', 'EAX,EAX', ''],
    ['00401099', '5d', 'POP', 'EBP', ''],
    ['0040109a', 'c3', 'RET', '', ''],
    ['004010a0', '55', 'PUSH', 'EBP', '', 'FUN_004010a0'],
    ['004010a1', '8bec', 'MOV', 'EBP,ESP', ''],
    ['004010a3', '33c0', 'XOR', 'EAX,EAX', ''],
    ['004010a5', '5d', 'POP', 'EBP', ''],
    ['004010a6', 'c3', 'RET', '', '']
  ];

  // Functions in the Symbol Tree, with their decompiled pseudo-C.
  const FUNCTIONS = [
    { name: 'entry', addr: '00401000', c: 'void entry(void)\n{\n  __tmainCRTStartup();\n  return;\n}' },
    { name: '__tmainCRTStartup', addr: '00401030', c: 'void __tmainCRTStartup(void)\n{\n  _main(0,0,0);\n  return;\n}' },
    {
      name: '_main',
      addr: '00401080',
      c:
        '/* lab marker: FLAG{ghidra_main_found} */\n' +
        'int _main(int _Argc, char **_Argv, char **_Env)\n{\n' +
        '  MessageBoxA(NULL,"Hello World","HelloWorld",0);\n' +
        '  return 0;\n}'
    },
    { name: 'FUN_004010a0', addr: '004010a0', c: 'void FUN_004010a0(void)\n{\n  return;\n}' }
  ];

  const IMPORTS = ['KERNEL32.dll :: ExitProcess', 'USER32.dll :: MessageBoxA'];
  const SECTIONS = [
    { name: '.text', range: '00401000 - 0040109f', kind: 'text' },
    { name: '.rdata', range: '00402000 - 0040208c', kind: 'rdata' },
    { name: '.data', range: '00403000 - 00403003', kind: 'data' }
  ];

  const ANALYSIS_OPTIONS = [
    'ASCII Strings',
    'Function Start Search',
    'Decompiler Parameter ID',
    'Stack',
    'Non-Returning Functions - Discovered',
    'Demangler Microsoft'
  ];

  HH.openGhidra = function () {
    if (!HH.state.apps.ghidra) {
      HH.notify({ app: 'Software Center', title: 'Ghidra is not installed', body: 'Open Software Center and install Ghidra first.' });
      return;
    }
    if (HH.focusIfOpen('ghidra')) return;

    const root = el('div', 'gh');
    const view = el('div', 'gh-view');
    const statusEl = el('div', 'gh-status', '');
    const modalHost = el('div', 'gh-modal-host');
    modalHost.hidden = true;
    root.append(view, statusEl, modalHost);

    let mode = HH.state.ghidra.analyzed ? 'browser' : 'manager';
    let modalGen = 0;
    let selectedProject = false;
    let selectedFile = null;
    let listingKind = null;
    let selectedFn = null;
    let filter = '';

    function status(text, cls) {
      statusEl.textContent = text;
      statusEl.className = 'gh-status' + (cls ? ' ' + cls : '');
    }

    function closeModal() {
      modalGen++;
      modalHost.hidden = true;
      modalHost.innerHTML = '';
    }

    // Shows a dialog. onOk returns an error message (keeps the dialog open) or null (closes it).
    function dialog(title, bodyEl, okLabel, onOk, cancelLabel) {
      modalHost.innerHTML = '';
      const gen = ++modalGen;
      const box = el('div', 'gh-dialog');
      box.append(el('div', 'gh-dlg-title', title));
      box.append(bodyEl);
      const err = el('div', 'msg-err');
      const btns = el('div', 'gh-dlg-btns');
      if (okLabel) {
        const ok = el('button', 'btn', okLabel);
        ok.addEventListener('click', () => {
          const msg = onOk ? onOk() : null;
          if (msg) { err.textContent = msg; return; }
          if (modalGen === gen) closeModal();
        });
        btns.append(ok);
      }
      const cancel = el('button', 'btn', cancelLabel || 'Cancel');
      cancel.addEventListener('click', closeModal);
      btns.append(cancel);
      box.append(err, btns);
      modalHost.append(box);
      modalHost.hidden = false;
    }

    /* ---------- Project Manager ---------- */

    function renderManager() {
      const g = HH.state.ghidra;
      view.append(el('div', 'gh-head', 'Ghidra Project Manager'));

      const bar = el('div', 'gh-toolbar');
      const newBtn = el('button', 'btn', 'New Project');
      newBtn.addEventListener('click', openNewProject);
      const importBtn = el('button', 'btn', 'File > Import File');
      importBtn.disabled = !g.project || g.imported;
      importBtn.addEventListener('click', openImport);
      bar.append(newBtn, importBtn);
      view.append(bar);

      const cols = el('div', 'gh-manager');
      const projects = el('div', 'gh-panel');
      projects.append(el('div', 'gh-panel-title', 'Projects'));
      if (g.project) {
        const row = el('div', 'gh-row' + (selectedProject ? ' sel' : ''), `${g.projectName}  (Non-Shared)`);
        row.addEventListener('click', () => { selectedProject = true; render(); });
        projects.append(row);
      } else {
        projects.append(el('div', 'tiny', 'No projects yet. Press New Project.'));
      }

      const programs = el('div', 'gh-panel');
      programs.append(el('div', 'gh-panel-title', 'Project contents'));
      if (g.imported) {
        const row = el('div', 'gh-row', `${PROGRAM_NAME}   PE   x86:LE:32:default   ${g.analyzed ? 'analyzed' : 'not analyzed'}`);
        row.title = 'Double-click to open in the Code Browser';
        row.addEventListener('dblclick', openProgram);
        programs.append(row);
      } else {
        programs.append(el('div', 'tiny', 'Empty. Import a program with File > Import File.'));
      }

      cols.append(projects, programs);
      view.append(cols);

      const log = el('div', 'gh-panel gh-log');
      log.append(el('div', 'gh-panel-title', 'Log'));
      if (g.project) log.append(el('div', 'gh-log-line', `Project ${g.projectName} created. Flag: FLAG{ghidra_project_created}`));
      if (g.imported) log.append(el('div', 'gh-log-line', `Import complete: ${PROGRAM_NAME}. Flag: FLAG{ghidra_imported}`));
      if (g.analyzed) log.append(el('div', 'gh-log-line', `Analysis complete (100%). Flag: FLAG{ghidra_analysis_done}`));
      if (!g.project && !g.imported) log.append(el('div', 'tiny', 'Nothing yet.'));
      view.append(log);
      status(g.project ? `Project: ${g.projectName}` : 'Ready. Create a project to begin.');
    }

    function openNewProject() {
      const body = el('div', 'gh-form');
      const shared = el('label', 'gh-radio');
      const nonShared = el('label', 'gh-radio');
      const rNon = el('input');
      rNon.type = 'radio'; rNon.name = 'ptype'; rNon.checked = true;
      const rShared = el('input');
      rShared.type = 'radio'; rShared.name = 'ptype';
      nonShared.append(rNon, el('span', '', ' Non-Shared Project (private to this analyst)'));
      shared.append(rShared, el('span', '', ' Shared Project (needs a repository server)'));
      const name = el('input', 'gh-input');
      name.value = 'lab1';
      const dir = el('input', 'gh-input');
      dir.value = PROJECT_DIR;
      body.append(
        el('div', 'tiny', 'Project Type'), nonShared, shared,
        el('div', 'tiny', 'Project Name'), name,
        el('div', 'tiny', 'Project Directory'), dir
      );
      dialog('New Project', body, 'OK', () => {
        if (rShared.checked) return 'Shared projects need a repository server. Choose Non-Shared Project.';
        const n = name.value.trim();
        if (!n) return 'Enter a project name.';
        if (HH.state.ghidra.project) return 'This lab uses one project. Continue with ' + HH.state.ghidra.projectName + '.';
        HH.state.ghidra.project = true;
        HH.state.ghidra.projectName = n;
        HH.save();
        render();
        status(`Project ${n} created. Flag: FLAG{ghidra_project_created}`, 'ok');
        return null;
      });
    }

    function openImport() {
      const desktop = HH.getNode(HH.HOME + '/Desktop');
      const body = el('div', 'gh-form');
      body.append(el('div', 'tiny', 'Look in: ~/Desktop'));
      const list = el('div', 'gh-filelist');
      const names = desktop && desktop.type === 'dir' ? Object.keys(desktop.children).sort() : [];
      if (!names.length) list.append(el('div', 'tiny', 'Folder is empty.'));
      names.forEach(n => {
        const row = el('div', 'gh-row' + (selectedFile === n ? ' sel' : ''), n);
        row.addEventListener('click', () => { selectedFile = n; openImport(); });
        list.append(row);
      });
      body.append(list);
      dialog('Import File', body, 'Import', () => {
        if (!selectedFile) return 'Select a file.';
        if (selectedFile !== PROGRAM_NAME) return 'Ghidra cannot identify this file as a program.';
        HH.state.ghidra.imported = true;
        HH.save();
        selectedFile = null;
        showImportSummary();
        render();
        status(`Import complete: ${PROGRAM_NAME}. Flag: FLAG{ghidra_imported}`, 'ok');
        return null;
      });
    }

    function showImportSummary() {
      const body = el('div', 'gh-form');
      body.append(
        el('div', '', `File: ${PROGRAM_NAME}`),
        el('div', '', 'Format: Portable Executable (PE)'),
        el('div', '', 'Language: x86:LE:32:default'),
        el('div', '', 'Compiler: Visual Studio'),
        el('div', '', 'Sections: .text  .rdata  .data')
      );
      dialog('Import Results Summary', body, 'OK', null, 'Close');
    }

    function openProgram() {
      if (HH.state.ghidra.analyzed) {
        mode = 'browser';
        render();
        return;
      }
      const body = el('div', 'gh-form', `Would you like to analyze ${PROGRAM_NAME} now?`);
      dialog('Analyze', body, 'Yes', () => {
        openAnalysisOptions();
        return null;
      }, 'No');
    }

    function openAnalysisOptions() {
      const body = el('div', 'gh-form');
      body.append(el('div', 'tiny', 'Analysis options (the defaults are fine for this lab):'));
      ANALYSIS_OPTIONS.forEach(opt => {
        const label = el('label', 'gh-check');
        const cb = el('input');
        cb.type = 'checkbox';
        cb.checked = true;
        label.append(cb, el('span', '', ' ' + opt));
        body.append(label);
      });
      dialog('Analysis Options', body, 'Analyze', () => {
        runAnalysis();
        return null;
      });
    }

    function runAnalysis() {
      const body = el('div', 'gh-form');
      const text = el('div', 'tiny', 'Analyzing ' + PROGRAM_NAME + ' ...');
      const bar = el('div', 'progress');
      const fill = el('div');
      fill.style.width = '0%';
      bar.append(fill);
      body.append(text, bar);
      dialog('Auto Analysis', body, null, null);
      let pct = 0;
      const timer = setInterval(() => {
        pct = Math.min(100, pct + 4);
        fill.style.width = pct + '%';
        text.textContent = `Analyzing ${PROGRAM_NAME} ... ${pct}%`;
        if (pct >= 100) {
          clearInterval(timer);
          HH.state.ghidra.analyzed = true;
          HH.save();
          closeModal();
          mode = 'browser';
          render();
          status(`Analysis complete (100%). Flag: FLAG{ghidra_analysis_done}`, 'ok');
        }
      }, 100);
    }

    /* ---------- Code Browser ---------- */

    function openStrings() {
      const body = el('div', 'gh-form');
      const table = el('div', 'gh-table');
      table.append(el('div', 'gh-trow gh-thead', 'Location        String'));
      STRINGS.forEach(([addr, s]) => table.append(el('div', 'gh-trow', `${addr}  ${s}`)));
      body.append(el('div', 'tiny', 'Search > For Strings: 7 results in ' + PROGRAM_NAME), table);
      dialog('Search Results: For Strings', body, null, null, 'Close');
      status('Strings search complete: 7 results.');
    }

    function listingRows() {
      if (listingKind === 'rdata') {
        return STRINGS.map(([addr, s]) => ({ addr, bytes: '', mn: 'ds', ops: `"${s}"`, comment: '', fn: '' }));
      }
      return LISTING.map(([addr, bytes, mn, ops, comment, fn]) => ({ addr, bytes, mn, ops, comment, fn: fn || '' }));
    }

    function renderBrowser() {
      const toolbar = el('div', 'gh-toolbar');
      const search = el('button', 'btn', 'Search > For Strings');
      search.addEventListener('click', openStrings);
      const graph = el('button', 'btn', 'Graph');
      graph.addEventListener('click', () => status('Graph view is not needed for this lab. Use the Listing.'));
      const mem = el('button', 'btn', 'Memory Map');
      mem.addEventListener('click', () => status(`Memory map: ${SECTIONS.map(s => s.name + ' ' + s.range).join('   ')}`));
      toolbar.append(search, graph, mem);
      view.append(toolbar);

      const cols = el('div', 'gh-cols');

      // Left: Program Trees and Symbol Tree
      const left = el('div', 'gh-left');
      left.append(el('div', 'gh-panel-title', 'Program Trees'));
      SECTIONS.forEach(sec => {
        const row = el('div', 'gh-row' + (listingKind === sec.kind ? ' sel' : ''), sec.name);
        row.title = sec.range;
        row.addEventListener('dblclick', () => {
          listingKind = sec.kind;
          selectedFn = null;
          if (sec.kind === 'text') status('Showing .text. Scroll to _main to find the MessageBoxA call.');
          else if (sec.kind === 'rdata') status('Showing .rdata. Defined strings are listed here.');
          else status(`Showing ${sec.name} (${sec.range}).`);
          render();
        });
        left.append(row);
      });

      left.append(el('div', 'gh-panel-title', 'Symbol Tree'));
      const filterIn = el('input', 'gh-input gh-filter');
      filterIn.placeholder = 'filter ...';
      filterIn.value = filter;
      filterIn.addEventListener("input", () => { filter = filterIn.value; render(); });
      left.append(filterIn);
      const tree = el('div', 'gh-tree');
      tree.append(el('div', 'tiny', 'Imports'));
      IMPORTS.filter(i => i.toLowerCase().includes(filter.toLowerCase())).forEach(i => tree.append(el('div', 'gh-row gh-leaf', i)));
      tree.append(el('div', 'tiny', 'Functions'));
      FUNCTIONS.filter(f => f.name.toLowerCase().includes(filter.toLowerCase())).forEach(f => {
        const row = el('div', 'gh-row gh-leaf' + (selectedFn === f.name ? ' sel' : ''), f.name);
        row.addEventListener('dblclick', () => {
          selectedFn = f.name;
          listingKind = 'text';
          status(`${f.name} at ${f.addr}`);
          render();
        });
        tree.append(row);
      });
      left.append(tree);

      // Centre: Listing
      const centre = el('div', 'gh-listing');
      centre.append(el('div', 'gh-panel-title', listingKind ? `Listing: ${listingKind === 'text' ? '.text' : listingKind === 'rdata' ? '.rdata' : '.data'}` : 'Listing'));
      if (!listingKind) {
        centre.append(el('div', 'tiny', 'Double-click a section in Program Trees, or a function in Symbol Tree.'));
      } else {
        const head = el('div', 'gh-trow gh-thead');
        head.textContent = listingKind === 'rdata' ? 'Address     Bytes       Mnemonic  Operands              Comment' : 'Address     Bytes         Mnemonic  Operands                Comment';
        centre.append(head);
        listingRows().forEach(r => {
          const row = el('div', 'gh-trow' + (selectedFn && r.fn === selectedFn ? ' sel' : ''));
          const label = r.fn ? `${r.addr}  ` : `${r.addr}  `;
          row.textContent = `${label}${r.bytes.padEnd(12)}${r.mn.padEnd(10)}${r.ops.padEnd(24)} ${r.comment}`;
          if (r.fn) row.classList.add('fn-start');
          centre.append(row);
        });
      }

      // Right: Decompile
      const right = el('div', 'gh-decomp');
      right.append(el('div', 'gh-panel-title', 'Decompile'));
      const fn = FUNCTIONS.find(f => f.name === selectedFn);
      right.append(el('pre', 'gh-code', fn ? fn.c : 'Double-click a function in the Symbol Tree to decompile it.'));

      cols.append(left, centre, right);
      view.append(cols);
    }

    function render() {
      view.innerHTML = '';
      if (mode === 'manager') renderManager();
      else renderBrowser();
    }

    HH.makeWindow('ghidra', 'Ghidra', root, { w: 1000, h: 620 });
    render();
  };
})();
