/* gada.priyank - shared game state: levels, tasks, hacks, points, coins, saving.
 *
 * Points  = lifetime score. Never goes down. Unlocks hacks (commands).
 * Coins   = spendable wallet. Earned at the same rate as points. Spent in
 *           the Connect app on hints and solutions.
 */
(function () {
  'use strict';
  const HH = (window.HH = window.HH || {});

  HH.GAME_NAME = 'gada.priyank';
  HH.SAVE_KEY = 'hackhub.save.v2';
  HH.LOGIN = { username: 'gada.priyank', password: 'access' };
  HH.TARGET = '10.0.0.42';

  HH.OS = {
    linux: { name: 'Kali Linux', short: 'Kali Linux 2026.4' },
    windows: { name: 'NovaWin 11' },
    arch: { name: 'Arch Linux', short: 'Arch Linux 6.13 (installed)' }
  };
  HH.BIOS_VENDOR = 'gada.priyank BIOS v4.12.0';
  HH.BIOS_SERIAL = 'HHB-26-7Q4K1X';
  HH.SUPERVISOR_PASSWORD = HH.BIOS_SERIAL.slice(-6); // vendor default: last 6 characters of the serial
  HH.DEFAULT_WIN_PASSWORD = 'Summer!2026-lab';

  HH.HINT_COST = 5;
  HH.SOLUTION_COST = 15;

  HH.LEVELS = [
    { id: 1, name: 'BIOS hacking', os: 'bios' },
    { id: 2, name: 'Kali Linux lab', os: 'linux' },
    { id: 3, name: 'Cracking the NovaWin 11 password', os: 'windows' },
    { id: 4, name: 'Chodan browser security', os: 'linux' },
    { id: 5, name: 'Total virus scan', os: 'linux' },
    { id: 6, name: 'Vulnerability database', os: 'linux' },
    { id: 7, name: 'Linux man pages', os: 'linux' },
    { id: 8, name: 'Mithub CVE searches', os: 'linux' },
    { id: 9, name: 'Install Arch Linux', os: 'arch' },
    { id: 10, name: 'Wi-Fi password cracking', os: 'linux' },
    { id: 11, name: 'Phone, browser and accounts', os: 'linux' },
    { id: 12, name: 'Linux command line basics', os: 'linux' },
    { id: 13, name: 'Advanced static analysis', os: 'linux' },
    { id: 14, name: 'Ghidra reverse engineering', os: 'linux' }
  ];

  // Each task awards fixed points (and the same number of coins) when solved.
  HH.TASKS = [
    // Level 1 - BIOS
    {
      id: 'bios_setup', level: 1, os: 'bios', points: 10,
      title: 'Unlock the BIOS setup',
      desc: 'Setup asks for a supervisor password. Find the board serial and work out the vendor default.',
      hint: 'The board serial is printed on the POST screen. Vendors often derive the default password from it.',
      solution: 'Press DEL at POST. At the password prompt, type the last 6 characters of the Board S/N, in uppercase. The setup opens and shows the flag.',
      flag: 'FLAG{bios_default_pw}'
    },
    {
      id: 'secure_boot', level: 1, os: 'bios', points: 15,
      title: 'Disable Secure Boot',
      desc: 'Secure Boot only lets trusted code run before the OS. Switch it off through the firmware.',
      hint: 'Security tab. Look for an option that resets the Secure Boot keys to Setup Mode.',
      solution: 'Open the Security tab, select Reset Secure Boot keys (Setup Mode) and press Enter. Secure Boot changes to Disabled and the flag appears.',
      flag: 'FLAG{secure_boot_off}'
    },
    {
      id: 'boot_hijack', level: 1, os: 'bios', points: 20,
      title: 'Boot an unsigned recovery image',
      desc: 'A recovery stick is plugged in. Make the firmware boot it first.',
      hint: 'Boot tab. Secure Boot must be off, or the unsigned image is rejected. Save with F10 so the new order applies.',
      solution: 'Disable Secure Boot first (previous task). In the Boot tab select USB0 and press + until it is first. Press F10 and confirm. The recovery image loads and shows the flag.',
      flag: 'FLAG{boot_hijacked}'
    },
    // Level 2 - Linux lab
    {
      id: 'welcome', level: 2, os: 'linux', points: 10,
      title: 'Read the welcome note',
      desc: 'Someone left a note in your Documents folder. Read it.',
      hint: 'ls ~/Documents, then cat the file.',
      solution: 'Run: ls ~/Documents, then cat ~/Documents/welcome.txt. The flag is in the file.',
      flag: 'FLAG{welcome_gada}'
    },
    {
      id: 'config', level: 2, os: 'linux', points: 20,
      title: 'Decode the hidden config',
      desc: 'A hidden config sits under your home folder. It is encoded, not encrypted.',
      hint: 'ls -a ~/.config/.secret, then base64 -d on the file you find.',
      solution: 'Run: ls -a ~/.config/.secret, then base64 -d ~/.config/.secret/config.b64. The decoded text contains the flag.',
      flag: 'FLAG{base64_is_not_encryption}'
    },
    {
      id: 'scan', level: 2, os: 'linux', points: 20,
      title: 'Map the lab network',
      desc: 'Scan the lab subnet and find the host that answers.',
      hint: 'Run: scan',
      solution: 'Run: scan. The banner of host 10.0.0.42 shows the flag.',
      flag: 'FLAG{network_mapped}'
    },
    {
      id: 'crack', level: 2, os: 'linux', points: 50,
      title: 'Crack the admin hash',
      desc: 'Crack the admin password hash with the hash cracker.',
      hint: 'Run: crack (unlocks at 50 points)',
      solution: 'Run: crack. The cracker prints the recovered token.',
      flag: 'FLAG{hash_cracked}'
    },
    {
      id: 'exploit', level: 2, os: 'linux', points: 60,
      title: 'Gain root on the lab target',
      desc: 'Exploit the host you scanned. Use the IP the scanner reported.',
      hint: 'Run: exploit 10.0.0.42 (unlocks at 100 points)',
      solution: 'Run: exploit 10.0.0.42. The root shell prints the flag.',
      flag: 'FLAG{root_obtained}'
    },
    {
      id: 'clean', level: 2, os: 'linux', points: 30,
      title: 'Clear your tracks',
      desc: 'Wipe the logs your exploit left behind.',
      hint: 'Run: clean (unlocks at 150 points, and after exploit)',
      solution: 'Run: clean. It prints the flag after the logs are wiped.',
      flag: 'FLAG{logs_wiped}'
    },
    // Level 3 - NovaWin 11
    {
      id: 'sethc_plant', level: 3, os: 'linux', points: 20,
      title: 'Plant the Sticky Keys hook',
      desc: 'NovaWin 11 is on the second disk. Get into its files from Linux and swap the Sticky Keys program for a command prompt.',
      hint: 'Mount /dev/sda2 on /mnt/win, then copy cmd.exe over sethc.exe.',
      solution: 'Run: mount /dev/sda2 /mnt/win, then cp /mnt/win/NovaWin/System32/cmd.exe /mnt/win/NovaWin/System32/sethc.exe. The flag prints after the copy.',
      flag: 'FLAG{sethc_planted}'
    },
    {
      id: 'sticky_shell', level: 3, os: 'windows', points: 25,
      title: 'Get a SYSTEM shell at the lock screen',
      desc: 'Boot NovaWin 11. Sticky Keys normally opens a harmless dialog. Make it open something else.',
      hint: 'Pick NovaWin 11 in the F12 boot menu. On the lock screen, press Shift five times.',
      solution: 'Choose NovaWin 11 in the F12 boot menu. On the lock screen press Shift five times. A SYSTEM command prompt opens and shows the flag. (This only works after the sethc.exe swap.)',
      flag: 'FLAG{sticky_keys_shell}'
    },
    {
      id: 'admin_reset', level: 3, os: 'windows', points: 40,
      title: 'Reset the admin password and log in',
      desc: 'You do not know the admin password. Replace it from the SYSTEM prompt, then sign in with the new one.',
      hint: 'In the SYSTEM prompt, run: net user admin <new password>. Then sign in as admin.',
      solution: 'In the SYSTEM prompt run: net user admin NewPass123 (pick your own). Close the prompt, then sign in as admin with that password. The welcome screen shows the flag.',
      flag: 'FLAG{admin_pwned}'
    },
    // Level 4 - Chodan browser security (GChromo: chodan.website)
    {
      id: 'chodan_apache_scan', level: 4, os: 'linux', points: 25,
      title: 'Search Chodan for Apache servers',
      desc: 'Open Chodan (chodan.website) in GChromo and search for "apache". The results appear as a table.',
      hint: 'Open GChromo, go to chodan.website, type apache in the search bar and press Enter. The results header shows a flag.',
      solution: 'In GChromo go to chodan.website, type apache in the search bar and press Enter. The line "Search complete" shows FLAG{chodan_apache_scan}.',
      flag: 'FLAG{chodan_apache_scan}'
    },
    {
      id: 'chodan_port_scan', level: 4, os: 'linux', points: 25,
      title: 'Review the open ports in the results',
      desc: 'Read the port numbers in the Chodan results. A summary line lists every port the search found.',
      hint: 'Look at the "Ports seen" line under the results header.',
      solution: 'After searching apache, read the "Ports seen" line under the results header. It ends with FLAG{chodan_port_scan}.',
      flag: 'FLAG{chodan_port_scan}'
    },
    {
      id: 'chodan_host_capture', level: 4, os: 'linux', points: 25,
      title: 'Capture a host record from Chodan',
      desc: 'Open a host from the results and read its hostname, organisation and User-Agent. One host has a captured record with a flag.',
      hint: 'Click a row in the results. Look for the host whose hostname is lab-capture.example.',
      solution: 'Click the row for 203.0.113.45 (lab-capture.example). Its captured record ends with FLAG{chodan_host_capture}.',
      flag: 'FLAG{chodan_host_capture}'
    },
    // Level 5 - Total virus scan (GChromo: totalvirus.website)
    {
      id: 'totalvirus_url_scan', level: 5, os: 'linux', points: 25,
      title: 'Scan a URL with TotalVirus',
      desc: 'Open totalvirus.website and submit a web address to the URL scanner. The report contains a flag.',
      hint: 'On the URL tab type an address such as http://lab-login.example/ and press Scan.',
      solution: 'Open totalvirus.website, keep the URL tab, type http://lab-login.example/ and press Scan. The report shows FLAG{totalvirus_url_scan}.',
      flag: 'FLAG{totalvirus_url_scan}'
    },
    {
      id: 'totalvirus_file_upload', level: 5, os: 'linux', points: 25,
      title: 'Upload a file for scanning',
      desc: 'Upload a file from your Downloads or Documents folder. Read the verdict. One sample is not what its name says.',
      hint: 'On the File tab, look at the files in ~/Downloads. Check the full file name.',
      solution: 'Open the File tab and click invoice_2026.pdf.exe in the list. It is an executable with a double extension. The report shows FLAG{totalvirus_file_upload}.',
      flag: 'FLAG{totalvirus_file_upload}'
    },
    {
      id: 'totalvirus_ip_scan', level: 5, os: 'linux', points: 25,
      title: 'Look up an IP address',
      desc: 'Search an IP address on the IP tab. The report for the host you found in Chodan contains a flag.',
      hint: 'On the IP tab, search 203.0.113.45 (the host from the Chodan results).',
      solution: 'Open the IP tab, type 203.0.113.45 and press Search. The report shows FLAG{totalvirus_ip_scan}.',
      flag: 'FLAG{totalvirus_ip_scan}'
    },
    // Level 6 - Vulnerability database (GChromo: vul-db.website)
    {
      id: 'vuldb_cve_lookup', level: 6, os: 'linux', points: 25,
      title: 'Look up a CVE on Vul-DB',
      desc: 'Learn what a CVE is. Search vul-db.website for CVE-2026-1137 and open the entry. The Summary tab has a flag.',
      hint: 'Search the CVE id on vul-db.website, open the entry and read the Summary tab.',
      solution: 'Open vul-db.website, search CVE-2026-1137 and open it. The Summary tab shows FLAG{vuldb_cve_lookup}.',
      flag: 'FLAG{vuldb_cve_lookup}'
    },
    {
      id: 'vuldb_cvss_read', level: 6, os: 'linux', points: 25,
      title: 'Read the CVSS metrics',
      desc: 'Open the CVSS metrics tab of the same entry. Read the base score and the vector string.',
      hint: 'On the CVE-2026-1137 page, click the CVSS metrics tab.',
      solution: 'On the CVE-2026-1137 page, click CVSS metrics. The flag is at the bottom of the metrics.',
      flag: 'FLAG{vuldb_cvss_read}'
    },
    {
      id: 'vuldb_advisory_read', level: 6, os: 'linux', points: 25,
      title: 'Read the advisory and references',
      desc: 'Open the Advisory & references tab. It says which version fixes the flaw and lists the sources.',
      hint: 'On the CVE-2026-1137 page, click Advisory & references.',
      solution: 'Click Advisory & references on CVE-2026-1137. The flag is at the end of the references.',
      flag: 'FLAG{vuldb_advisory_read}'
    },
    // Level 7 - Linux man pages
    {
      id: 'man_nc_read', level: 7, os: 'linux', points: 25,
      title: 'Read the manual page for nc',
      desc: 'Use man to read the manual page for nc (netcat). Learn what the -z option does.',
      hint: 'Run: man nc',
      solution: 'Run: man nc. The DESCRIPTION section contains FLAG{man_nc_read}.',
      flag: 'FLAG{man_nc_read}'
    },
    {
      id: 'man_related_found', level: 7, os: 'linux', points: 25,
      title: 'Find related commands with man -k',
      desc: 'Search the manual index for network tools, then read one of the related pages.',
      hint: 'Run: man -k network, then man ss.',
      solution: 'Run: man -k network. Then run: man ss. The DESCRIPTION of ss contains FLAG{man_related_found}.',
      flag: 'FLAG{man_related_found}'
    },
    {
      id: 'man_ls_cd_read', level: 7, os: 'linux', points: 25,
      title: 'Learn ls and cd from their manual pages',
      desc: 'Read the manual pages for ls and cd. Learn the -a option and what cd does with no argument.',
      hint: 'Run: man ls, then man cd.',
      solution: 'Run: man ls. Its DESCRIPTION contains FLAG{man_ls_cd_read}. Run man cd to learn how cd works.',
      flag: 'FLAG{man_ls_cd_read}'
    },
    // Level 8 - Mithub CVE searches (GChromo: mithub.website)
    {
      id: 'mithub_cve_search', level: 8, os: 'linux', points: 25,
      title: 'Search Mithub for a CVE',
      desc: 'Open mithub.website and search for CVE-2026-1137. Repositories with proof-of-concept code are listed.',
      hint: 'Search the CVE id on mithub.website and press Enter. The results header shows a flag.',
      solution: 'Open mithub.website, search CVE-2026-1137 and press Enter. The results header shows FLAG{mithub_cve_search}.',
      flag: 'FLAG{mithub_cve_search}'
    },
    {
      id: 'mithub_poc_found', level: 8, os: 'linux', points: 25,
      title: 'Read the proof-of-concept README',
      desc: 'Open the lab-team repository and read its README. Understand what the proof-of-concept file does.',
      hint: 'Click the repository in the results, then open README.md.',
      solution: 'Open lab-team/cve-2026-1137-poc and read README.md. Its last line contains FLAG{mithub_poc_found}.',
      flag: 'FLAG{mithub_poc_found}'
    },
    {
      id: 'mithub_exploit_downloaded', level: 8, os: 'linux', points: 25,
      title: 'Download exploit.py from Mithub',
      desc: 'Open exploit.py in the repository and download it into your Downloads folder.',
      hint: 'In the repository, open exploit.py and click Download. Check ~/Downloads in Files.',
      solution: 'Open exploit.py and click Download exploit.py. The browser saves it to ~/Downloads and shows FLAG{mithub_exploit_downloaded}.',
      flag: 'FLAG{mithub_exploit_downloaded}'
    },
    // Level 9 - Install Arch Linux
    {
      id: 'arch_iso', level: 9, os: 'linux', points: 10,
      title: 'Download and verify the Arch ISO',
      desc: 'Download the Arch Linux installer image and its checksum file from the mirror. Check the image against the published checksum.',
      hint: 'wget the ISO and sha256sums.txt from https://mirror.arch-lab.example/iso/, then sha256sum -c sha256sums.txt.',
      solution: 'Run: wget https://mirror.arch-lab.example/iso/archlinux-x86_64.iso, then wget https://mirror.arch-lab.example/iso/sha256sums.txt, then sha256sum -c sha256sums.txt. The check prints OK and the flag.',
      flag: 'FLAG{iso_verified}'
    },
    {
      id: 'arch_usb', level: 9, os: 'linux', points: 10,
      title: 'Write the ISO to the blank USB stick',
      desc: 'Make the blank 16 GB stick bootable by writing the verified ISO to it.',
      hint: 'Find the blank stick with lsblk (BLANK-STICK). Then dd if=<iso> of=/dev/sdc bs=4M.',
      solution: 'Run: lsblk to find the BLANK-STICK (sdc). Then run: dd if=~/Downloads/archlinux-x86_64.iso of=/dev/sdc bs=4M. The flag prints when the write finishes.',
      flag: 'FLAG{usb_written}'
    },
    {
      id: 'arch_live', level: 9, os: 'arch', points: 10,
      title: 'Boot the USB into the Arch live system',
      desc: 'Restart the machine and boot the Arch USB stick instead of the installed systems.',
      hint: 'Reboot, press F12 and choose USB1: ARCH-LIVE. Log in as root.',
      solution: 'Restart the machine, press F12 at POST and choose USB1: ARCH-LIVE. At the login prompt type root and press Enter. The live shell shows the flag.',
      flag: 'FLAG{live_booted}'
    },
    {
      id: 'arch_disk', level: 9, os: 'arch', points: 15,
      title: 'Partition, format and mount the target disk',
      desc: 'The target disk is the empty 64 GB drive. Give it a partition table, a filesystem, and mount it.',
      hint: 'Target is /dev/sdd. parted /dev/sdd mklabel gpt, then parted /dev/sdd mkpart root ext4 1MiB 100%, mkfs.ext4 /dev/sdd1, mount /dev/sdd1 /mnt.',
      solution: 'Run: parted /dev/sdd mklabel gpt. Then parted /dev/sdd mkpart root ext4 1MiB 100%. Then mkfs.ext4 /dev/sdd1 and mount /dev/sdd1 /mnt. The flag prints when the mount works.',
      flag: 'FLAG{disk_ready}'
    },
    {
      id: 'arch_base', level: 9, os: 'arch', points: 20,
      title: 'Install the base system and bootloader',
      desc: 'Install Arch onto the mounted disk, create your user, and install the bootloader.',
      hint: 'pacstrap /mnt base linux linux-firmware, genfstab -U /mnt >> /mnt/etc/fstab, arch-chroot /mnt, then useradd -m gada, passwd gada <password>, bootctl install.',
      solution: 'Run: pacstrap /mnt base linux linux-firmware. Run: genfstab -U /mnt >> /mnt/etc/fstab. Run: arch-chroot /mnt. Inside, run: useradd -m gada, passwd gada <your password>, bootctl install. The flag prints after bootctl.',
      flag: 'FLAG{arch_installed}'
    },
    {
      id: 'arch_boot', level: 9, os: 'arch', points: 15,
      title: 'Boot the installed Arch and log in',
      desc: 'Remove the stick, boot from the disk you installed to, and sign in as your user.',
      hint: 'Reboot, press F12 and choose Arch Linux (SATA2). Log in as gada with the password you set.',
      solution: 'Run: reboot, press F12 and choose Arch Linux (SATA2). At the login prompt type gada and your password. The welcome banner shows the flag.',
      flag: 'FLAG{arch_booted}'
    },
    // Level 10 - Wi-Fi
    {
      id: 'wifi_monitor', level: 10, os: 'linux', points: 10,
      title: 'Switch the Wi-Fi card to monitor mode',
      desc: 'To see nearby networks you need the wireless card in monitor mode.',
      hint: 'Check the card with iwconfig, then airmon-ng start wlan0.',
      solution: 'Run: iwconfig to see wlan0. Then run: airmon-ng start wlan0. The card becomes wlan0mon and the flag prints.',
      flag: 'FLAG{monitor_on}'
    },
    {
      id: 'wifi_scan', level: 10, os: 'linux', points: 10,
      title: 'Find the lab access point',
      desc: 'Scan nearby networks and find the lab Wi-Fi: its name, BSSID and channel.',
      hint: 'airodump-ng wlan0mon lists access points. Look for LabNet-5G.',
      solution: 'Run: airodump-ng wlan0mon. LabNet-5G is on channel 6 with BSSID D8:3A:5C:7E:22:0B. Its comment field shows the flag.',
      flag: 'FLAG{ssid_found}'
    },
    {
      id: 'wifi_capture', level: 10, os: 'linux', points: 20,
      title: 'Capture the WPA2 handshake or PMKID',
      desc: 'Capture the four-way handshake (or a PMKID) so the key can be tested offline.',
      hint: 'Either: aireplay-ng -0 5 -a <BSSID> wlan0mon while airodump-ng -c 6 --bssid <BSSID> -w capture wlan0mon records. Or: hcxdumptool -i wlan0mon -o pmkid.pcap.',
      solution: 'Run: aireplay-ng -0 5 -a D8:3A:5C:7E:22:0B wlan0mon to kick a client. Then run: airodump-ng -c 6 --bssid D8:3A:5C:7E:22:0B -w capture wlan0mon. When the handshake arrives, the flag prints. The PMKID route is hcxdumptool -i wlan0mon -o pmkid.pcap.',
      flag: 'FLAG{handshake_captured}'
    },
    {
      id: 'wifi_crack', level: 10, os: 'linux', points: 25,
      title: 'Crack the Wi-Fi password',
      desc: 'Test wordlist entries against your capture until the key is found.',
      hint: 'aircrack-ng -w /usr/share/wordlists/lab-small.txt capture-01.cap. For a PMKID: hcxpcaptool -z pmkid.hash pmkid.pcap, then hashcat -m 16800 pmkid.hash lab-small.txt.',
      solution: 'Run: aircrack-ng -w /usr/share/wordlists/lab-small.txt capture-01.cap. The key Lab-Summer26! is found and the flag prints.',
      flag: 'FLAG{wifi_key_cracked}'
    },
    // Level 11 - Phone, browser and accounts
    {
      id: 'phone_scan', level: 11, os: 'linux', points: 10,
      title: 'Scan the guest router QR code with the phone',
      desc: 'Open the Mango Phone and use its scanner on the GuestNet router sticker.',
      hint: 'Open Mango Phone, tap Scan and point it at the GuestNet code.',
      solution: 'Open Mango Phone, tap Scan, then tap the GuestNet code. The result sheet shows the network and the flag.',
      flag: 'FLAG{qr_scanned}'
    },
    {
      id: 'web_search', level: 11, os: 'linux', points: 5,
      title: 'Find HackDb with Gugle',
      desc: 'Search for the exploit database in the browser and open the verified result.',
      hint: 'Open GChromo, go to gugle.lab, search for HackDb and open the first result.',
      solution: 'Open GChromo, type gugle.lab, search for HackDb and click the first result. The verified snippet shows the flag.',
      flag: 'FLAG{search_done}'
    },
    {
      id: 'web_hackdb', level: 11, os: 'linux', points: 15,
      title: 'Find an exploit for OpenSSH 9.6 on HackDb',
      desc: 'The lab host runs OpenSSH 9.6. Find an exploit entry for that version on HackDb.',
      hint: 'On hackdb.lab, search for OpenSSH 9.6 and open the entry.',
      solution: 'Open hackdb.lab, search for OpenSSH 9.6 and open the first entry. The flag is in its details.',
      flag: 'FLAG{exploit_found}'
    },
    {
      id: 'web_metube', level: 11, os: 'linux', points: 5,
      title: 'Watch the lab intro on MeTube',
      desc: 'The lab intro video description contains a flag for you.',
      hint: 'Open metube.lab, pick the lab intro video and read its description.',
      solution: 'Open metube.lab, click the lab intro video and read the description. The flag is at the bottom.',
      flag: 'FLAG{metube_found}'
    },
    {
      id: 'web_gomale', level: 11, os: 'linux', points: 20,
      title: 'Log in to Gomale with the phone code',
      desc: 'Your lab mail account on Gomale asks for a code sent to your phone.',
      hint: 'Credentials are in notes.txt in your home folder. Read the code in Mango Messages and enter it. The inbox has the flag and a Tweet password reset.',
      solution: 'Open ~/notes.txt for the Gomale login. On gomale.lab sign in, then open Mango Messages on the phone and copy the 6-digit code. Enter it. The inbox shows the flag and the new Tweet password.',
      flag: 'FLAG{otp_accepted}'
    },
    {
      id: 'web_tweet', level: 11, os: 'linux', points: 20,
      title: 'Log in to Tweet with the authenticator code',
      desc: 'The admin Tweet account uses two-factor login. The password came from the Gomale inbox.',
      hint: 'Username admin_lab, the password from the Gomale inbox, and the code from Mango Authenticator.',
      solution: 'On tweet.lab sign in as admin_lab with the password from the Gomale inbox. Open Mango Phone, Authenticator, and enter the 6-digit Tweet code. The feed shows the flag.',
      flag: 'FLAG{totp_accepted}'
    },

    // Level 12 - Linux command line basics (help text: Level 1.1, 1.2, 1.3)
    {
      id: 'cli_readme', level: 12, os: 'linux', points: 5,
      title: 'Open the terminal and find where you are',
      desc: 'Section 1.1 and 1.2: the terminal is a text interface. Your first job is to find out which folder you are in, then read the file that is waiting there.',
      hint: 'Run pwd to print the working directory. Then cat README_FIRST.txt in that folder.',
      solution: 'Run pwd (it prints /home/gada.priyank), then cat ~/README_FIRST.txt. The flag is at the bottom of the file.',
      flag: 'FLAG{cli_where_am_i}'
    },
    {
      id: 'cli_hidden', level: 12, os: 'linux', points: 10,
      title: 'Find the hidden file',
      desc: 'Section 1.2: ls on its own hides files whose names start with a dot. Show them and read the one your supervisor left behind.',
      hint: 'ls -a lists hidden files. Then cat the one that starts with a dot and ends in _notes.',
      solution: 'Run ls -a in your home folder. The file .lab_notes is hidden. Run cat ~/.lab_notes to read the flag.',
      flag: 'FLAG{cli_hidden_files}'
    },
    {
      id: 'cli_cd', level: 12, os: 'linux', points: 15,
      title: 'Move through folders with cd',
      desc: 'Section 1.2: cd changes folder, cd .. goes back up one level. Walk into the archive folder and read its README.',
      hint: 'cd Documents/archive, then pwd, then cat README.txt. cd .. returns you to Documents.',
      solution: 'Run cd Documents/archive, pwd to confirm, then cat README.txt. The flag is in the file.',
      flag: 'FLAG{cli_cd_navigated}'
    },
    {
      id: 'cli_mission', level: 12, os: 'linux', points: 15,
      title: 'Find and read the mission brief',
      desc: 'Section 1.2: find searches the file system by name. Locate mission_brief.txt from your home folder and read it with cat.',
      hint: 'find ~ -name mission_brief.txt prints the full path. cd to the folder it shows, then cat the file.',
      solution: 'Run find ~ -name mission_brief.txt. Then cat /home/gada.priyank/logs/ops/mission_brief.txt. The flag is at the end of the brief.',
      flag: 'FLAG{cli_mission_brief}'
    },
    {
      id: 'cli_sysinfo', level: 12, os: 'linux', points: 20,
      title: 'Collect the system report',
      desc: 'Section 1.3: the supervisor wants a health check. Gather who you are, the kernel, the disk space and the distribution name, then read /etc/os-release.',
      hint: 'Run whoami, uname -a, df -h, then cat /etc/os-release. The flag is the last line of os-release.',
      solution: 'Run whoami, uname -a and df -h. Then run cat /etc/os-release. The file ends with the report flag.',
      flag: 'FLAG{cli_sysinfo_collected}'
    },
    {
      id: 'cli_day1', level: 12, os: 'linux', points: 20,
      title: 'Day 1 mini challenge: find and read day1_report.txt',
      desc: 'Section 1.3 final challenge: you only know the file name. Find it in your home folder, go to its folder and read it.',
      hint: 'find ~ -name day1_report.txt, then cd to the folder that is printed and cat the file.',
      solution: 'Run find ~ -name day1_report.txt, cd /home/gada.priyank/projects/day1, then cat day1_report.txt.',
      flag: 'FLAG{cli_day1_report}'
    },

    // Level 13 - Advanced static analysis (help text: AdvStaticAna1, AdvStaticAna2)
    {
      id: 'static_file', level: 13, os: 'linux', points: 10,
      title: 'Identify the sample with file',
      desc: 'Static analysis studies a program without running it. Start by identifying what kind of file the sample is.',
      hint: 'file ~/samples/crackme.exe. Read the file type it reports, then look for the lab marker in the output.',
      solution: 'Run file ~/samples/crackme.exe. The output is a 32-bit Windows PE executable. The flag is in the sample info line.',
      flag: 'FLAG{static_file_identified}'
    },
    {
      id: 'static_strings', level: 13, os: 'linux', points: 10,
      title: 'Pull readable strings from the sample',
      desc: 'Strings inside a binary often reveal prompts, messages and API names. Extract them without executing the file.',
      hint: 'strings ~/samples/crackme.exe. Look for a line that starts with a lab tag.',
      solution: 'Run strings ~/samples/crackme.exe and read the list. The line lab_flag: FLAG{static_strings_revealed} is in the output.',
      flag: 'FLAG{static_strings_revealed}'
    },
    {
      id: 'static_header', level: 13, os: 'linux', points: 15,
      title: 'Read the PE header with a hex dump',
      desc: 'Every PE file starts with an MZ header. The e_lfanew field at offset 0x3c points to the PE header. Dump the bytes and follow the pointer.',
      hint: 'xxd -l 64 shows the first 64 bytes. Offset 0x3c holds the PE header address. Then xxd -s 0x80 -l 16.',
      solution: 'Run xxd -l 64 ~/samples/crackme.exe. Offset 0x3c holds 0x80. Run xxd -s 0x80 -l 16 and read the marker in the ASCII column.',
      flag: 'FLAG{static_pe_header}'
    },
    {
      id: 'static_calls', level: 13, os: 'linux', points: 15,
      title: 'Map the entry point calls with objdump',
      desc: 'The entry point is where execution starts. Disassemble the sample and see which functions it calls first.',
      hint: 'objdump -d ~/samples/crackme.exe, then find the _start function. Read its call instructions and the comment after them.',
      solution: 'Run objdump -d ~/samples/crackme.exe. In _start you see call instructions to check_license and puts. The comment after them holds the flag.',
      flag: 'FLAG{static_calls_mapped}'
    },
    {
      id: 'static_control', level: 13, os: 'linux', points: 20,
      title: 'Follow the control flow in check_license',
      desc: 'check_license compares a value with 0x1337 and jumps depending on the result. Work out which branch grants access.',
      hint: 'In check_license, find cmp eax,0x1337 and the jne after it. The comment directly after the jne has the flag.',
      solution: 'Run objdump -d ~/samples/crackme.exe and find check_license. After cmp eax,0x1337 and jne, the lab marker line gives FLAG{static_control_flow}.',
      flag: 'FLAG{static_control_flow}'
    },

    // Level 14 - Ghidra (help text: AdvStaticAna3). Needs Ghidra from the Software Center.
    {
      id: 'ghidra_install', level: 14, os: 'linux', points: 10,
      title: 'Install Ghidra from the Software Center',
      desc: 'Ghidra is a free reverse engineering tool. Install it from the Software Center app store.',
      hint: 'Open Software Center from the start menu, find the Ghidra card and press Install.',
      solution: 'Open Software Center, press Install on the Ghidra card and wait for the progress bar. The install report shows the flag.',
      flag: 'FLAG{ghidra_installed}'
    },
    {
      id: 'ghidra_project', level: 14, os: 'linux', points: 10,
      title: 'Create a Non-Shared project',
      desc: 'Ghidra works inside projects. Create a Non-Shared project, which keeps your analysis private to you.',
      hint: 'In the Project Manager press New Project, choose Non-Shared Project, name it and press OK.',
      solution: 'Open Ghidra, click New Project, select Non-Shared Project, name it lab1 and press OK. The project confirmation shows the flag.',
      flag: 'FLAG{ghidra_project_created}'
    },
    {
      id: 'ghidra_import', level: 14, os: 'linux', points: 10,
      title: 'Import HelloWorld.exe from the Desktop',
      desc: 'Import the program you want to analyse into the project. The sample is on the Desktop.',
      hint: 'In the project use File > Import File and pick HelloWorld.exe from the Desktop folder.',
      solution: 'In the open project choose File > Import File, select ~/Desktop/HelloWorld.exe and click Import. The import summary shows the flag.',
      flag: 'FLAG{ghidra_imported}'
    },
    {
      id: 'ghidra_analysis', level: 14, os: 'linux', points: 15,
      title: 'Analyse the program and wait for 100%',
      desc: 'Ghidra must analyse the binary before code and strings are useful. Accept the analysis and wait until the progress bar finishes.',
      hint: 'Double-click HelloWorld.exe, answer Yes to analyse, keep the default options and press Analyze.',
      solution: 'Double-click HelloWorld.exe, click Yes, keep the analysis options and press Analyze. When the bar reaches 100% the flag appears in the status bar.',
      flag: 'FLAG{ghidra_analysis_done}'
    },
    {
      id: 'ghidra_strings', level: 14, os: 'linux', points: 15,
      title: 'Search the program for strings',
      desc: 'Strings reveal a lot about what a program does. Use the strings search and look for a hidden entry.',
      hint: 'In the Code Browser open Search > For Strings and click Search. Read every row in the table.',
      solution: 'Open Search > For Strings and click Search. The row at 0x00402080 holds FLAG{ghidra_hidden_string}.',
      flag: 'FLAG{ghidra_hidden_string}'
    },
    {
      id: 'ghidra_text', level: 14, os: 'linux', points: 20,
      title: 'Find the MessageBoxA call in .text',
      desc: 'Open the .text section in the Program Trees and scroll the disassembly until you reach the call that shows the Hello World box.',
      hint: 'Double-click .text in Program Trees. Scroll to the function that pushes "Hello World" and calls MessageBoxA.',
      solution: 'Double-click .text, scroll to _main at 0x00401080. The CALL dword ptr [MessageBoxA] line carries the comment with the flag.',
      flag: 'FLAG{ghidra_messagebox_call}'
    },
    {
      id: 'ghidra_main', level: 14, os: 'linux', points: 25,
      title: 'Find main() with the Symbol Tree filter',
      desc: 'Ghidra lands on the entry point, not main(). Filter the Functions in the Symbol Tree, open _main and read its decompiled C.',
      hint: 'In Symbol Tree type main in the filter box, double-click _main and read the Decompile pane.',
      solution: 'Type main in the Symbol Tree filter, double-click _main. The Decompile pane shows a comment with FLAG{ghidra_main_found}.',
      flag: 'FLAG{ghidra_main_found}'
    }
  ];

  // Hacks (commands) unlock when lifetime points reach the threshold.
  HH.HACKS = [
    { cmd: 'scan', name: 'Network scanner', points: 0 },
    { cmd: 'crack', name: 'Hash cracker', points: 50 },
    { cmd: 'exploit', name: 'Exploit kit', points: 100 },
    { cmd: 'clean', name: 'Log cleaner', points: 150 }
  ];

  // Short help shown in notifications and in `help <command>`.
  HH.COMMAND_HELP = {
    ls: { what: 'Lists files. Hidden files need -a.', usage: 'ls [-a] [path]' },
    cd: { what: 'Changes folder.', usage: 'cd <path>' },
    cat: { what: 'Prints a file.', usage: 'cat <file>' },
    base64: { what: 'Encodes or decodes a file.', usage: 'base64 [-d] <file>' },
    mount: { what: 'Attaches a disk to a folder so you can read its files.', usage: 'mount /dev/sda2 /mnt/win' },
    cp: { what: 'Copies a file. Overwrites the destination.', usage: 'cp <source> <destination>' },
    lsblk: { what: 'Lists disks and partitions with their labels.', usage: 'lsblk' },
    wget: { what: 'Downloads a file from a URL into the current folder.', usage: 'wget <url>' },
    sha256sum: { what: 'Prints a SHA-256 checksum, or checks files against a checksum list.', usage: 'sha256sum <file>  |  sha256sum -c <list>' },
    dd: { what: 'Copies raw data from one file or device to another. Writing to a disk erases it.', usage: 'dd if=<file> of=<device> bs=4M' },
    iwconfig: { what: 'Shows the wireless interfaces and their mode.', usage: 'iwconfig' },
    'airmon-ng': { what: 'Switches a wireless card into monitor mode.', usage: 'airmon-ng start wlan0' },
    'airodump-ng': { what: 'Lists nearby access points, or captures traffic on one channel.', usage: 'airodump-ng wlan0mon  |  airodump-ng -c 6 --bssid <BSSID> -w capture wlan0mon' },
    'aireplay-ng': { what: 'Sends deauthentication frames to kick a client off, which forces a new handshake.', usage: 'aireplay-ng -0 5 -a <BSSID> wlan0mon' },
    'aircrack-ng': { what: 'Tests wordlist entries against a captured handshake.', usage: 'aircrack-ng -w <wordlist> <capture.cap>' },
    hcxdumptool: { what: 'Captures PMKIDs from nearby access points.', usage: 'hcxdumptool -i wlan0mon -o pmkid.pcap' },
    hcxpcaptool: { what: 'Extracts PMKID hashes from a capture file.', usage: 'hcxpcaptool -z pmkid.hash pmkid.pcap' },
    hashcat: { what: 'Cracks hashes with a wordlist. Mode 16800 is WPA PMKID.', usage: 'hashcat -m 16800 <hashes> <wordlist>' },
    scan: { what: 'Scans the lab subnet for hosts.', usage: 'scan' },
    crack: { what: 'Cracks the admin hash from the target.', usage: 'crack' },
    exploit: { what: 'Runs an exploit against a scanned host.', usage: 'exploit <ip>' },
    clean: { what: 'Removes logs left by an exploit.', usage: 'clean' },
    submit: { what: 'Submits a flag you found. Correct flags give points.', usage: 'submit FLAG{...}' },
    hint: { what: 'Shows the hint for the next task.', usage: 'hint [task number]' },
    man: { what: 'Reads a manual page. man -k <word> searches the manual index for pages that mention a word.', usage: 'man <command>  |  man -k <word>' },
    browser: { what: 'Opens GChromo at a website address.', usage: 'browser <address>   e.g. browser chodan.website' },
    find: { what: 'Searches a folder tree for files whose name matches. Prints the full path of each match.', usage: 'find <folder> -name <pattern>   e.g. find ~ -name "*.txt"' },
    df: { what: 'Shows disk space for each mounted file system. -h prints sizes in human-readable units.', usage: 'df -h' },
    file: { what: 'Identifies the type of a file from its contents.', usage: 'file <path>' },
    strings: { what: 'Prints the printable text found inside a binary, without running it.', usage: 'strings <file>' },
    xxd: { what: 'Makes a hex dump of a file. -l sets how many bytes to show, -s sets the start offset.', usage: 'xxd [-s offset] [-l length] <file>' },
    objdump: { what: 'Disassembles a binary into assembly instructions. -d disassembles code sections.', usage: 'objdump -d <file>' },
    ghidra: { what: 'Starts Ghidra, the reverse engineering tool. Install it from Software Center first.', usage: 'ghidra' }
  };

  HH.TOTAL_POINTS = HH.TASKS.reduce((sum, t) => sum + t.points, 0);

  // Devices that can appear in the boot order. 'usbarch' and 'arch' are only bootable after install / write.
  HH.DEFAULT_ORDER = ['linux', 'windows', 'usb', 'usbarch', 'arch'];

  function freshState() {
    return {
      points: 0,
      coins: 0,
      solved: [],
      bought: {},                 // { taskId: { hint: true, solution: true } }
      scanned: false,
      exploited: false,
      bios: {
        unlocked: false,
        secureBootOff: false,
        bootOrder: HH.DEFAULT_ORDER.slice()
      },
      winMounted: false,
      sethcReplaced: false,
      winPassword: HH.DEFAULT_WIN_PASSWORD,
      // Arch install
      archIsoDownloaded: false,
      archIsoVerified: false,
      archUsbWritten: false,
      archLabel: false,
      archPart: false,
      archFormatted: false,
      archMounted: false,
      archBase: false,
      archFstab: false,
      archUser: null,
      archPass: null,
      archInstalled: false,
      // Wi-Fi
      wifiMonitor: false,
      wifiDeauthed: false,
      wifiHandshake: false,
      wifiPmkid: false,
      // Software Center installs (Ghidra and extra apps)
      apps: { ghidra: false, hexwise: false, packetpeek: false },
      // Ghidra progress (project, import, analysis)
      ghidra: { project: false, projectName: null, imported: false, analyzed: false }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(HH.SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const base = freshState();
        const merged = Object.assign(base, saved);
        merged.bios = Object.assign(base.bios, saved.bios || {});
        // Make sure saves from older versions know about every boot device.
        HH.DEFAULT_ORDER.forEach(d => { if (!merged.bios.bootOrder.includes(d)) merged.bios.bootOrder.push(d); });
        return merged;
      }
    } catch (e) { /* storage unavailable: play without saving */ }
    return freshState();
  }

  function save() {
    try { localStorage.setItem(HH.SAVE_KEY, JSON.stringify(HH.state)); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('hh:state'));
  }

  HH.state = load();
  HH.save = save;

  // Things that only last for this page visit (phone SMS inbox, login codes).
  HH.session = { sms: [], pendingOtp: null };

  HH.reset = function () {
    HH.state = freshState();
    save();
  };

  HH.taskById = id => HH.TASKS.find(t => t.id === id) || null;
  HH.isSolved = id => HH.state.solved.includes(id);
  HH.tasksFor = os => HH.TASKS.filter(t => t.os === os);
  HH.hackFor = cmd => HH.HACKS.find(h => h.cmd === cmd) || null;
  HH.hackUnlocked = cmd => {
    const h = HH.hackFor(cmd);
    return !!h && HH.state.points >= h.points;
  };
  HH.nextHack = () => HH.HACKS.find(h => HH.state.points < h.points) || null;
  HH.nextObjective = os => HH.tasksFor(os).find(t => !HH.isSolved(t.id)) || null;

  HH.submitFlag = function (input) {
    const flag = String(input || '').trim();
    const task = HH.TASKS.find(t => t.flag === flag);
    if (!task) return { ok: false, reason: 'wrong' };
    if (HH.isSolved(task.id)) return { ok: false, reason: 'dupe', task };

    const before = HH.HACKS.filter(h => HH.hackUnlocked(h.cmd)).map(h => h.cmd);
    HH.state.solved.push(task.id);
    HH.state.points += task.points;
    HH.state.coins += task.points;
    save();
    const unlocked = HH.HACKS.filter(h => HH.hackUnlocked(h.cmd) && !before.includes(h.cmd));
    const result = { ok: true, task, points: HH.state.points, coins: HH.state.coins, unlocked };
    if (HH.onSolved) HH.onSolved(result);
    return result;
  };

  // Coin shop used by the Connect app.
  HH.buy = function (taskId, kind) {
    const task = HH.taskById(taskId);
    if (!task) return { ok: false, reason: 'unknown' };
    const cost = kind === 'hint' ? HH.HINT_COST : HH.SOLUTION_COST;
    const bought = HH.state.bought[taskId] || {};
    if (bought[kind]) return { ok: true, already: true };
    if (HH.state.coins < cost) return { ok: false, reason: 'coins', cost };
    HH.state.coins -= cost;
    bought[kind] = true;
    HH.state.bought[taskId] = bought;
    save();
    return { ok: true, cost };
  };

  HH.markScanned = function () {
    HH.state.scanned = true;
    save();
  };

  HH.markExploited = function () {
    HH.state.exploited = true;
    save();
  };
})();
