
// content.js
// Inject the script that runs in the page context (MAIN world)

function injectScript(file_path, tag) {
    var node = document.getElementsByTagName(tag)[0];
    var script = document.createElement('script');
    script.setAttribute('type', 'text/javascript');
    script.setAttribute('src', file_path);
    node.appendChild(script);
}

// We need to inject inject.js to access window/navigator objects directly
injectScript(chrome.runtime.getURL('inject.js'), 'body');

// Listen for settings from storage to pass to injected script
chrome.storage.local.get('settings', (data) => {
    if (data.settings) {
        window.postMessage({ type: "IDENTITY_SWEEPER_SETTINGS", settings: data.settings }, "*");
    }
});

// Also listen for updates
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.settings) {
        window.postMessage({ type: "IDENTITY_SWEEPER_SETTINGS", settings: changes.settings.newValue }, "*");
    }
});
