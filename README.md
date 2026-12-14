# HackHub

A browser-based hacking game. You power on a firmware (BIOS) screen, choose which system to boot, and work through three levels:

1. **BIOS hacking:** get into the firmware setup, switch off Secure Boot, and boot an unsigned recovery stick.
2. **HackHub Linux lab:** log in with `gada.priyank` / `access`, scan the lab network, crack the admin hash and gain root.
3. **Cracking the NovaWin 11 password:** plant a Sticky Keys hook from Linux, get a SYSTEM prompt at the Windows-style lock screen, and reset the admin password.

Each task earns **points** (they unlock hacks and never go down) and **coins** (spent on hints and solutions in the Connect app). Nothing needs to be installed to play.

- **Platforms:** Windows, macOS, Linux (anything with a modern web browser)

---

## 1. Folder contents

```
hackhub-game/
├── index.html         Game entry page (open this)
├── README.md          This file
├── .gitignore         Files git should ignore
├── css/
│   └── style.css      Look and layout
└── js/
    ├── state.js       Levels, tasks, hacks, points, coins, saving
    ├── filesystem.js  Virtual file system (incl. the NovaWin 11 disk)
    ├── terminal.js    Terminal and all Linux commands
    ├── notify.js      Top-right notifications
    ├── bios.js        POST screen, F12 boot menu, BIOS Setup, USB recovery
    ├── windows.js     NovaWin 11: splash, lock screen, Sticky Keys, SYSTEM prompt
    ├── connect.js     "Connect @gada.priyank" guide book and solutions shop
    ├── desktop.js     HackHub Linux desktop, windows, icons, taskbar
    ├── boot.js        Text screens and the Linux kernel log and login
    └── main.js        Startup flow: POST -> setup or boot menu -> chosen OS
```

---

## 2. Install Git (optional)

You only need Git if you want to download the project with `git clone` or keep it under version control. If you just want to play, skip this section and use the ZIP download in step 3.

Check whether Git is already installed by running:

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

Verify with `git --version`.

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

Verify with `git --version`.

### First-time Git setup (all systems)

Tell Git who you are, once per computer:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

---

## 3. Get the project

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
git commit -m "Initial HackHub game"
```

To share it on GitHub, create an empty repository there, then run:

```bash
git branch -M main
git remote add origin https://github.com/<your-account>/hackhub-game.git
git push -u origin main
```

---

## 4. Play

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

## 5. Controls

| Action | Input |
| --- | --- |
| Open BIOS Setup at power-on | `DEL` or `F2` |
| Open the boot menu (choose Linux, Windows or USB) | `F12` |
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

## 6. Levels, points and coins

- **Points** are your lifetime score. They never go down. They unlock hacks: `crack` at 50, `exploit` at 100, `clean` at 150.
- **Coins** are your spendable wallet. You earn one coin per point from each solved task. Spend them in the **Connect @gada.priyank** app on hints (5 coins) or full solutions (15 coins).
- **Flags** look like `FLAG{...}`. Submit them with `submit FLAG{...}` in the terminal, or in the Tasks window.
- Notifications appear top-right when you start an objective, solve a task, unlock a hack, or first use a command. They explain what you did and how the command works.

## 7. Progress and saving

- Progress is saved in your browser (localStorage). It stays after you close the page.
- Progress is per browser and per computer. A different browser starts from zero.
- To start over, type `reset --confirm` in the Linux Terminal.
- The game is fully offline. No account, internet connection or server is needed.

---

## 8. Troubleshooting

- **Nothing happens when I double-click `index.html`:** use the local server option in section 4.
- **Keyboard input doesn't work:** click inside the Terminal window first.
- **Progress disappeared:** you probably opened the game in a different browser or in a private/incognito window. Private windows don't keep saved data after closing.
- **Setup password:** the board serial is shown on the POST screen. The task hint explains how the vendor default is built from it.
- **Sticky Keys does nothing:** the lock screen only opens a SYSTEM prompt after you replace the Sticky Keys program from HackHub Linux (`mount` and `cp`).
- **`git` is not recognized (Windows):** close and reopen your terminal after installing Git.
- **`python3` not found (Windows):** use `python` instead.
