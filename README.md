# gada.priyank

A browser-based hacking game. You power on a firmware (BIOS) screen, choose which system to boot, and work through fourteen levels that use real-world security concepts: firmware attacks, Linux, Windows password recovery, a browser full of lab websites, CVE databases, manual pages, OS installation, Wi-Fi cracking, a phone with OTP codes and a two-factor authenticator, Linux command line basics, static analysis of a program, and reverse engineering with Ghidra.

Every site, company, host and CVE in the game is invented for the lab. Nothing is fetched from the internet and nothing needs to be installed.

- **Platforms:** Windows, macOS, Linux (anything with a modern web browser)

---

## 1. Levels

| # | Level | Points | What you do |
| --- | --- | --- | --- |
| 1 | BIOS hacking | 45 | Get into Setup with the vendor default password, switch off Secure Boot, boot an unsigned recovery stick. |
| 2 | Kali Linux lab | 190 | Read notes, decode a hidden config, scan the lab network, crack the admin hash, gain root, clear the logs. |
| 3 | Cracking the NovaWin 11 password | 85 | Plant a Sticky Keys hook from Linux, get a SYSTEM prompt at the lock screen, reset the admin password. |
| 4 | Chodan browser security | 75 | Search an internet scanner for Apache servers, read ports, capture a host record. |
| 5 | Total virus scan | 75 | Scan a URL, upload a file for a verdict, look up an IP address. |
| 6 | Vulnerability database | 75 | Look up a CVE, read its CVSS metrics, read its advisory and references. |
| 7 | Linux man pages | 75 | Read `man nc`, search with `man -k`, read `man ls` and related pages. |
| 8 | Mithub CVE searches | 75 | Search a code host for a CVE, read a proof-of-concept README, download `exploit.py`. |
| 9 | Install Arch Linux | 80 | Download and verify the Arch ISO, write it to a USB stick, install Arch to the target disk, boot it. |
| 10 | Wi-Fi password cracking | 65 | Enable monitor mode, find the lab access point, capture a handshake or PMKID, crack the key. |
| 11 | Phone, browser and accounts | 75 | Scan a QR code with the phone, search with Gugle, read HackDb, sign in to Gomale and Tweet with codes from your phone. |
| 12 | Linux command line basics | 85 | Use pwd, ls (with -a and -l), cd, cat and find. Read hidden files, collect a system report with whoami, uname -a, df -h and /etc/os-release, and finish the Day 1 mini challenge. Six tasks. |
| 13 | Advanced static analysis | 70 | Study a sample without running it: identify it with file, pull text with strings, read raw bytes with xxd, disassemble with objdump -d, and follow a comparison and jump in check_license. Five tasks. |
| 14 | Ghidra reverse engineering | 105 | Install Ghidra from the Software Center, create a Non-Shared project, import HelloWorld.exe, analyse it, search its strings, find the MessageBoxA call in .text, and find main() with the Symbol Tree filter. Seven tasks. |

**Total: 1175 points.** Each solved task gives points and the same number of coins.

---

## 2. Folder contents

```
hackhub-game/
├── index.html         Game entry page (open this)
├── README.md          This file
├── .gitignore         Files git should ignore
├── css/
│   └── style.css      Look and layout
└── js/
    ├── state.js       Levels, tasks, hacks, points, coins, saving
    ├── filesystem.js  Virtual file system (home folder, Downloads, NovaWin disk)
    ├── terminal.js    Terminal and the core Linux commands (help, ls, cd, cat, uname, ...)
    ├── cli.js         find, df, file, strings, xxd, objdump and ghidra commands
    ├── man.js         Manual pages for the man command
    ├── notify.js      Top-right notifications
    ├── totp.js        Time-based one-time codes (used by the authenticator and Tweet)
    ├── bios.js        POST screen, F12 boot menu, BIOS Setup, USB recovery
    ├── windows.js     NovaWin 11: splash, lock screen, Sticky Keys, SYSTEM prompt
    ├── arch.js        Arch Linux: live USB installer and installed system login
    ├── phone.js       Mango Phone: Messages, Scan, Authenticator, Settings
    ├── browser.js     GChromo browser: tabs, bookmarks, downloads, Gugle, Gomale, Tweet, MeTube, HackDb
    ├── sites.js       Chodan, TotalVirus, Vul-DB and Mithub
    ├── store.js       Software Center: installs Ghidra (and two extra apps)
    ├── ghidra.js      Ghidra mock: Project Manager, import, analysis, Code Browser, strings search
    ├── connect.js     "Connect @gada.priyank" guide book and solutions shop
    ├── desktop.js     Kali Linux desktop: top panel, windows, icons, Applications menu
    ├── boot.js        Text screens and the Linux kernel log and login
    └── main.js        Startup flow: POST -> setup or boot menu -> chosen OS
```

