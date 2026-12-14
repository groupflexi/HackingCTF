/* gada.priyank - GChromo browser: tabs, bookmarks, downloads, and the lab's websites.
 * Gugle, Gomale, Tweet, MeTube and HackDb are built here. Chodan, TotalVirus, Vul-DB and
 * Mithub are built in sites.js and reached through HH.SITE_PAGES.
 * Every page is built in-game. Nothing is fetched from the internet.
 */
(function () {
  'use strict';
  const HH = window.HH;

  const SITES = {
    'gugle.lab': { name: 'Gugle', color: '#3b78e7' },
    'gomale.lab': { name: 'Gomale', color: '#c0392b' },
    'tweet.lab': { name: 'Tweet', color: '#21a0d8' },
    'metube.lab': { name: 'MeTube', color: '#d7263d' },
    'hackdb.lab': { name: 'HackDb', color: '#2b2d42' },
    'chodan.website': { name: 'Chodan', color: '#1f6feb' },
    'totalvirus.website': { name: 'TotalVirus', color: '#0b7a75' },
    'vul-db.website': { name: 'Vul-DB', color: '#6c3483' },
    'mithub.website': { name: 'Mithub', color: '#24292f' }
  };

  const NEW_TAB = 'gchromo://newtab';
  const GOMALE_EMAIL = 'gada.priyank@gomale.lab';
  const GOMALE_PASSWORD = 'Lab#Mail2026';
  const TWEET_USER = 'admin_lab';
  const TWEET_PASSWORD = 'Tweet!Lab2026-reset';

  const VIDEOS = [
    { id: 'lab-intro', title: 'Lab intro: how the network is set up', channel: 'gada.priyank lab', views: '1.2K views', color: '#1f4e79',
      desc: 'Quick tour of the lab. Read the notes before you start.\n\nFlag: FLAG{metube_found}' },
    { id: 'pasta', title: 'Pasta in five minutes', channel: 'Kitchen Bits', views: '88K views', color: '#8a5a13', desc: 'No description provided.' },
    { id: 'cats', title: 'Cat compilation 2026', channel: 'Whisker TV', views: '410K views', color: '#5b3a6b', desc: 'No description provided.' },
    { id: 'bike', title: 'Bike route through the hills', channel: 'Trail Notes', views: '23K views', color: '#2f6b4f', desc: 'No description provided.' },
    { id: 'guitar', title: 'Learning guitar: week 3', channel: 'Strings Club', views: '5.4K views', color: '#6b2f2f', desc: 'No description provided.' },
    { id: 'news', title: 'Weekly tech news recap', channel: 'Byte Digest', views: '19K views', color: '#2c3e50', desc: 'No description provided.' }
  ];

  const EXPLOITS = [
    { id: 'EDB-2026-0412', date: '2026-11-02', title: 'OpenSSH 9.6 - remote user enumeration (lab build)', type: 'remote',
      desc: 'Lab write-up for OpenSSH 9.6 on port 22. Use it only against the lab target.\n\nFlag: FLAG{exploit_found}' },
    { id: 'EDB-2026-0877', date: '2026-10-19', title: 'Linux kernel 6.x - local privilege escalation sample', type: 'local',
      desc: 'Sample notes for local privilege escalation on an unpatched kernel.' },
    { id: 'EDB-2026-0203', date: '2026-08-07', title: 'NovaWin 11 - Sticky Keys helper notes', type: 'local',
      desc: 'Notes on the accessibility helper that runs from the lock screen.' },
    { id: 'EDB-2026-0655', date: '2026-09-30', title: 'WPA2 PMKID capture notes', type: 'wireless',
      desc: 'Notes on capturing PMKIDs and cracking them offline with a wordlist.' }
  ];

  function gugleResults(q) {
    return [
      { title: 'HackDb - Exploit database', url: 'hackdb.lab', snippet: 'Verified lab copy of the exploit database. FLAG{search_done}', site: 'hackdb.lab' },
      { title: 'OpenSSH release notes', url: 'openssh.example/notes', snippet: 'Release notes for recent OpenSSH versions.', site: null },
      { title: 'WPA2 handshake explained - ' + q, url: 'wifi-guide.example', snippet: 'A short guide to how the four-way handshake works.', site: null }
    ];
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // "https://gugle.lab/search?q=x" -> { host, path, params, raw }
  function parseUrl(raw) {
    let s = String(raw || '').trim().replace(/^https?:\/\//i, '').replace(/^gchromo:\/\//i, '');
    let query = '';
    const q = s.indexOf('?');
    if (q >= 0) { query = s.slice(q + 1); s = s.slice(0, q); }
    const slash = s.indexOf('/');
    const host = (slash >= 0 ? s.slice(0, slash) : s).toLowerCase();
    const path = slash >= 0 ? s.slice(slash + 1) : '';
    const params = {};
    query.split('&').filter(Boolean).forEach(pair => {
      const [k, v] = pair.split('=');
      params[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' '));
    });
    return { host, path, params, raw: String(raw || '').trim() };
  }

  // Set while a GChromo window is open: opens an address in a new tab of that window.
  let openInNewTab = null;

  HH.openBrowser = function (startUrl) {
    if (HH.focusIfOpen('browser')) return;

    const root = el('div', 'browser');
    const tabBar = el('div', 'br-tabs');
    const bar = el('div', 'br-bar');
    const back = el('button', 'br-btn', '‹');
    const fwd = el('button', 'br-btn', '›');
    const reload = el('button', 'br-btn', '↻');
    const addr = el('input', 'br-addr');
    addr.type = 'text';
    addr.spellcheck = false;
    addr.placeholder = 'Search or enter address';
    const go = el('button', 'btn', 'Go');
    bar.append(back, fwd, reload, addr, go);
    const marks = el('div', 'br-marks');
    const view = el('div', 'br-view');
    const dl = el('div', 'br-dl');
    dl.hidden = true;
    root.append(tabBar, bar, marks, view, dl);

    let tabs = [];
    let cur = 0;

    const tab = () => tabs[cur];
    const shownUrl = t => t.hist[t.at] || NEW_TAB;

    function titleOf(url) {
      const u = parseUrl(url);
      if (!u.host || u.host === 'newtab') return 'New Tab';
      return SITES[u.host] ? SITES[u.host].name : 'Not found';
    }

    function updateButtons() {
      const t = tab();
      back.disabled = t.at <= 0;
      fwd.disabled = t.at >= t.hist.length - 1;
    }

    function renderTabs() {
      tabBar.innerHTML = '';
      tabs.forEach((t, i) => {
        const item = el('div', 'br-tab' + (i === cur ? ' active' : ''));
        const x = el('button', 'br-tab-x', '×');
        x.title = 'Close tab';
        item.append(el('span', 'br-tab-title', titleOf(shownUrl(t))), x);
        item.addEventListener('click', e => {
          if (e.target === x) return;
          cur = i;
          showTab();
        });
        x.addEventListener('click', e => { e.stopPropagation(); closeTab(i); });
        tabBar.append(item);
      });
      const plus = el('button', 'br-tab-new', '+');
      plus.title = 'New tab';
      plus.addEventListener('click', () => newTab());
      tabBar.append(plus);
    }

    function showTab() {
      const t = tab();
      const url = shownUrl(t);
      addr.value = url;
      view.innerHTML = '';
      view.scrollTop = 0;
      view.append(render(parseUrl(url)));
      updateButtons();
      renderTabs();
    }

    function visit(url, push = true) {
      const t = tab();
      if (push) {
        t.hist.splice(t.at + 1);
        t.hist.push(url);
        t.at = t.hist.length - 1;
      }
      showTab();
    }

    function newTab(url) {
      tabs.push({ hist: [], at: -1 });
      cur = tabs.length - 1;
      visit(url || NEW_TAB);
    }

    function closeTab(i) {
      if (tabs.length === 1) {
        tabs[0] = { hist: [], at: -1 };
        cur = 0;
        visit(NEW_TAB);
        return;
      }
      tabs.splice(i, 1);
      if (i < cur) cur--;
      if (cur >= tabs.length) cur = tabs.length - 1;
      showTab();
    }

    back.addEventListener('click', () => { const t = tab(); if (t.at > 0) { t.at--; showTab(); } });
    fwd.addEventListener('click', () => { const t = tab(); if (t.at < t.hist.length - 1) { t.at++; showTab(); } });
    reload.addEventListener('click', () => showTab());
    go.addEventListener('click', () => visit(addr.value.trim() || NEW_TAB));
    addr.addEventListener('keydown', e => { if (e.key === 'Enter') visit(addr.value.trim() || NEW_TAB); });

    Object.keys(SITES).forEach(host => {
      const b = el('button', 'br-mark', SITES[host].name);
      b.title = host;
      b.addEventListener('click', () => visit(host));
      marks.append(b);
    });

    // Saves a file into ~/Downloads and says so in the bar under the page.
    function download(name, content) {
      const ok = HH.writeFile(HH.HOME + '/Downloads/' + name, content);
      dl.hidden = false;
      dl.textContent = ok ? `Saved ${name} to ~/Downloads` : `Could not save ${name}`;
      if (ok) HH.notify({ app: 'GChromo', title: 'Download complete', body: `${name} saved to ~/Downloads.`, timeout: 5000 });
    }

    // Files in ~/Downloads and ~/Documents, for the upload pickers on the lab websites.
    function userFiles() {
      const out = [];
      ['Downloads', 'Documents'].forEach(folder => {
        const node = HH.getNode(HH.HOME + '/' + folder);
        if (!node || node.type !== 'dir') return;
        Object.keys(node.children).sort().forEach(name => {
          if (node.children[name].type === 'file') out.push({ name, folder });
        });
      });
      return out;
    }

    const ctx = { el, load: url => visit(url), search: searchBox, download, userFiles };

    function render(u) {
      if (!u.host || u.host === 'newtab') return newtab();
      if (HH.SITE_PAGES && HH.SITE_PAGES[u.host]) return HH.SITE_PAGES[u.host](u, ctx);
      if (u.host === 'gugle.lab') return gugle(u);
      if (u.host === 'gomale.lab') return gomale();
      if (u.host === 'tweet.lab') return tweet();
      if (u.host === 'metube.lab') return metube(u);
      if (u.host === 'hackdb.lab') return hackdb(u);
      return errorPage(u.raw);
    }

    // ----- Shared pieces -----

    function logo(text, size) {
      const l = el('div', 'gg-logo ' + size);
      const colors = ['#3b78e7', '#d93025', '#f4b400', '#3b78e7', '#0f9d58', '#d93025'];
      text.split('').forEach((c, i) => {
        const s = el('span', '', c);
        s.style.color = colors[i % colors.length];
        l.append(s);
      });
      return l;
    }

    function searchBox(value, prefix, label) {
      const row = el('div', 'gg-search');
      const input = el('input', 'gg-input');
      input.value = value;
      input.placeholder = 'Search';
      const btn = el('button', 'btn', label);
      const submit = () => {
        const q = input.value.trim();
        if (q) visit(prefix + encodeURIComponent(q));
      };
      btn.addEventListener('click', submit);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
      row.append(input, btn);
      return row;
    }

    function newtab() {
      const page = el('div', 'br-newtab');
      page.append(el('div', 'br-newtab-title', 'GChromo'));
      const grid = el('div', 'br-tiles');
      Object.keys(SITES).forEach(h => {
        const t = el('button', 'br-tile');
        const dot = el('div', 'br-tile-dot', SITES[h].name[0]);
        dot.style.background = SITES[h].color;
        t.append(dot, el('div', 'br-tile-name', SITES[h].name), el('div', 'tiny', h));
        t.addEventListener('click', () => visit(h));
        grid.append(t);
      });
      page.append(grid);
      return page;
    }

    function errorPage(what) {
      const page = el('div', 'br-error');
      page.append(el('div', 'br-error-title', 'This site can’t be reached'));
      page.append(el('div', '', what));
      page.append(el('div', 'tiny', 'DNS_PROBE_FINISHED_NXDOMAIN'));
      return page;
    }

    // ----- Gugle (search) -----

    function gugle(u) {
      const page = el('div', 'site-gugle');
      if (u.path.startsWith('search')) {
        const q = u.params.q || '';
        const top = el('div', 'gg-top');
        top.append(logo('Gugle', 'sm'), searchBox(q, 'gugle.lab/search?q=', 'Search'));
        const results = el('div', 'gg-results');
        results.append(el('div', 'tiny', 'Results for “' + q + '”'));
        gugleResults(q).forEach(r => {
          const item = el('div', 'gg-result');
          const title = el('a', 'gg-title', r.title);
          if (r.site) title.addEventListener('click', () => visit(r.site));
          item.append(title, el('div', 'gg-url', r.url), el('div', 'gg-snip', r.snippet));
          results.append(item);
        });
        page.append(top, results);
        return page;
      }
      const home = el('div', 'gg-home');
      home.append(logo('Gugle', 'lg'), searchBox('', 'gugle.lab/search?q=', 'Gugle Search'));
      page.append(home);
      return page;
    }

    // ----- Gomale (mail, email + SMS code) -----

    function gomale() {
      const page = el('div', 'site-gomale');
      if (HH.session.gomaleIn) return gomaleInbox();

      const card = el('div', 'gm-card');
      card.append(el('div', 'gm-brand', 'Gomale'), el('div', 'gm-h', 'Sign in'));
      const err = el('div', 'msg-err');

      const step1 = el('div', 'gm-step');
      const email = el('input', 'gm-input');
      email.placeholder = 'Email';
      const pw = el('input', 'gm-input');
      pw.type = 'password';
      pw.placeholder = 'Password';
      const next = el('button', 'gm-btn', 'Next');
      step1.append(email, pw, next);

      const step2 = el('div', 'gm-step');
      const codeIn = el('input', 'gm-input');
      codeIn.placeholder = '6-digit code';
      codeIn.maxLength = 6;
      const verify = el('button', 'gm-btn', 'Verify');
      step2.append(el('div', 'tiny', 'Enter the 6-digit code we sent to your phone.'), codeIn, verify);
      step2.hidden = true;

      card.append(step1, step2, err);
      page.append(card);

      next.addEventListener('click', () => {
        if (email.value.trim() !== GOMALE_EMAIL || pw.value !== GOMALE_PASSWORD) {
          err.textContent = 'Wrong email or password.';
          return;
        }
        err.textContent = '';
        const code = String(Math.floor(100000 + Math.random() * 900000));
        HH.session.pendingOtp = code;
        HH.sendSms('Mango Security', `Your Gomale verification code is ${code}. Do not share it.`);
        step1.hidden = true;
        step2.hidden = false;
        codeIn.focus();
      });

      const check = () => {
        if (HH.session.pendingOtp && codeIn.value.trim() === HH.session.pendingOtp) {
          HH.session.gomaleIn = true;
          HH.session.pendingOtp = null;
          visit('gomale.lab');
        } else {
          err.textContent = 'Wrong code. Try again.';
        }
      };
      verify.addEventListener('click', check);
      codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      return page;
    }

    function gomaleInbox() {
      const page = el('div', 'site-gomale');
      const top = el('div', 'gm-top', 'Gomale');
      const wrap = el('div', 'gm-wrap');
      const side = el('div', 'gm-side');
      side.append(el('button', 'gm-compose', 'Compose'), el('div', 'gm-nav active', 'Inbox (2)'), el('div', 'gm-nav', 'Sent'));

      const list = el('div', 'gm-list');
      const reader = el('div', 'gm-reader');
      reader.append(el('div', 'tiny', 'Select a message'));
      const mails = [
        { from: 'Gomale Team', subject: 'Welcome to Gomale', body: 'Thanks for signing in, gada.priyank. Your lab mailbox is ready.' },
        { from: 'Security', subject: 'Tweet account password reset',
          body: 'Your Tweet login password was reset to ' + TWEET_PASSWORD + '. Use it with your authenticator code.\n\nFlag: FLAG{otp_accepted}' }
      ];
      mails.forEach(m => {
        const row = el('div', 'gm-mail');
        row.append(el('div', 'gm-from', m.from), el('div', 'gm-subj', m.subject));
        row.addEventListener('click', () => {
          reader.innerHTML = '';
          reader.append(el('div', 'gm-subj big', m.subject), el('div', 'tiny', 'From: ' + m.from), el('pre', 'gm-body', m.body));
        });
        list.append(row);
      });

      const main = el('div', 'gm-main');
      main.append(list, reader);
      wrap.append(side, main);
      page.append(top, wrap);
      return page;
    }

    // ----- Tweet (password + authenticator code) -----

    function tweet() {
      const page = el('div', 'site-tweet');
      if (HH.session.tweetIn) return tweetFeed();

      const card = el('div', 'tw-card');
      card.append(el('div', 'tw-brand', 'Tweet'), el('div', 'tw-h', 'Log in to Tweet'));
      const user = el('input', 'tw-input');
      user.placeholder = 'Username';
      const pw = el('input', 'tw-input');
      pw.type = 'password';
      pw.placeholder = 'Password';
      const code = el('input', 'tw-input');
      code.placeholder = 'Authenticator code';
      code.maxLength = 7;
      const err = el('div', 'msg-err');
      const btn = el('button', 'tw-btn', 'Log in');

      const submit = async () => {
        const typed = code.value.replace(/\s/g, '');
        const okUser = user.value.trim() === TWEET_USER && pw.value === TWEET_PASSWORD;
        const okCode = okUser && await HH.verifyTotp(HH.TWEET_TOTP_SECRET, typed);
        if (!okCode) { err.textContent = 'Incorrect username, password or code.'; return; }
        HH.session.tweetIn = true;
        visit('tweet.lab');
      };
      btn.addEventListener('click', submit);
      code.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });

      card.append(user, pw, code, btn, err);
      page.append(card);
      return page;
    }

    function tweetFeed() {
      const page = el('div', 'site-tweet feed');
      const side = el('div', 'tw-side');
      ['Home', 'Explore', 'Notifications', 'Profile'].forEach(n => side.append(el('div', 'tw-nav', n)));
      const feed = el('div', 'tw-feed');
      const pinned = el('div', 'tw-tweet');
      pinned.append(el('div', 'tw-name', '@admin_lab · pinned'), el('div', 'tw-text', 'Lab reminder: the Wi-Fi is LabNet-5G. Flag: FLAG{totp_accepted}'));
      feed.append(pinned);
      ['Coffee break. Back to the terminal.', 'New post on the lab blog is up.', 'Rotate your keys every quarter.'].forEach(t => {
        const row = el('div', 'tw-tweet');
        row.append(el('div', 'tw-name', '@lab_news'), el('div', 'tw-text', t));
        feed.append(row);
      });
      page.append(side, feed);
      return page;
    }

    // ----- MeTube (video grid and watch page) -----

    function metube(u) {
      const page = el('div', 'site-metube');
      const top = el('div', 'mt-top');
      top.append(el('div', 'mt-logo', 'MeTube'), searchBox(u.params.q || '', 'metube.lab/?q=', 'Search'));
      page.append(top);

      if (u.path.startsWith('watch')) {
        const v = VIDEOS.find(x => x.id === u.params.v) || VIDEOS[0];
        const w = el('div', 'mt-watch');
        const player = el('div', 'mt-player');
        player.style.background = v.color;
        player.append(el('div', 'mt-play', '▶'));
        w.append(player, el('div', 'mt-vtitle', v.title), el('div', 'tiny', v.channel + ' · ' + v.views));
        w.append(el('pre', 'mt-desc', v.desc));
        page.append(w);
        return page;
      }

      const q = (u.params.q || '').toLowerCase();
      const grid = el('div', 'mt-grid');
      VIDEOS.filter(v => !q || v.title.toLowerCase().includes(q)).forEach(v => {
        const card = el('button', 'mt-card');
        const thumb = el('div', 'mt-thumb');
        thumb.style.background = v.color;
        card.append(thumb, el('div', 'mt-ctitle', v.title), el('div', 'tiny', v.channel + ' · ' + v.views));
        card.addEventListener('click', () => visit('metube.lab/watch?v=' + v.id));
        grid.append(card);
      });
      if (!grid.children.length) grid.append(el('div', 'tiny', 'No videos found.'));
      page.append(grid);
      return page;
    }

    // ----- HackDb (exploit database) -----

    function hackdb(u) {
      const page = el('div', 'site-hackdb');
      const top = el('div', 'hd-top');
      top.append(el('div', 'hd-logo', 'HackDb'), searchBox(u.params.q || '', 'hackdb.lab/search?q=', 'Search'));
      page.append(top);

      if (u.path.startsWith('entry/')) {
        const id = u.path.slice('entry/'.length);
        const e = EXPLOITS.find(x => x.id === id);
        const box = el('div', 'hd-entry');
        if (!e) { box.append(el('div', '', 'Entry not found.')); page.append(box); return page; }
        box.append(el('div', 'hd-h', e.title), el('div', 'tiny', `${e.id} · ${e.date} · type: ${e.type} · author: lab-team`));
        box.append(el('pre', 'hd-desc', e.desc));
        page.append(box);
        return page;
      }

      if (u.path.startsWith('search') || u.params.q !== undefined) {
        const q = (u.params.q || '').toLowerCase();
        const matches = EXPLOITS.filter(x => !q || x.title.toLowerCase().includes(q));
        const table = el('div', 'hd-table');
        table.append(el('div', 'hd-row hd-head', 'EDB-ID  |  Date  |  Title  |  Type'));
        matches.forEach(x => {
          const row = el('button', 'hd-row');
          row.textContent = `${x.id}  |  ${x.date}  |  ${x.title}  |  ${x.type}`;
          row.addEventListener('click', () => visit('hackdb.lab/entry/' + x.id));
          table.append(row);
        });
        if (!matches.length) table.append(el('div', 'tiny', 'No results.'));
        page.append(table);
        return page;
      }

      page.append(el('div', 'hd-sub', 'Exploit database for research and labs. Search by title, version or CVE.'));
      return page;
    }

    tabs = [];
    cur = 0;
    openInNewTab = url => newTab(url);
    HH.makeWindow('browser', 'GChromo', root, {
      w: 960,
      h: 620,
      onClose: () => { openInNewTab = null; }
    });
    newTab(startUrl);
  };

  // Opens an address in GChromo: a new tab if the browser is already open, otherwise a new window.
  HH.openBrowserAt = function (url) {
    if (HH.focusIfOpen('browser')) {
      if (openInNewTab) openInNewTab(url);
      return;
    }
    HH.openBrowser(url);
  };
})();
