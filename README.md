# Identity Sweeper Chrome Extension

This is a Chrome Extension for switching User-Agents, Proxies, and Spoofing Fingerprints to enhance anonymity.

## Features
- **User Agent Switcher**: Spoof user agent strings (Chrome, Firefox, etc.).
- **Proxy Manager**: Configure HTTP/SOCKS proxies with authentication.
- **Auto-Rotate Proxy**: Automatically fetch and rotate proxies from a public list every 5 minutes.
- **Fingerprint Spoofing**: Add noise to Canvas and WebGL fingerprints.
- **Advanced Anonymity**: 
  - WebRTC Leak Protection.
  - Timezone Spoofing (UTC).
  - Geolocation Spoofing (New York).

## Installation
1. Clone this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Enable "Developer mode".
4. Click "Load unpacked" and select the `identity-sweeper` folder.
5. **Important**: Enable "Allow in Incognito" for full protection.

## Usage
- Click the extension icon to open the popup.
- Configure your settings and click "Save & Apply".
- Use "Rotate Now" if the current proxy is dead.

## Deployment
This project is connected to `https://github.com/nicemare/switcher.git`.
To push updates:
```bash
git add .
git commit -m "Update message"
git push
```
