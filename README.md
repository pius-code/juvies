# Juvies — Build & Host Your Own "Netflix" (Web + Samsung Smart TV)

A lightweight, self-hosted personal media streaming platform built with **FastAPI**, **Next.js**, and a **standalone Samsung Smart TV (Tizen `.wgt`) app** that you can control with your TV remote.

> **Educational Use Only:** This project is built strictly for **educational and personal learning purposes**—demonstrating how video streaming APIs, web frontends, and Samsung Tizen Smart TV apps work together. It is intended **only** for personal recordings, home videos, and media you own or have the legal right to stream. Do not use this project to host or distribute copyrighted content.

---

## What's Inside

- **`backend/` (FastAPI + SQLite + Telegram)** — Indexes your personal videos, fetches metadata/thumbnails, and streams video over HTTP with range-request support (instant seeking).
- **`frontend/` (Next.js + React + Tailwind CSS)** — Clean web app for laptops, tablets, and phones (also supports `?tv=1` keyboard/D-pad testing).
- **`tizen/` (Standalone Samsung Smart TV App)** — Ultra-lightweight (~15 KB) native Tizen Web App (`.wgt`) built with zero-framework ES5 JS + standard CSS so it runs smoothly even on older Samsung Smart TVs with full D-pad & remote media-key support.

---

## Quick Start

### 1. Clone the Repo
```bash
git clone https://github.com/pius-code/juvies.git
cd juvies
```

### 2. Set Up & Run the Backend
Make sure you have Python 3.11+ and [`uv`](https://docs.astral.sh/uv/) installed.

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in your Telegram credentials:
- `TELEGRAM_API_ID` & `TELEGRAM_API_HASH` — from [my.telegram.org](https://my.telegram.org) (*API development tools*)
- `TELEGRAM_BOT_TOKEN` — from `@BotFather` on Telegram

Start the backend:
```bash
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Verify it's live at `http://localhost:8000/health` → `{"status": "ok"}`.

---

### 3. Run the Web Frontend (Optional)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000` in your browser (add `?tv=1` to preview D-pad navigation with your keyboard arrow keys).

---

### 4. Install the Standalone App on Your Samsung Smart TV (`.wgt`)

You don't need the Next.js frontend running for the TV app—the `tizen/` app installs directly onto your Samsung TV and talks straight to your backend.

1. **Point the TV app to your backend:**
   Open `tizen/app.js` and set `API_BASE` at the top to your PC's local IP or your VPS URL:
   ```js
   var API_BASE = "http://YOUR_SERVER_IP:8000";
   ```

2. **Turn on Developer Mode on your Samsung TV:**
   - Connect your TV and PC to the same Wi-Fi network.
   - Open the **Apps** screen on your TV and type **`12345`** on your remote.
   - Toggle **Developer Mode → ON**, enter your PC's IP address, and click **OK**.
   - **Cold reboot the TV** (hold the Power button on the remote for ~5 seconds until the Samsung logo appears, or unplug for 10 seconds).

3. **Build & Sideload using VS Code:**
   - Install the **TizenTV** extension in VS Code.
   - Open **Device Manager** → add your TV's IP (port `26101`) → click **Connect**.
   - Open **Certificate Manager** → create a free **Samsung TV** certificate (it auto-detects your TV's DUID).
   - Select the `tizen/` project and click **Build Project** → **Run Project**.

Juvies is now installed in your TV's **Apps** menu with full remote control support:
- **Arrow keys (D-pad):** Browse rows and titles
- **OK / Enter:** Open details or Play/Pause
- **Left / Right (while playing):** Skip ±15 seconds
- **Back:** Close player / go back / exit

---

### 5. Host the Backend 24/7 on a VPS (Optional)
Want your TV app to work even when your laptop is off? Deploy `backend/` to any small Ubuntu VPS (1 GB RAM is plenty) and run it with `systemd`:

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
```

Update `API_BASE` in `tizen/app.js` to `http://YOUR_VPS_IP:8000`, rebuild once, and your TV app is completely standalone!

---

## License & Disclaimer
Released for **educational purposes only**. The author does not host, provide, or endorse any copyrighted media. Users are solely responsible for ensuring they have the rights to any content they index or stream.
