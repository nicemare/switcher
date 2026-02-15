
document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const uaSelect = document.getElementById('ua-select');
    const uaCustom = document.getElementById('ua-custom');
    const proxyEnabled = document.getElementById('proxy-enabled');
    const proxyAutoRotate = document.getElementById('proxy-auto-rotate');
    const rotateNowBtn = document.getElementById('rotate-now-btn');
    const proxySettings = document.getElementById('proxy-settings');
    const proxyScheme = document.getElementById('proxy-scheme');
    const proxyHost = document.getElementById('proxy-host');
    const proxyPort = document.getElementById('proxy-port');
    const proxyUser = document.getElementById('proxy-user');
    const proxyPass = document.getElementById('proxy-pass');
    const fpCanvas = document.getElementById('fp-canvas');
    const fpWebgl = document.getElementById('fp-webgl');
    const advWebRTC = document.getElementById('adv-webrtc');
    const advTimezone = document.getElementById('adv-timezone');
    const advGeo = document.getElementById('adv-geo');
    const saveBtn = document.getElementById('save-btn');
    const messageDiv = document.getElementById('message');

    // Load saved settings
    chrome.storage.local.get('settings', (data) => {
        if (data.settings) {
            const settings = data.settings;

            // UA
            if (isCustomUA(settings.userAgent)) {
                uaSelect.value = 'custom';
                uaCustom.style.display = 'block';
                uaCustom.value = settings.userAgent;
            } else {
                uaSelect.value = settings.userAgent || 'default';
            }

            // Proxy
            proxyEnabled.checked = settings.proxy.enabled;
            proxyAutoRotate.checked = settings.proxy.autoRotate || false;

            if (settings.proxy.enabled) {
                proxySettings.classList.add('active');
            }
            proxyScheme.value = settings.proxy.scheme || 'http';
            proxyHost.value = settings.proxy.host || '';
            proxyPort.value = settings.proxy.port || '';
            proxyUser.value = settings.proxy.username || '';
            proxyPass.value = settings.proxy.password || '';

            // Fingerprint
            fpCanvas.checked = settings.fingerprint.canvas;
            fpWebgl.checked = settings.fingerprint.webgl;

            // Advanced
            if (settings.advanced) {
                advWebRTC.checked = settings.advanced.webrtc !== false; // Default true
                advTimezone.checked = settings.advanced.timezone !== false; // Default true
                advGeo.checked = settings.advanced.geolocation !== false; // Default true
            }
        }
    });

    // Event Listeners
    uaSelect.addEventListener('change', () => {
        if (uaSelect.value === 'custom') {
            uaCustom.style.display = 'block';
        } else {
            uaCustom.style.display = 'none';
        }
    });

    proxyEnabled.addEventListener('change', () => {
        if (proxyEnabled.checked) {
            proxySettings.classList.add('active');
        } else {
            proxySettings.classList.remove('active');
        }
    });

    rotateNowBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ type: "ROTATE_PROXY" });
        showMessage("Rotating proxy...");
    });

    saveBtn.addEventListener('click', () => {
        const userAgent = uaSelect.value === 'custom' ? uaCustom.value : uaSelect.value;
        const newSettings = {
            userAgent: userAgent,
            proxy: {
                enabled: proxyEnabled.checked,
                autoRotate: proxyAutoRotate.checked,
                scheme: proxyScheme.value,
                host: proxyHost.value,
                port: proxyPort.value,
                username: proxyUser.value,
                password: proxyPass.value
            },
            fingerprint: {
                canvas: fpCanvas.checked,
                webgl: fpWebgl.checked,
                audio: false, // Not implemented in UI yet
                clientRects: false // Not implemented in UI yet
            },
            advanced: {
                webrtc: advWebRTC.checked,
                timezone: advTimezone.checked,
                geolocation: advGeo.checked
            }
        };

        chrome.storage.local.set({ settings: newSettings }, () => {
            showMessage('Settings saved!');

            // Notify background to open verification tab
            chrome.runtime.sendMessage({ type: "OPEN_VERIFICATION" });
            // Reload active tab to apply changes immediately
            chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
                if (tabs[0]) {
                    chrome.tabs.reload(tabs[0].id);
                }
            });
        });
    });

    function showMessage(msg) {
        messageDiv.textContent = msg;
        setTimeout(() => {
            messageDiv.textContent = '';
        }, 2000);
    }

    function isCustomUA(ua) {
        if (!ua || ua === 'default') return false;
        const options = Array.from(uaSelect.options).map(opt => opt.value);
        return !options.includes(ua);
    }
});