---

## 3. Install Git (optional)

You only need Git if you want to download the project with `git clone` or keep it under version control. If you just want to play, skip this section and use the ZIP download in step 4.

Check whether Git is already installed:

```
git --version
```

If you see a version number, you're done. Otherwise, install it for your system.

### Windows

Option A, with winget (Windows 10/11, open PowerShell or Terminal):

```powershell
winget install --id Git.Git -e --source winget
```

Option B, with the installer: download from https://git-scm.com/download/win, run it, and keep the default options. Then open a **new** terminal window and run `git --version`.

### macOS

Option A, Apple's command line tools (no Homebrew needed):

```bash
xcode-select --install
```

Option B, with Homebrew (if you have it):

```bash
brew install git
```

### Linux

Debian / Ubuntu / Linux Mint:

```bash
sudo apt update && sudo apt install -y git
```

Fedora / RHEL / CentOS Stream:

```bash
sudo dnf install -y git
```

Arch / Manjaro:

```bash
sudo pacman -S git
```

openSUSE:

```bash
sudo zypper install git
```

### First-time Git setup (all systems)

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

---

## 4. Get the project

**Option A: clone with Git** (replace the URL with your repository's URL):

```bash
git clone https://github.com/<your-account>/hackhub-game.git
cd hackhub-game
```

**Option B: download a ZIP** (no Git needed): unzip `hackhub-game.zip` and open the `hackhub-game` folder.

**Option C: start a new Git repository from this folder:**

```bash
cd hackhub-game
git init
git add .
git commit -m "Initial gada.priyank game"
```

---

## 5. Play

### Windows, macOS, Linux (simplest)

1. Open the `hackhub-game` folder.
2. Double-click `index.html`. It opens in your default browser.

If your browser blocks anything, use the local server option below.

### Local server option (all systems)

This runs the game from a tiny local web server. You need Python 3, which is included on most macOS and Linux systems. On Windows, install it from https://www.python.org/downloads/ or with `winget install Python.Python.3.12`.

```bash
cd hackhub-game
python3 -m http.server 8000
```

On Windows, use `python -m http.server 8000` instead. Then open **http://localhost:8000** in your browser. Press `Ctrl+C` in the terminal to stop the server.

### Supported browsers

Use the latest version of Chrome, Edge, Firefox or Safari.

---

## 6. Controls

| Action | Input |
| --- | --- |
| Open BIOS Setup at power-on | `DEL` or `F2` |
| Open the boot menu (choose Linux, Windows, USB or Arch) | `F12` |
| Save and exit BIOS Setup | `F10` |
| Leave BIOS Setup without saving | `Esc` |
| Move between Setup tabs / items | `←` `→` / `↑` `↓` |
| Reorder boot devices in Setup | `+` / `-` on the Boot tab |
| Skip the Linux kernel log animation | Any key or click |
| Type a command | Keyboard in the Terminal |
| Autocomplete a command or path | `Tab` |
| Previous / next command | `↑` / `↓` |
| Clear the terminal | `Ctrl+L` or `clear` |
| Open a desktop app | Double-click an icon (or press `Enter` on a selected icon) |
| Move a window | Drag its title bar |
| Minimize / close a window | `–` / `✕` in the title bar |
| Open the menu | Start button (bottom-left) |
| Log out | "Log out" button, or Start menu |

Open the **Tasks** app to see objectives, hints, and a box where you can submit flags. The Terminal command `help` lists every command.

---

## 7. GChromo browser

Open **GChromo** from the desktop icons or the Start menu. Inside the browser:

- **Address bar:** type a site name such as `chodan.website`, or search from a site's search box.
- **Tabs:** `+` opens a new tab, `×` on a tab closes it.
- **Bookmarks bar:** one-click links to every lab site.
- **Back, forward and reload** buttons work per tab.
- **Downloads:** files a site saves go to `~/Downloads`, and a bar under the page confirms it. You can read them in Files or with `ls ~/Downloads` in the terminal.

Lab sites:

| Site | Address | What it is |
| --- | --- | --- |
| Gugle | `gugle.lab` | Search engine |
| Gomale | `gomale.lab` | Mail, with a code sent to your phone |
| Tweet | `tweet.lab` | Social network, with password and authenticator code |
| MeTube | `metube.lab` | Video site |
| HackDb | `hackdb.lab` | Exploit database |
| Chodan | `chodan.website` | Internet scanner: search services, read ports and host records |
| TotalVirus | `totalvirus.website` | Scanner for URLs, files and IP addresses |
| Vul-DB | `vul-db.website` | CVE database with summary, CVSS and advisory tabs |
| Mithub | `mithub.website` | Code host with proof-of-concept repositories |

From the Linux terminal, `browser <address>` opens GChromo at a site, for example `browser chodan.website`.

---

## 8. Mango Phone

Open **Mango Phone** from the desktop or Start menu. It has four apps:

- **Messages:** verification codes arrive here.
- **Scan:** scan the GuestNet router code to find its Wi-Fi password.
- **Authenticator:** a six-digit code that changes every 30 seconds, for the Tweet account.
- **Settings:** basic phone information.

---

## 9. Commands

Type `help` in the Linux terminal for the full list. Some useful ones:

- `man <command>` reads a manual page. `man -k <word>` searches the manual index.
- `browser <address>` opens GChromo at an address.
- `submit FLAG{...}` submits a flag you found.
- `tasks` lists every objective with its status. `points` shows points, coins and the next hack.
- `hint [task number]` shows a hint.
- `help <command>` explains one command.

Hacks unlock with points: `scan` is free, `crack` unlocks at 50 points, `exploit` at 100, and `clean` at 150.

---

## 10. Levels, points and coins

- **Points** are your lifetime score. They never go down. They unlock hacks.
- **Coins** are your spendable wallet. You earn one coin per point from each solved task. Spend them in the **Connect @gada.priyank** app on hints (5 coins) or full solutions (15 coins).
- **Flags** look like `FLAG{...}`. Submit them with `submit FLAG{...}` in the terminal, or in the Tasks window.
- Notifications appear top-right when you start an objective, solve a task, unlock a hack, or first use a command. They explain what you did and how the command works.

---

## 11. Progress and saving

- Progress is saved in your browser (localStorage). It stays after you close the page.
- Progress is per browser and per computer. A different browser starts from zero.
- To start over, type `reset --confirm` in the Linux Terminal.
- Phone messages and login codes last only for the current page visit.
- The game is fully offline. No account, internet connection or server is needed.

---

## 12. Sources for the lab content

- **BIOS attacks:** the firmware level follows common firmware attack methods such as default passwords, Secure Boot bypass and unsigned boot images (see the overview at startupdefense.io, "BIOS attack").
- **Command line basics (level 12):** follows the Linux command line introduction in the lab help text: the terminal, pwd, ls, cd, cat, find, whoami, uname, df and os-release.
- **Static analysis (level 13):** follows the introduction to advanced static analysis of malware: static versus dynamic analysis, disassemblers, entry points, control flow and comparisons. The sample is a harmless lab file, and its disassembly is written for the game.
- **Ghidra (level 14):** Ghidra is a free, open-source reverse engineering tool. The Ghidra in this game is an in-game mock of its layout (Project Manager, Code Browser, Listing, Decompile, Symbol Tree, For Strings), built from the lab help text. It is not the real program, and its screens are not screenshots. Other tools named in the source notes are replaced by the lab’s own command names.
- **Wi-Fi cracking:** the Wi-Fi level follows the tools reference in the HackTricks pentesting Wi-Fi section (book.hacktricks.xyz, "Pentesting Wi-Fi"): airmon-ng, airodump-ng, aireplay-ng, aircrack-ng, hcxdumptool, hcxpcaptool and hashcat mode 16800.

---

## 13. Troubleshooting

- **Nothing happens when I double-click `index.html`:** use the local server option in section 5.
- **Keyboard input doesn't work:** click inside the Terminal window first.
- **Progress disappeared:** you probably opened the game in a different browser or in a private/incognito window. Private windows don't keep saved data after closing.
- **Setup password:** the board serial is shown on the POST screen. The task hint explains how the vendor default is built from it.
- **Sticky Keys does nothing:** the lock screen only opens a SYSTEM prompt after you replace the Sticky Keys program from the Linux terminal (`mount` and `cp`).
- **Arch boot entry missing:** it appears in the boot menu only after you install Arch with `bootctl install`.
- **Authenticator code rejected:** codes change every 30 seconds. Use the code that is shown when you log in, and check the time on your device.
- **Download did not appear:** check `ls ~/Downloads`. The download bar under the browser page shows where the file was saved.
- **Ghidra is missing from the Desktop:** open Software Center from the start menu, install Ghidra, then the Ghidra icon appears.
- **`ghidra: command not found`:** the terminal command works only after Ghidra is installed in Software Center.
- **Strings or listing are empty in Ghidra:** finish the analysis first (100%). Code and strings only show after analysis.
- **`git` is not recognized (Windows):** close and reopen your terminal after installing Git.
- **`python3` not found (Windows):** use `python` instead.
