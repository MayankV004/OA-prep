# BigO Focus Blocker (Chrome MV3 Companion Extension)

Pairs with BigO's `/focus` Shield settings to block distracting sites only while a focus block is actively running.

## Local Unpacked Install
1. Open `chrome://extensions` in Chrome or Brave.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `extensions/bigo-focus-blocker/`.
4. On BigO, open `/focus` → **Shield** → **Generate** a pairing token.
5. Open the extension popup, paste your BigO URL (`http://localhost:3000` or production domain) and pairing token, and click **Save & Sync**.

## Permissions Used
- `declarativeNetRequest`: redirects blocked domains to `blocked.html` while a focus session is active.
- `storage`: saves your pairing token and last synced block state locally.
- `alarms`: syncs session state from `/api/focus/extension/state` every 30 seconds.
