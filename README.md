<div align="center">

![Juvies Smart TV Banner](assets/banner.jpg)

# Juvies — Host Your Own "Netflix(ish)" on a Samsung Smart TV

** A standalone Samsung Smart TV app controlled with your TV remote.**

[![Status](https://img.shields.io/badge/Status-Active-22c55e?style=for-the-badge)](https://github.com/pius-code/juvies)
[![Purpose](https://img.shields.io/badge/Purpose-Educational%20Only-f44708?style=for-the-badge)](#-educational-use-only)
[![Platform](https://img.shields.io/badge/Samsung%20TV-Tizen%20OS-1428A0?style=for-the-badge&logo=samsung&logoColor=white)](#step-3-installing-the-app-on-your-samsung-smart-tv)
[![Backend](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](#step-2-set-up--start-the-backend)
[![Web](https://img.shields.io/badge/Web%20(Optional)-Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](#step-5-optional-run-the-web-app-for-laptops--phones)

<br/>

[![Tech Stack](https://skillicons.dev/icons?i=python,fastapi,sqlite,js,html,css,nextjs,react,tailwind,ts,vscode,linux)](https://skillicons.dev)

</div>

---

> ### Educational Use Only
> This project is released strictly for **educational and personal learning purposes**—to show how video streaming backends and Samsung Smart TV (Tizen) apps work together. It is intended **only** for home videos, personal recordings, and media you own or have permission to stream. Do not use this project to host or distribute copyrighted content.

---

## How It Works (Big Picture)

For this to work, you need **two things**—and this repo gives you both:

1. **`backend/` (FastAPI + SQLite + Telegram)** — Adds videos you send to your Telegram bot straight to your streaming platform. **Just forward any video—you don't even have to download it**, the server streams it directly!
2. **`tizen/` (Standalone Samsung Smart TV App)** — A tiny (~15 KB), fast TV app that you install directly onto your Samsung TV and control with your remote.

*(There's also an optional **`frontend/`** Next.js web app if you want to watch in a laptop or phone browser, but you **don't** need it for the TV app!)*

> **Which TVs does this work on?**
> The `tizen/` app installs natively on **Samsung Smart TVs (Tizen OS)**. Other TV brands use different app formats (Android TV / Google TV uses `.apk`, LG uses webOS `.ipk`), though you can still use the optional `frontend/` web app in any TV browser.

---

## Step 1: Clone the Repo

```bash
git clone https://github.com/pius-code/juvies.git
cd juvies
```

---

## Step 2: Set Up & Start the Backend

Make sure you have **Python 3.11+** and [`uv`](https://docs.astral.sh/uv/) installed.

### 2.1 Create your `.env` file
```bash
cd backend
cp .env.example .env
```

### 2.2 Get your Telegram Bot Token (via `@BotFather`)
1. Open Telegram and search for **`@BotFather`** (look for the official blue verified checkmark).
2. Send `/newbot`.
3. Give your bot a display name (e.g. `My Juvies Bot`).
4. Choose a username ending in `bot` that isn't already taken (e.g. `my_juvies_tv_bot`).
5. Once accepted, `@BotFather` will send you an **HTTP API token**—copy it and paste it into `backend/.env` as `TELEGRAM_BOT_TOKEN`.

### 2.3 Get your Telegram API ID, Hash & User ID
1. Go to [my.telegram.org](https://my.telegram.org) and sign in with your Telegram phone number.
2. Click **API development tools** and create a new app (any title/short name works).
3. Copy your **`App api_id`** and **`App api_hash`** into `backend/.env` as `TELEGRAM_API_ID` and `TELEGRAM_API_HASH`.
4. **Allow your Telegram account to upload:** Message **`@userinfobot`** on Telegram to get your numeric User ID (e.g. `123456789`), and paste it into `backend/.env` so your bot knows to accept videos from you:
   ```env
   ALLOWED_UPLOADER_IDS=[123456789]
   ```
5. **(Optional) Official Posters & Metadata:** Grab a free **API Key (v3 auth)** from [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) and paste it into `TMDB_API_KEY=` in `backend/.env` so Juvies automatically pulls HD posters, backdrops, genres, and descriptions.

### 2.4 Start the Backend Server
Run this from the `backend/` folder (`--host 0.0.0.0` lets your TV reach your laptop over Wi-Fi):

```bash
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Verify it's running by opening `http://localhost:8000/health` in your browser—you should see:
```json
{"status": "ok"}
```

### 2.5 Test It Out! (The Fun Part)
Open your new bot in Telegram and **forward a movie/video or movie to it** *(you don't even have to download it!)*.
Your bot will reply confirming it has been **added/indexed**—and it is now instantly ready to stream!

---

## Step 3: Installing the App on Your Samsung Smart TV

### 3.1 Put Your Laptop and Samsung TV on the Same Wi-Fi
Both devices need to be on the **same network** to install the app.
- *(Hotspot tip: If you're using a phone hotspot and your Samsung TV won't connect with a password, change your phone's hotspot security from **WPA3** to **WPA2-Personal**.)*
- **Find your laptop's local IP:**
  - Linux: `hostname -I`
  - macOS: `ipconfig getifaddr en0`
  - Windows: `ipconfig` (look for `IPv4 Address`)
  - Example: `192.168.1.42`
- **Find your Samsung TV's IP:**
  - On the TV: **Settings → General → Network → Network Status → IP Settings** (e.g. `192.168.1.99`).

### 3.2 Turn On Developer Mode on Your Samsung TV
1. On your TV, open the **Apps** screen.
2. On your remote, type **`12345`** (if your remote has no number buttons, press `123` first).
3. Toggle **Developer Mode → ON**.
4. Enter your **laptop's IP address** (from Step 3.1) and click **OK**.
5. **Do a FULL cold reboot of the TV** *(a normal power-button press only puts the TV into standby and won't open the dev port!)*:
   - **Hold the Power button** on your remote for ~5 seconds until the TV restarts with the Samsung logo, **or unplug the TV for 10 seconds** and plug it back in.
6. Go back to **Apps**—you should see **"Developer Mode"** in red at the top.

### 3.3 Point the TV App to Your Backend
Open `tizen/app.js` and change `API_BASE` on line 5 to your **laptop's IP** (or your VPS IP):

```js
var API_BASE = "http://192.168.1.42:8000";
```

### 3.4 Build & Install Using VS Code
1. Open this repo in **VS Code** and install the **TizenTV** extension.
2. Click the **Tizen** icon in the left sidebar.
3. **Connect your TV:**
   - Under *Baseline Tools*, click **Device Manager** → **Connect a Remote Device** → **+ Add Devices**.
   - Enter a name (e.g. `Samsung TV`), your **TV's IP**, and port **`26101`** → click **Connect**.
   - Select your TV so **Active Targets → Device** shows it.
4. **Create a free Samsung Certificate** *(required to sideload onto any Samsung TV)*:
   - Under *Baseline Tools*, click **Certificate Manager** → **+ Create a new Certificate**.
   - Choose **Samsung** → **TV** → sign in with a free Samsung account (it auto-fills your TV's DUID).
   - Select the certificate so **Active Targets → Certificate** shows it.
5. **Install & Launch:**
   - Confirm **Active Targets → Project** is `tizen`.
   - Under *Actions*, click **Build Project**, then **Run Project**.

**Boom!** Juvies launches fullscreen on your TV and stays permanently installed in your TV's **Apps** menu.

#### Remote Controls
| Button | Action |
| :--- | :--- |
| **D-Pad (Arrows)** | Browse rows, titles, and episodes |
| **OK / Enter** | Open details or Play / Pause |
| **Left / Right** *(while watching)* | Skip ±15 seconds |
| **Play / Pause / FF / RW** | Native TV remote playback controls |
| **Back** | Close player / go back / exit app |

---

## Step 4 (Optional): Host the Backend 24/7 on a VPS

Want your TV app to work even when your laptop is shut off? Copy `backend/` to any small Ubuntu VPS (1 GB RAM is plenty), run `uv sync`, and set up a `systemd` service:

```ini
# /etc/systemd/system/juvies-backend.service
[Unit]
Description=Juvies FastAPI Backend
After=network.target

[Service]
Type=simple
User=YOUR_USER
WorkingDirectory=/home/YOUR_USER/juvies/backend
ExecStart=/home/YOUR_USER/.local/bin/uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now juvies-backend.service
sudo ufw allow 8000/tcp
```

Then update `API_BASE` in `tizen/app.js` to `http://YOUR_VPS_IP:8000`, click **Build Project → Run Project** once more, and your Samsung TV app is 100% standalone!

---

## Step 5 (Optional): Run the Web App for Laptops & Phones

If you also want to stream in a regular web browser:
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000` (or `http://localhost:3000/?tv=1` to preview D-pad navigation with your keyboard).

---

## AI Coding Agent Prompt (Copy & Paste)

Want your AI coding assistant (**Antigravity, Claude Code, Cursor, Codex, Windsurf**, etc.) to walk you through the entire setup automatically? Copy and paste this prompt—it explicitly stops and asks you whenever human input is required instead of guessing:

```text
Help me set up and run Juvies (https://github.com/pius-code/juvies) — a self-hosted streaming backend + standalone Samsung Smart TV (Tizen) app — from start to finish.

STRICT RULES FOR YOU (THE AI AGENT):
- NEVER assume, invent, or guess any personal credentials, API keys, Telegram IDs, IP addresses, or passwords.
- Whenever a step requires human input or action (creating a Telegram bot, getting API keys, finding a TV IP, pressing remote buttons, signing into a Samsung account), STOP and ask me clearly with step-by-step instructions before continuing.
- Verify each step works before moving to the next one.

WALK ME THROUGH THESE STEPS IN ORDER:
1. Check prerequisites on my machine (git, python3 >= 3.11, uv, and optionally node/npm). Help me install any missing tool.
2. Clone https://github.com/pius-code/juvies and cd into it.
3. Backend setup (backend/):
   - Copy backend/.env.example to backend/.env.
   - Ask ME to provide:
     a) TELEGRAM_BOT_TOKEN (walk me through messaging @BotFather -> /newbot -> choosing a name & username ending in "bot").
     b) TELEGRAM_API_ID and TELEGRAM_API_HASH (from https://my.telegram.org -> API development tools).
     c) My numeric Telegram User ID for ALLOWED_UPLOADER_IDS (walk me through messaging @userinfobot).
     d) Optional TMDB_API_KEY (from https://www.themoviedb.org/settings/api for HD posters & descriptions).
   - Write those values into backend/.env and start the FastAPI server with:
     uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
   - Verify http://localhost:8000/health returns {"status":"ok"}.
   - Ask me to forward a personal video to my new Telegram bot to confirm the bot replies and adds it to the library.
4. Samsung Smart TV app setup (tizen/):
   - Find my computer's local LAN IP address and ask me to confirm my Samsung TV is on the same Wi-Fi (mention the WPA2-Personal hotspot tip if needed).
   - Ask me for my Samsung TV's IP address (Settings -> General -> Network -> Network Status -> IP Settings).
   - Walk me through enabling Developer Mode on my Samsung TV:
     Apps -> type 12345 on remote -> Developer Mode ON -> enter my computer's IP -> OK -> FULL cold reboot (hold Power button 5+ seconds until Samsung logo appears, or unplug for 10 seconds).
   - Update API_BASE in tizen/app.js to my computer's LAN IP (or my VPS IP if I want 24/7 hosting).
   - Walk me through installing the TizenTV extension in VS Code, connecting to my TV on port 26101 in Device Manager, creating a free Samsung TV certificate in Certificate Manager (signing in myself), and clicking Build Project -> Run Project on the tizen/ folder.
5. Optional: Ask if I also want to deploy backend/ to a 24/7 Ubuntu VPS with systemd, or run the optional Next.js web app (frontend/).

At the end, remind me to:
- Star the repo (https://github.com/pius-code/juvies) and follow @pius-code on GitHub (https://github.com/pius-code) to support the project!
- Open an Issue or Pull Request on GitHub if I hit any bugs or want to contribute improvements (like LG webOS or Android TV support).
```

---

## Contributing & Support

If this project helped you build your own Smart TV app:
- **Star this repo** and **follow [@pius-code](https://github.com/pius-code)** on GitHub!
- Hit a bug or want to add support for another TV platform (LG webOS, Android TV)? **Open an Issue or raise a Pull Request!**

---

## Disclaimer
This project is provided strictly for **educational purposes**. The author does not host, provide, or endorse any copyrighted content. You are solely responsible for ensuring you have the legal right to store and stream any media you use with this software.
