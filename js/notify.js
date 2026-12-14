/* gada.priyank - notification toasts (top-right) and progress announcements. */
(function () {
  'use strict';
  const HH = window.HH;

  const container = document.getElementById('notifications');

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  HH.notify = function (opts) {
    const toast = el('div', 'toast');
    const head = el('div', 'toast-head');
    head.append(el('span', 'toast-icon', '◉'), el('span', 'toast-app', opts.app || 'gada.priyank'));
    toast.append(head, el('div', 'toast-title', opts.title || ''));
    if (opts.body) toast.append(el('div', 'toast-body', opts.body));

    const dismiss = () => {
      toast.classList.add('out');
      setTimeout(() => toast.remove(), 300);
    };
    toast.addEventListener('click', dismiss);
    container.append(toast);
    while (container.children.length > 4) container.firstElementChild.remove();
    setTimeout(dismiss, opts.timeout || 7000);
  };

  // Called by state.submitFlag after a correct flag.
  HH.onSolved = function (result) {
    const { task, unlocked, points, coins } = result;
    HH.notify({
      title: 'Task solved: ' + task.title,
      body: `What we did: ${task.desc}\n+${task.points} points, +${task.points} coins (total ${points} points, ${coins} coins).`,
      timeout: 9000
    });

    unlocked.forEach(h => {
      const help = HH.COMMAND_HELP[h.cmd];
      HH.notify({
        title: 'Hack unlocked: ' + h.name,
        body: help ? `${help.what}\nCommand help: ${help.usage}` : h.cmd,
        timeout: 9000
      });
    });

    const level = HH.LEVELS.find(l => l.id === task.level);
    const levelTasks = HH.TASKS.filter(t => t.level === task.level);
    if (levelTasks.every(t => HH.isSolved(t.id))) {
      HH.notify({ title: 'Level ' + task.level + ' complete', body: level ? level.name : '', timeout: 8000 });
    }

    const next = HH.nextObjective(task.os);
    if (next) {
      HH.notify({
        title: 'Next objective: ' + next.title,
        body: 'Hint: ' + next.hint + ' (Connect app has more)',
        timeout: 8000
      });
    }
  };

  // Announces the current objective when a machine starts.
  HH.announceObjective = function (os) {
    const next = HH.nextObjective(os);
    if (next) {
      HH.notify({
        title: 'Objective: ' + next.title,
        body: 'Hint: ' + next.hint,
        timeout: 8000
      });
    }
  };
})();
