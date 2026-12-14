/* gada.priyank - entry point: POST -> (Setup | F12 boot menu | default boot) -> chosen OS. */
(function () {
  'use strict';
  const HH = window.HH;

  // Boots one device. Returns once that OS is on screen (or the machine is parked on it).
  async function runDevice(device) {
    if (device === 'usb') {
      // The recovery stick either runs (boot hijack) or is rejected; both fall through to the next disk.
      await HH.usbBoot();
      device = HH.firstBootable(HH.state.bios.bootOrder.filter(d => d !== 'usb'));
    }
    // A device that is not present (e.g. Arch before it is installed) falls back to the saved order.
    if (!HH.deviceAvailable(device)) device = HH.firstBootable(HH.state.bios.bootOrder);

    if (device === 'usbarch') { await HH.archLiveBoot(); return; }
    if (device === 'arch') { await HH.archInstalledBoot(); return; }
    if (device === 'windows') { await HH.windowsBoot(); return; }

    // Linux (default for anything else)
    const ok = await HH.linuxBoot();
    if (ok) {
      HH.enterDesktop();
      HH.announceObjective('linux');
    }
  }

  // Logging out of gada.priyank Linux returns to its login prompt, not to POST.
  HH.logout = async function () {
    HH.closeAllWindows();
    HH.hideDesktop();
    HH.showBootScreen();
    if (await HH.loginPrompt()) {
      HH.enterDesktop();
      HH.announceObjective('linux');
    }
  };

  async function machine() {
    let action = await HH.post(); // 'setup' | 'menu' | 'auto'
    for (;;) {
      if (action === 'setup') {
        const result = await HH.openSetup();
        if (result === 'saved') {
          await runDevice(HH.firstBootable(HH.state.bios.bootOrder));
          return;
        }
        action = await HH.post();
        continue;
      }
      if (action === 'menu') {
        const choice = await HH.bootMenu();
        if (choice === 'back') { action = await HH.post(); continue; }
        if (choice === 'setup') { action = 'setup'; continue; }
        await runDevice(choice);
        return;
      }
      // 'auto': countdown finished, boot the first device in the saved order
      await runDevice(HH.firstBootable(HH.state.bios.bootOrder));
      return;
    }
  }

  machine();
})();
