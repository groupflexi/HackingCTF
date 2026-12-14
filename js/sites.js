/* gada.priyank - GChromo sites: Chodan (internet scanner), TotalVirus (URL, file and IP scanner),
 * Vul-DB (CVE database) and Mithub (code hosting with proof-of-concept repositories).
 * Each site is a function (u, ctx) -> element. browser.js provides ctx:
 *   ctx.el(tag, cls, text)   ctx.load(url)   ctx.search(value, prefix, label)
 *   ctx.download(name, text) ctx.userFiles()
 * Hosts, IP addresses, organisations and CVE entries are all invented for the lab.
 */
(function () {
  'use strict';
  const HH = window.HH;
  HH.SITE_PAGES = {};

  /* ---------- Chodan: search for internet-facing hosts ---------- */

  const CHODAN_HOSTS = [
    { ip: '203.0.113.10', flag: '🇺🇸', country: 'United States', port: 80, org: 'Acme Hosting',
      host: 'web01.acme-host.example', ua: 'Apache/2.4.58 (Ubuntu)', banner: 'HTTP/1.1 200 OK  Server: Apache/2.4.58' },
    { ip: '198.51.100.23', flag: '🇩🇪', country: 'Germany', port: 8080, org: 'Rhein Cloud Works',
      host: 'api.rhein-cloud.example', ua: 'Apache-Coyote/1.1', banner: 'HTTP/1.1 302 Found  Server: Apache-Coyote/1.1' },
    { ip: '198.51.100.77', flag: '🇯🇵', country: 'Japan', port: 443, org: 'Sakura Lab Networks',
      host: 'shop.sakura-lab.example', ua: 'Apache/2.4.41 (Debian)', banner: 'HTTP/1.1 200 OK  Server: Apache/2.4.41 (Debian)' },
    { ip: '203.0.113.45', flag: '🇧🇷', country: 'Brazil', port: 8080, org: 'Lab Mirror Ltda',
      host: 'lab-capture.example', ua: 'lab-bot/1.0 Apache/2.4.62', banner: 'HTTP/1.1 200 OK  Server: Apache/2.4.62',
      capture: 'FLAG{chodan_host_capture}' },
    { ip: '192.0.2.99', flag: '🇮🇳', country: 'India', port: 80, org: 'Deccan Web Services',
      host: 'portal.deccan-web.example', ua: 'Apache/2.2.34 (CentOS)', banner: 'HTTP/1.1 403 Forbidden  Server: Apache/2.2.34' }
  ];

  HH.SITE_PAGES['chodan.website'] = function (u, ctx) {
    const el = ctx.el;
    const page = el('div', 'site-chodan');
    const top = el('div', 'cd-top');
    top.append(el('div', 'cd-logo', 'Chodan'), ctx.search(u.params.q || '', 'chodan.website/search?q=', 'Search'));
    page.append(top);

    if (u.path.startsWith('host/')) {
      const ip = u.path.slice('host/'.length);
      const h = CHODAN_HOSTS.find(x => x.ip === ip);
      const body = el('div', 'cd-body');
      page.append(body);
      if (!h) { body.append(el('div', '', 'No record for ' + ip)); return page; }
      body.append(el('div', 'cd-h', `${h.flag} ${h.ip}`), el('div', 'tiny', `${h.org} · ${h.country}`));
      const kv = el('div', 'cd-kv');
      [['Hostname', h.host], ['Port', String(h.port)], ['Organization', h.org], ['Country', h.country],
        ['Server / User-Agent', h.ua], ['Banner', h.banner]]
        .forEach(([k, v]) => kv.append(el('div', 'cd-k', k), el('div', 'cd-v', v)));
      body.append(kv);
      if (h.capture) body.append(el('pre', 'cd-capture', 'Captured record: requests from lab-bot are logged on this host.\n\nFlag: ' + h.capture));
      return page;
    }

    const q = (u.params.q || '').trim();
    const body = el('div', 'cd-body');
    page.append(body);
    if (!q) {
      body.append(el('div', '', 'Chodan indexes internet-facing hosts. Type a service name, such as apache, and press Enter.'));
      return page;
    }

    const ql = q.toLowerCase();
    const hits = CHODAN_HOSTS.filter(h => (h.banner + ' ' + h.ua).toLowerCase().includes(ql));
    const ports = [...new Set(hits.map(h => h.port))].sort((a, b) => a - b);
    body.append(el('div', 'tiny', `${hits.length} hosts found for "${q}"`));
    if (ql === 'apache') body.append(el('div', 's-flag', 'Search complete. Flag: FLAG{chodan_apache_scan}'));
    if (hits.length) {
      const portLine = 'Ports seen: ' + ports.join(', ');
      body.append(ql === 'apache'
        ? el('div', 's-flag', portLine + '   Flag: FLAG{chodan_port_scan}')
        : el('div', 'tiny', portLine));
    }

    const table = el('div', 'cd-table');
    const cell = (cls, text) => el('span', 'cd-c ' + cls, text);
    const head = el('div', 'cd-row cd-head');
    head.append(cell('c-flag', 'Country'), cell('c-ip', 'IP : port'), cell('c-org', 'Organization'),
      cell('c-host', 'Hostname'), cell('c-ua', 'User-Agent'));
    table.append(head);
    hits.forEach(h => {
      const row = el('button', 'cd-row');
      row.append(cell('c-flag', `${h.flag} ${h.country}`), cell('c-ip', `${h.ip} : ${h.port}`), cell('c-org', h.org),
        cell('c-host', h.host), cell('c-ua', h.ua));
      row.addEventListener('click', () => ctx.load('chodan.website/host/' + h.ip));
      table.append(row);
    });
    if (!hits.length) table.append(el('div', 'tiny', 'No hosts matched.'));
    body.append(table);
    return page;
  };

  /* ---------- TotalVirus: URL, file and IP scanning ---------- */

  HH.SITE_PAGES['totalvirus.website'] = function (u, ctx) {
    const el = ctx.el;
    const page = el('div', 'site-tv');
    page.append(el('div', 'tv-top', 'TotalVirus'));

    const tabsRow = el('div', 'tv-tabs');
    const modes = [['url', 'URL scan'], ['file', 'File upload'], ['ip', 'IP lookup']];
    const mode = modes.some(m => m[0] === u.path) ? u.path : 'url';
    modes.forEach(([key, label]) => {
      const b = el('button', 'tv-tab' + (key === mode ? ' active' : ''), label);
      b.addEventListener('click', () => ctx.load('totalvirus.website/' + key));
      tabsRow.append(b);
    });
    page.append(tabsRow);

    const body = el('div', 'tv-body');
    page.append(body);

    const report = () => {
      const out = el('pre', 'tv-report');
      out.hidden = true;
      return out;
    };

    function urlMode() {
      body.append(el('div', 'tiny', 'Paste a web address. The scanner checks it against the lab engines and reputation data.'));
      const row = el('div', 'tv-row');
      const input = el('input', 'tv-input');
      input.placeholder = 'http://example.lab/';
      const btn = el('button', 'tv-btn', 'Scan');
      const out = report();
      const run = () => {
        const v = input.value.trim();
        if (!v) return;
        out.hidden = false;
        out.textContent = `URL: ${v}\nVerdict: no threats detected by 12 lab engines\nReputation: neutral\n\nFlag: FLAG{totalvirus_url_scan}`;
      };
      btn.addEventListener('click', run);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
      row.append(input, btn);
      body.append(row, out);
    }

    function fileMode() {
      body.append(el('div', 'tiny', 'Choose a file from your Downloads or Documents folder to upload it for scanning.'));
      const files = ctx.userFiles();
      const out = report();
      if (!files.length) body.append(el('div', 'tv-empty', 'No files yet. Files in ~/Downloads and ~/Documents appear here.'));
      files.forEach(f => {
        const b = el('button', 'tv-file', `${f.folder}/${f.name}`);
        b.addEventListener('click', () => {
          out.hidden = false;
          if (f.name === 'invoice_2026.pdf.exe') {
            out.textContent = `File: ${f.name}\nVerdict: MALICIOUS (Trojan.Lab.Stub)\nEngines: 9 of 12 flagged this file\nNote: double extension. The real type is an executable.\n\nFlag: FLAG{totalvirus_file_upload}`;
          } else {
            out.textContent = `File: ${f.name}\nVerdict: clean\nEngines: 0 of 12 flagged this file`;
          }
        });
        body.append(b);
      });
      body.append(out);
    }

    function ipMode() {
      body.append(el('div', 'tiny', 'Enter an IPv4 address to see its owner and reputation.'));
      const row = el('div', 'tv-row');
      const input = el('input', 'tv-input');
      input.placeholder = '203.0.113.45';
      const btn = el('button', 'tv-btn', 'Search');
      const out = report();
      const run = () => {
        const ip = input.value.trim();
        if (!ip) return;
        out.hidden = false;
        if (ip === '203.0.113.45') {
          out.textContent = `IP: ${ip}\nOwner: Lab Mirror Ltda (Brazil)\nHostname: lab-capture.example\nReputation: suspicious (lab-bot traffic)\n\nFlag: FLAG{totalvirus_ip_scan}`;
        } else {
          out.textContent = `IP: ${ip}\nNo reports for this address in the lab dataset.`;
        }
      };
      btn.addEventListener('click', run);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
      row.append(input, btn);
      body.append(row, out);
    }

    if (mode === 'file') fileMode();
    else if (mode === 'ip') ipMode();
    else urlMode();
    return page;
  };

  /* ---------- Vul-DB: CVE database ---------- */

  const CVES = [
    {
      id: 'CVE-2026-1137', title: 'OpenSSH 9.6 - unauthenticated user enumeration (lab build)', published: '2026-11-02', cvss: '7.5',
      summary: 'The lab build of OpenSSH 9.6 reveals valid usernames through login timing differences.\n\nFlag: FLAG{vuldb_cve_lookup}',
      metrics: 'Base score: 7.5 (High)\nVector: CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N\nAttack vector: network. No privileges or user action needed.\nImpact: high confidentiality, no integrity or availability impact.\n\nFlag: FLAG{vuldb_cvss_read}',
      advisory: 'Fix: upgrade to the lab build 9.7 or later. Until then, disable password logins.\n\nReferences:\n  - lab advisory LAB-2026-0031\n  - lab mirror of the patch notes\n\nFlag: FLAG{vuldb_advisory_read}'
    },
    {
      id: 'CVE-2026-0412', title: 'NovaWin 11 - Sticky Keys hook trusts replaced system binaries', published: '2026-08-07', cvss: '9.1',
      summary: 'A replaced accessibility binary in System32 runs with SYSTEM rights at the lock screen.',
      metrics: 'Base score: 9.1 (Critical)\nVector: CVSS:3.1/AV:P/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H\nAttack vector: physical access. No privileges needed.',
      advisory: 'Fix: enable file integrity checks on System32 and restore the signed binary.\n\nReferences:\n  - lab advisory LAB-2026-0019'
    },
    {
      id: 'CVE-2026-0877', title: 'Linux kernel - local privilege escalation sample', published: '2026-10-19', cvss: '7.8',
      summary: 'A local user can gain root on an unpatched kernel build.',
      metrics: 'Base score: 7.8 (High)\nVector: CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H',
      advisory: 'Fix: install the kernel update that matches your release.\n\nReferences:\n  - lab advisory LAB-2026-0027'
    }
  ];

  HH.SITE_PAGES['vul-db.website'] = function (u, ctx) {
    const el = ctx.el;
    const page = el('div', 'site-vdb');
    const top = el('div', 'vd-top');
    top.append(el('div', 'vd-logo', 'Vul-DB'), ctx.search(u.params.q || '', 'vul-db.website/search?q=', 'Search'));
    page.append(top);

    if (u.path.startsWith('cve/')) {
      const id = u.path.slice('cve/'.length).toUpperCase();
      const c = CVES.find(x => x.id === id);
      if (!c) { page.append(el('div', 'vd-intro', 'No entry for ' + id)); return page; }
      const tab = ['summary', 'metrics', 'advisory'].includes(u.params.tab) ? u.params.tab : 'summary';
      page.append(el('div', 'vd-h', `${c.id} - ${c.title}`), el('div', 'tiny vd-sub', `Published ${c.published} · CVSS ${c.cvss}`));
      const tabs = el('div', 'vd-tabs');
      [['summary', 'Summary'], ['metrics', 'CVSS metrics'], ['advisory', 'Advisory & references']].forEach(([k, label]) => {
        const b = el('button', 'vd-tab' + (k === tab ? ' active' : ''), label);
        b.addEventListener('click', () => ctx.load(`vul-db.website/cve/${c.id}?tab=${k}`));
        tabs.append(b);
      });
      page.append(tabs);
      const text = tab === 'metrics' ? c.metrics : tab === 'advisory' ? c.advisory : c.summary;
      page.append(el('pre', 'vd-text', text));
      return page;
    }

    const q = (u.params.q || '').trim();
    if (!q) {
      page.append(el('div', 'vd-intro', 'Search by CVE id (for example CVE-2026-1137), product or keyword.'));
      return page;
    }
    const ql = q.toLowerCase();
    const hits = CVES.filter(c => c.id.toLowerCase().includes(ql) || c.title.toLowerCase().includes(ql));
    const list = el('div', 'vd-list');
    list.append(el('div', 'tiny', `${hits.length} entries for "${q}"`));
    hits.forEach(c => {
      const row = el('button', 'vd-row', `${c.id}   CVSS ${c.cvss}   ${c.title}`);
      row.addEventListener('click', () => ctx.load('vul-db.website/cve/' + c.id));
      list.append(row);
    });
    if (!hits.length) list.append(el('div', 'tiny', 'No entries found.'));
    page.append(list);
    return page;
  };

  /* ---------- Mithub: code hosting with proof-of-concept repositories ---------- */

  const POC_README = 'Proof of concept for CVE-2026-1137 (OpenSSH 9.6 lab build).\n\n' +
    'Read the advisory on Vul-DB first. exploit.py is a stub: it only prints the target it would test.\n' +
    'It is for the lab only.\n\nFlag: FLAG{mithub_poc_found}';

  const POC_STUB = '# exploit.py - lab stub for CVE-2026-1137 (lab-team)\n' +
    '# The payload is removed in this lab. The script only prints the target it would test.\n' +
    'import sys\n\n' +
    'TARGET = sys.argv[1] if len(sys.argv) > 1 else "10.0.0.42"\n' +
    'print("lab stub: would test " + TARGET + " (no payload included)")\n';

  const REPOS = [
    { name: 'lab-team/cve-2026-1137-poc', desc: 'Proof of concept and notes for CVE-2026-1137', lang: 'Python', stars: 412,
      files: { 'README.md': POC_README, 'exploit.py': POC_STUB, 'LICENSE': 'MIT License (lab copy)\n' } },
    { name: 'lab-team/sticky-keys-notes', desc: 'Notes on the NovaWin Sticky Keys hook (CVE-2026-0412)', lang: 'Markdown', stars: 37,
      files: { 'README.md': 'Notes only. See the Vul-DB entry for CVE-2026-0412.\n' } }
  ];

  HH.SITE_PAGES['mithub.website'] = function (u, ctx) {
    const el = ctx.el;
    const page = el('div', 'site-mithub');
    const top = el('div', 'mh-top');
    top.append(el('div', 'mh-logo', 'Mithub'), ctx.search(u.params.q || '', 'mithub.website/search?q=', 'Search'));
    page.append(top);
    const body = el('div', 'mh-body');
    page.append(body);

    if (u.path.startsWith('lab-team/')) {
      const parts = u.path.split('/');
      const repo = REPOS.find(r => r.name === parts[0] + '/' + parts[1]);
      if (!repo) { body.append(el('div', '', 'Repository not found.')); return page; }
      body.append(el('div', 'mh-head', repo.name), el('div', 'tiny', `${repo.desc} · ${repo.lang} · ★ ${repo.stars}`));
      const file = parts[2];
      if (!file) {
        Object.keys(repo.files).forEach(f => {
          const b = el('button', 'mh-file', f);
          b.addEventListener('click', () => ctx.load(`mithub.website/${repo.name}/${f}`));
          body.append(b);
        });
        return page;
      }
      const content = repo.files[file];
      if (content === undefined) { body.append(el('div', '', 'File not found.')); return page; }
      body.append(el('div', 'tiny', repo.name + ' / ' + file));
      if (file === 'exploit.py') {
        body.append(el('pre', 'mh-code', content));
        const btn = el('button', 'mh-btn', 'Download exploit.py');
        const msg = el('div', 'mh-msg');
        btn.addEventListener('click', () => {
          ctx.download('exploit.py', content);
          msg.textContent = 'Downloaded to ~/Downloads. Flag: FLAG{mithub_exploit_downloaded}';
        });
        body.append(btn, msg);
      } else {
        body.append(el('pre', 'mh-code', content));
      }
      return page;
    }

    const q = (u.params.q || '').trim();
    if (!q) {
      body.append(el('div', '', 'Search for a CVE id, such as CVE-2026-1137, to find proof-of-concept code.'));
      return page;
    }
    const ql = q.toLowerCase();
    const hits = REPOS.filter(r => (r.name + ' ' + r.desc).toLowerCase().includes(ql));
    body.append(el('div', 'tiny', `${hits.length} repositories matched "${q}"`));
    if (hits.some(r => r.name === 'lab-team/cve-2026-1137-poc')) {
      body.append(el('div', 's-flag', 'Results found. Flag: FLAG{mithub_cve_search}'));
    }
    hits.forEach(r => {
      const row = el('button', 'mh-result', r.name);
      row.append(el('small', '', `${r.desc} · ${r.lang} · ★ ${r.stars}`));
      row.addEventListener('click', () => ctx.load('mithub.website/' + r.name));
      body.append(row);
    });
    if (!hits.length) body.append(el('div', 'tiny', 'No repositories found.'));
    return page;
  };
})();
