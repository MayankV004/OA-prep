const apiBaseInput = document.getElementById('apiBase');
const tokenInput = document.getElementById('token');
const statusEl = document.getElementById('status');

async function render() {
  const { apiBase = 'http://localhost:3000', pairingToken = '', state = {} } =
    await chrome.storage.local.get(['apiBase', 'pairingToken', 'state']);
  apiBaseInput.value = apiBase;
  tokenInput.value = pairingToken;

  if (!pairingToken) {
    statusEl.textContent = 'Not paired';
  } else if (state.error) {
    statusEl.textContent = state.error;
  } else if (state.active) {
    statusEl.textContent = `Blocking ${state.blockedDomains?.length || 0} sites`;
  } else {
    statusEl.textContent = 'Connected · Idle';
  }
}

document.getElementById('save').addEventListener('click', async () => {
  await chrome.storage.local.set({
    apiBase: apiBaseInput.value.trim() || 'http://localhost:3000',
    pairingToken: tokenInput.value.trim(),
  });
  chrome.runtime.sendMessage({ type: 'SYNC_NOW' }, () => void render());
});

document.getElementById('disconnect').addEventListener('click', async () => {
  await chrome.storage.local.remove(['pairingToken']);
  chrome.runtime.sendMessage({ type: 'SYNC_NOW' }, () => void render());
});

void render();
