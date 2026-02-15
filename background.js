
// Default settings
const DEFAULT_SETTINGS = {
    userAgent: 'default', // 'default' or custom string
    proxy: {
        enabled: false,
        host: '',
        port: '',
        scheme: 'http', // http, https, socks4, socks5
        username: '',
        password: ''
    },
    fingerprint: {
        canvas: false,
        webgl: false,
        audio: false,
        clientRects: false
    }
};

// Initialize settings on install
chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.get('settings', (data) => {
        if (!data.settings) {
            chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
        }
    });
});

// Listen for changes in storage/popup
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.settings) {
        const newSettings = changes.settings.newValue;
        applyProxySettings(newSettings.proxy);
        updateUserAgentRules(newSettings.userAgent);
    }
});

// Function to apply proxy settings
function applyProxySettings(proxyConfig) {
    if (!proxyConfig.enabled || !proxyConfig.host || !proxyConfig.port) {
        chrome.proxy.settings.clear({ scope: 'regular' });
        return;
    }

    const config = {
        mode: "fixed_servers",
        rules: {
            singleProxy: {
                scheme: proxyConfig.scheme,
                host: proxyConfig.host,
                port: parseInt(proxyConfig.port)
            },
            bypassList: ["localhost", "127.0.0.1"]
        }
    };

    chrome.proxy.settings.set(
        { value: config, scope: 'regular' },
        () => { }
    );
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "OPEN_VERIFICATION") {
        // Open 2ip.io in a new incognito window/tab
        chrome.windows.create({
            url: "https://2ip.io/",
            incognito: true,
            state: "maximized"
        });
    } else if (message.type === "ROTATE_PROXY") {
        fetchAndRotateProxy();
    }
});

// Function to update User-Agent via Declarative Net Request
function updateUserAgentRules(userAgent) {
    // ID for our rule
    const RULE_ID = 1;

    if (userAgent === 'default' || !userAgent) {
        chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: [RULE_ID],
            addRules: []
        });
        return;
    }

    chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [RULE_ID],
        addRules: [{
            id: RULE_ID,
            priority: 1,
            action: {
                type: "modifyHeaders",
                requestHeaders: [
                    { header: "User-Agent", operation: "set", value: userAgent }
                ]
            },
            condition: {
                urlFilter: "*",
                resourceTypes: ["main_frame", "sub_frame", "stylesheet", "script", "image", "font", "object", "xmlhttprequest", "ping", "csp_report", "media", "websocket", "other"]
            }
        }]
    });
}

// --- Auto-Rotate Proxy Logic ---

const PROXY_LIST_URL = "https://raw.githubusercontent.com/r00tee/Proxy-List/refs/heads/main/Https.txt";
const ALARM_NAME = "rotate_proxy_alarm";

// Listen for settings changes to handle auto-rotate toggle
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === "local" && changes.settings) {
        const newSettings = changes.settings.newValue;
        handleAutoRotate(newSettings.proxy);
    }
});

// Alarm Listener
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
        fetchAndRotateProxy();
    }
});

function handleAutoRotate(proxyConfig) {
    if (proxyConfig.autoRotate) {
        // Create alarm if not exists
        chrome.alarms.get(ALARM_NAME, (alarm) => {
            if (!alarm) {
                // Fetch immediately then schedule
                fetchAndRotateProxy();
                chrome.alarms.create(ALARM_NAME, { periodInMinutes: 5 });
            }
        });
    } else {
        // Clear alarm
        chrome.alarms.clear(ALARM_NAME);
    }
}

async function fetchAndRotateProxy() {
    try {
        console.log("Fetching proxy list...");
        const response = await fetch(PROXY_LIST_URL);
        if (!response.ok) throw new Error("Failed to fetch proxy list");
        const text = await response.text();

        // Parse proxies (IP:Port)
        const lines = text.split('\n').map(l => l.trim()).filter(l => l && l.includes(':'));
        if (lines.length === 0) {
            console.error("No valid proxies found");
            return;
        }

        // Pick random proxy
        const randomProxy = lines[Math.floor(Math.random() * lines.length)];
        const [host, port] = randomProxy.split(':');

        console.log("Rotating to proxy:", host, port);

        // Update settings in storage (this will trigger the onChanged listener which calls applyProxySettings)
        // We need to be careful not to create an infinite loop. 
        // We will update local settings but we must ensure we don't re-trigger handleAutoRotate unnecessarily 
        // OR we just apply it directly here.
        // Better approach: Update the actual proxy settings via chrome.proxy, AND notify popup if open? 
        // Simplest: Update storage so UI stays in sync, but we need to update the storage WITHOUT triggering a full reload if possible?
        // Actually, updating storage is the source of truth.

        chrome.storage.local.get('settings', (data) => {
            if (data.settings) {
                const currentSettings = data.settings;
                currentSettings.proxy.enabled = true; // Ensure enabled
                currentSettings.proxy.host = host;
                currentSettings.proxy.port = port;
                currentSettings.proxy.scheme = 'http'; // The list is HTTPS/HTTP usually. Assuming HTTP/HTTPS works with 'http' scheme for Chrome often, or 'https'. The list says Https.txt.
                // Note: Chrome proxy scheme 'http' covers both usually for explicit proxies, unless it's strictly HTTPS connect. 
                // Let's assume 'http' scheme for the proxy server itself.

                // We update storage, which triggers onChanged, which triggers applyProxySettings.
                // We just need to make sure handleAutoRotate doesn't reset the alarm.
                chrome.storage.local.set({ settings: currentSettings });
            }
        });

    } catch (e) {
        console.error("Auto-rotate failed:", e);
    }
}

// --- WebRTC Leak Protection ---

function updateWebRTCProtection(enabled) {
    if (!chrome.privacy) return;

    const value = enabled ? 'disable_non_proxied_udp' : 'default';
    chrome.privacy.network.webRTCIPHandlingPolicy.set({
        value: value
    }, () => {
        if (chrome.runtime.lastError) {
            console.error("WebRTC protection error:", chrome.runtime.lastError);
        } else {
            console.log("WebRTC protection set to:", value);
        }
    });
}

// Listen for settings changes to handle WebRTC
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === "local" && changes.settings) {
        const newSettings = changes.settings.newValue;
        if (newSettings.privacy) {
            updateWebRTCProtection(newSettings.privacy.webrtc);
        }
    }
});
