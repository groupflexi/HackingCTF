/* gada.priyank - Arch Linux: live USB environment, installer commands, and the installed system's login. */
(function () {
  'use strict';
  const HH = window.HH;

  const archEl = document.getElementById('arch');

  function showArch() {
    ['boot', 'bios', 'winos', 'desktop'].forEach(id => {
      document.getElementById(id).hidden = true;
    });
    archEl.hidden = false;
    archEl.innerHTML = '';
  }

  // Live session flag, not saved: the chroot is only open while the installer runs.
  let inChroot = false;

  function need(t, ok, msg) {
    if (ok) return true;
    t.print(msg, 'err');
    return false;
  }

  const ARCH_LIVE = {
    help(t) {
      t.print(
        'Arch live commands:\n' +
        '  ip link show            list network interfaces\n' +
        '  ping <host>             check the network\n' +
        '  lsblk                   list disks\n' +
        '  parted <dev> mklabel gpt\n' +
        '  parted <dev> mkpart root ext4 1MiB 100%\n' +
        '  mkfs.ext4 /dev/sdd1     format the partition\n' +
        '  mount /dev/sdd1 /mnt    mount the target\n' +
        '  pacstrap /mnt base linux linux-firmware\n' +
        '  genfstab -U /mnt >> /mnt/etc/fstab\n' +
        '  arch-chroot /mnt        enter the installed system\n' +
        '  umount -R /mnt          unmount everything\n' +
        '  reboot                  restart the machine'
      );
    },

    ip(t, args) {
      if (args[0] !== 'link') return t.print('usage: ip link show', 'err');
      t.print('1: lo: <LOOPBACK,UP>\n2: eth0: <BROADCAST,MULTICAST,UP> state UP');
    },

    ping(t, args) {
      const host = args[0];
      if (!host) return t.print('usage: ping <host>', 'err');
      if (host !== 'mirror.arch-lab.example') return t.print(`ping: ${host}: Name or service not known`, 'err');
      t.print('PING mirror.arch-lab.example (10.0.0.80) 56(84) bytes of data.\n64 bytes from 10.0.0.80: icmp_seq=1 ttl=64 time=0.4 ms\n--- ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss');
    },

    lsblk(t) { HH.LINUX_COMMANDS.lsblk(t); },

    parted(t, args) {
      const dev = args[0];
      if (dev !== '/dev/sdd') return t.print(`parted: ${dev || '(missing device)'}: no such device`, 'err');
      if (args[1] === 'mklabel' && args[2] === 'gpt') {
        HH.state.archLabel = true;
        HH.save();
        return t.print('Partition table created (gpt).', 'ok');
      }
      if (args[1] === 'mkpart' && args[2] === 'root' && args[3] === 'ext4') {
        if (!need(t, HH.state.archLabel, 'parted: create a GPT label first (parted /dev/sdd mklabel gpt)')) return;
        HH.state.archPart = true;
        HH.save();
        return t.print('Created partition /dev/sdd1 (root, ext4, 64G).', 'ok');
      }
      t.print('usage: parted /dev/sdd mklabel gpt  |  parted /dev/sdd mkpart root ext4 1MiB 100%', 'err');
    },

    'mkfs.ext4'(t, args) {
      if (args[0] !== '/dev/sdd1') return t.print('usage: mkfs.ext4 /dev/sdd1', 'err');
      if (!need(t, HH.state.archPart, 'mkfs.ext4: /dev/sdd1: no such partition')) return;
      HH.state.archFormatted = true;
      HH.save();
      t.print('Creating filesystem with 16777216 4k blocks ... done');
    },

    mount(t, args) {
      if (args[0] !== '/dev/sdd1' || args[1] !== '/mnt') return t.print('usage: mount /dev/sdd1 /mnt', 'err');
      if (!need(t, HH.state.archFormatted, 'mount: /dev/sdd1: wrong fs type, bad superblock (format it with mkfs.ext4 first)')) return;
      HH.state.archMounted = true;
      HH.save();
      t.print('Mounted /dev/sdd1 on /mnt (ext4, read-write)');
      t.print('Target disk is ready. Flag: FLAG{disk_ready}', 'ok');
    },

    pacstrap(t, args) {
      if (args[0] !== '/mnt' || args.length < 2) return t.print('usage: pacstrap /mnt base linux linux-firmware', 'err');
      if (!need(t, HH.state.archMounted, 'pacstrap: /mnt is not mounted')) return;
      t.print(':: Synchronizing package databases ...\n:: Installing base linux linux-firmware ...\n  base            ok\n  linux           ok\n  linux-firmware  ok');
      HH.state.archBase = true;
      HH.save();
      t.print('Base system installed to /mnt.', 'ok');
    },

    genfstab(t, args) {
      if (!args.includes('-U') || args[args.length - 1] === '/mnt') return t.print('usage: genfstab -U /mnt >> /mnt/etc/fstab', 'err');
      if (!need(t, HH.state.archBase, 'genfstab: /mnt has no base system yet')) return;
      HH.state.archFstab = true;
      HH.save();
      t.print('# written to /mnt/etc/fstab');
    },

    'arch-chroot'(t, args) {
      if (args[0] !== '/mnt') return t.print('usage: arch-chroot /mnt', 'err');
      if (!need(t, HH.state.archFstab, 'arch-chroot: /mnt/etc/fstab is missing (run genfstab first)')) return;
      inChroot = true;
      t.print('Entering chroot at /mnt. Install the user and bootloader here.');
    },

    'umount'(t, args) {
      if (args[0] !== '-R' || args[1] !== '/mnt') return t.print('usage: umount -R /mnt', 'err');
      HH.state.archMounted = false;
      HH.save();
      t.print('All mounts under /mnt are unmounted.');
    },

    reboot(t) {
      t.print('Rebooting ...');
      setTimeout(() => location.reload(), 600);
    },

    // Commands that only work after arch-chroot.
    useradd(t, args) {
      if (!inChroot) return t.print('useradd: run inside arch-chroot first', 'err');
      const name = args.find(a => !a.startsWith('-'));
      if (!name) return t.print('usage: useradd -m <name>', 'err');
      HH.state.archUser = name;
      HH.save();
      t.print(`Created user ${name} with home /home/${name}`, 'ok');
    },

    passwd(t, args) {
      if (!inChroot) return t.print('passwd: run inside arch-chroot first', 'err');
      const name = args[0];
      const pw = args.slice(1).join(' ');
      if (!name || !pw) return t.print('usage: passwd <user> <password>', 'err');
      if (name !== HH.state.archUser) return t.print(`passwd: user '${name}' does not exist`, 'err');
      HH.state.archPass = pw;
      HH.save();
      t.print('password updated successfully', 'ok');
    },

    bootctl(t, args) {
      if (!inChroot) return t.print('bootctl: run inside arch-chroot first', 'err');
      if (args[0] !== 'install') return t.print('usage: bootctl install', 'err');
      if (!HH.state.archUser || !HH.state.archPass) return t.print('bootctl: create a user and set its password first', 'err');
      HH.state.archInstalled = true;
      HH.save();
      t.print('Installed systemd-boot to /boot/efi.\nBoot entry "Arch Linux" created.', 'ok');
      t.print('Bootloader installed. Flag: FLAG{arch_installed}', 'ok');
    },

    exit(t) {
      if (inChroot) {
        inChroot = false;
        return t.print('Left the chroot. Back on the live system.');
      }
      t.print('Live shell stays open. Use reboot to restart.');
    }
  };

  const ARCH_INSTALLED = {
    help(t) {
      t.print('Arch commands: whoami, hostname, uname -a, cat /etc/os-release, pacman -Q, ls, exit');
    },
    whoami(t) { t.print(HH.state.archUser || 'gada'); },
    hostname(t) { t.print('arch-lab'); },
    uname(t) { t.print('Linux arch-lab 6.13.0-arch1-1 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux'); },
    'cat'(t, args) {
      if (args[0] === '/etc/os-release') {
        return t.print('NAME="Arch Linux"\nPRETTY_NAME="Arch Linux"\nID=arch\nBUILD_ID=rolling');
      }
      t.print(`cat: ${args[0] || ''}: No such file or directory`, 'err');
    },
    pacman(t, args) {
      if (args[0] === '-Q') return t.print('base 3-2\nlinux 6.13.0-arch1-1\nlinux-firmware 20260101-1');
      t.print('pacman: only -Q is available in this lab', 'err');
    },
    ls(t) { t.print('Documents  Downloads'); },
    exit(t) {
      t.print('logout');
      setTimeout(() => location.reload(), 500);
    }
  };

  function archPrompt() {
    return () => (inChroot ? '[root@archiso /]# ' : '[root@archiso ~]# ');
  }

  // Boots the USB stick: archiso log, root login, live installer shell.
  HH.archLiveBoot = async function () {
    showArch();
    const lines = [
      'Arch Linux live environment (archiso) x86_64',
      'Loading kernel ... ok',
      'Starting network ... eth0 up',
      '',
      'archiso login: '
    ];
    archEl.textContent = '';
    const pre = document.createElement('pre');
    pre.className = 'arch-boot';
    pre.textContent = lines.join('\n');
    archEl.append(pre);
    archEl.hidden = false;
    // Login is root only, no password.
    await new Promise(resolve => {
      const input = document.createElement('input');
      input.className = 'arch-login';
      input.autocomplete = 'off';
      archEl.append(input);
      input.focus();
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        if (input.value.trim() === 'root') {
          pre.textContent += 'root\n\nWelcome to Arch Linux live. Type "help" for installer commands.\n';
          input.remove();
          resolve();
        } else {
          pre.textContent += input.value + '\nlogin incorrect\narchiso login: ';
          input.value = '';
        }
      });
    });

    archEl.innerHTML = '';
    const host = document.createElement('div');
    host.className = 'arch-term';
    archEl.append(host);
    new HH.Terminal(host, {
      commands: ARCH_LIVE,
      prompt: archPrompt(),
      noPaths: true,
      banner: [
        'Arch Linux live (archiso). Target disk: /dev/sdd (64G, empty).',
        'Flag hints are in the Connect guide. Type "help" for installer commands.'
      ]
    });
    return new Promise(() => {}); // stays until reboot
  };

  // Boots the installed system: login with the user created in the installer.
  HH.archInstalledBoot = async function () {
    showArch();
    const pre = document.createElement('pre');
    pre.className = 'arch-boot';
    pre.textContent = 'Arch Linux 6.13 (tty1)\n\n';
    archEl.append(pre);
    archEl.hidden = false;

    for (let attempt = 1; attempt <= 3; attempt++) {
      const user = await readArchLine(pre, 'arch-lab login: ', false);
      const pass = await readArchLine(pre, 'Password: ', true);
      if (user.trim() === HH.state.archUser && pass === HH.state.archPass) break;
      pre.textContent += 'Login incorrect\n\n';
      if (attempt === 3) {
        pre.textContent += 'Too many failed attempts. Reload the page to try again.';
        return new Promise(() => {});
      }
    }

    archEl.innerHTML = '';
    const host = document.createElement('div');
    host.className = 'arch-term';
    archEl.append(host);
    new HH.Terminal(host, {
      commands: ARCH_INSTALLED,
      prompt: () => `${HH.state.archUser}@arch-lab:~$`,
      noPaths: true,
      banner: [
        'Welcome to Arch Linux. Last login: ' + new Date().toString().slice(0, 24),
        'Login ok. Flag: FLAG{arch_booted}'
      ]
    });
    return new Promise(() => {});
  };

  // Small line reader that writes into the Arch boot text.
  function readArchLine(pre, label, secret) {
    return new Promise(resolve => {
      pre.textContent += label;
      const input = document.createElement('input');
      input.className = 'arch-login';
      input.type = secret ? 'password' : 'text';
      input.autocomplete = 'off';
      archEl.append(input);
      input.focus();
      input.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const v = input.value;
        input.remove();
        pre.textContent += (secret ? '' : v) + '\n';
        resolve(v);
      });
    });
  }

  HH.archHide = function () { archEl.hidden = true; };
})();
