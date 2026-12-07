// Toolbar popup: one checkbox per entry in settings.js, saved to
// chrome.storage.sync. The content script picks up changes by itself.
(async function () {
  'use strict';

  const manifest = chrome.runtime.getManifest();
  const title = document.getElementById('title');
  title.textContent = manifest.name;
  const version = document.createElement('span');
  version.className = 'version';
  version.textContent = `v${manifest.version}`;
  title.append(version);

  const saved = await chrome.storage.sync.get(SETTING_DEFAULTS);
  const list = document.getElementById('settings');

  for (const setting of SETTINGS) {
    const li = document.createElement('li');
    const label = document.createElement('label');

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = Boolean(saved[setting.key]);
    box.addEventListener('change', () => {
      chrome.storage.sync.set({ [setting.key]: box.checked });
    });

    const name = document.createElement('span');
    name.className = 'label';
    name.textContent = setting.label;

    const hint = document.createElement('span');
    hint.className = 'hint';
    hint.textContent = setting.hint;

    label.append(box, name, hint);
    li.append(label);
    list.append(li);
  }
})();
