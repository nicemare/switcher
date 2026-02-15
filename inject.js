
// inject.js
// Runs in the MAIN world, can modify window/navigator objects

let currentSettings = {};

window.addEventListener("message", (event) => {
    if (event.source != window) return;
    if (event.data.type && (event.data.type == "IDENTITY_SWEEPER_SETTINGS")) {
        currentSettings = event.data.settings;
        applySpoofing();
    }
});

function applySpoofing() {
    if (!currentSettings) return;

    // --- User Agent Spoofing (Navigator Object) ---
    if (currentSettings.userAgent && currentSettings.userAgent !== 'default') {
        try {
            Object.defineProperty(navigator, 'userAgent', {
                get: function () { return currentSettings.userAgent; },
                configurable: true
            });
            // Also commonly checked properties
            Object.defineProperty(navigator, 'appVersion', {
                get: function () { return currentSettings.userAgent.replace('Mozilla/', ''); },
                configurable: true
            });
            Object.defineProperty(navigator, 'platform', {
                get: function () {
                    if (currentSettings.userAgent.includes("Win")) return "Win32";
                    if (currentSettings.userAgent.includes("Mac")) return "MacIntel";
                    if (currentSettings.userAgent.includes("Linux")) return "Linux x86_64";
                    return "Win32"; // Fallback
                },
                configurable: true
            });
        } catch (e) {
            console.error("Identity Sweeper: Failed to spoof User-Agent", e);
        }
    }

    // --- Canvas Fingerprint Spoofing ---
    if (currentSettings.fingerprint && currentSettings.fingerprint.canvas) {
        spoofCanvas();
    }

    // --- WebGL Fingerprint Spoofing ---
    if (currentSettings.fingerprint && currentSettings.fingerprint.webgl) {
        spoofWebGL();
    }

    // --- Advanced Anonymity ---
    if (currentSettings.advanced) {
        if (currentSettings.advanced.timezone) {
            spoofTimezone();
        }
        if (currentSettings.advanced.geolocation) {
            spoofGeolocation();
        }
    }
}

function spoofCanvas() {
    const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function () {
        const args = arguments;
        // Only add noise if we haven't already (simple check)
        // Ideally we would manipulate the context, but modifying the result string is safer to avoid visual glitches
        // However, robust protection requires manipulating getContext or getImageData.
        // Let's attach a small noise to getImageData instead for more consistent results.
        return originalToDataURL.apply(this, args);
    };

    const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function () {
        const imageData = originalGetImageData.apply(this, arguments);
        if (currentSettings.fingerprint && currentSettings.fingerprint.canvas) {
            // Add slight noise
            for (let i = 0; i < imageData.data.length; i += 4) {
                // Modify alpha channel slightly or RGB
                if (i % 400 === 0) {
                    imageData.data[i] = imageData.data[i] + (Math.random() > 0.5 ? 1 : -1);
                }
            }
        }
        return imageData;
    };
}

function spoofWebGL() {
    const getParameter = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (parameter) {
        // Spoof renderer/vendor info if requested
        // 37445 = UNMASKED_VENDOR_WEBGL
        // 37446 = UNMASKED_RENDERER_WEBGL
        if (parameter === 37445) {
            return "Intel Inc.";
        }
        if (parameter === 37446) {
            return "Intel(R) Iris(TM) Plus Graphics 640";
        }
        return getParameter.apply(this, arguments);
    };
}

// --- Timezone Spoofing ---
function spoofTimezone() {
    // Spoof to UTC for simplicity, or could be randomized/config based
    const spoofedTimezone = "UTC";
    const spoofedOffset = 0; // Minutes

    try {
        // Override Date.prototype.getTimezoneOffset
        const originalGetTimezoneOffset = Date.prototype.getTimezoneOffset;
        Date.prototype.getTimezoneOffset = function () {
            return -spoofedOffset; // Sign is inverted
        };

        // Override Intl.DateTimeFormat.resolvedOptions
        const originalResolvedOptions = Intl.DateTimeFormat.prototype.resolvedOptions;
        Intl.DateTimeFormat.prototype.resolvedOptions = function () {
            const options = originalResolvedOptions.call(this);
            options.timeZone = spoofedTimezone;
            return options;
        };
    } catch (e) {
        console.error("Identity Sweeper: Failed to spoof Timezone", e);
    }
}

// --- Geolocation Spoofing ---
function spoofGeolocation() {
    if (!navigator.geolocation) return;

    // Block or return fake coordinates
    // Let's return a fixed fake location (e.g., Null Island or a generic US location)
    // Or just block it by overriding methods to do nothing or throw error

    // We'll mimic a "User Denied" or timeout to effectively block it without breaking scripts instantly
    // actually, let's just replace the methods to return a specific fake location: New York

    const fakeCoords = {
        latitude: 40.7128,
        longitude: -74.0060,
        altitude: null,
        accuracy: 100,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
    };

    navigator.geolocation.getCurrentPosition = function (success, error, options) {
        if (success) {
            success({
                coords: fakeCoords,
                timestamp: Date.now()
            });
        }
    };

    navigator.geolocation.watchPosition = function (success, error, options) {
        if (success) {
            success({
                coords: fakeCoords,
                timestamp: Date.now()
            });
        }
        return Math.floor(Math.random() * 10000); // Fake ID
    };
}
