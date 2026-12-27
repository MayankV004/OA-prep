const ALARM_NAME = 'bigo-focus-sync';
const RULE_ID_BASE = 1000;

async function syncFocusState() {
  const { apiBase = 'https://bigoprep.tech', pairingToken = '' } =
    await chrome.storage.local.get(['apiBase', 'pairingToken']);

  if (!pairingToken) {
    await clearRules();
    await chrome.storage.local.set({ state: { active: false, paired: false } });
    return;
  }

  try {
    const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/focus/extension/state`, {
      headers: { Authorization: `Bearer ${pairingToken}` },
      cache: 'no-store',
    });

    if (res.status === 401) {
      await clearRules();
      await chrome.storage.local.remove(['pairingToken']);
      await chrome.storage.local.set({ state: { active: false, paired: false, error: 'Token revoked — re-pair to resume' } });
      return;
    }

    if (!res.ok) return;
    const data = await res.json();

    await chrome.storage.local.set({
      state: {
        paired: true,
        active: Boolean(data.active),
        endsAt: data.endsAt || null,
        taskLabel: data.taskLabel || '',
        strictMode: Boolean(data.strictMode),
        blockedDomains: Array.isArray(data.blockedDomains) ? data.blockedDomains : [],
        syncedAt: Date.now(),
      },
    });

    if (data.active && Array.isArray(data.blockedDomains) && data.blockedDomains.length > 0) {
      await applyRules(data.blockedDomains);
    } else {
      await clearRules();
    }
  } catch {
    // Keep existing rules if momentarily offline
  }
}

async function clearRules() {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);
  if (removeRuleIds.length > 0) {
    await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds });
  }
}

async function applyRules(domains) {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);
  const addRules = domains.map((domain, idx) => ({
    id: RULE_ID_BASE + idx,
    priority: 1,
    action: {
      type: 'redirect',
      redirect: { extensionPath: '/blocked.html' },
    },
    condition: {
      urlFilter: `||${domain}^`,
      resourceTypes: ['main_frame'],
    },
  }));

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 0.5 });
  void syncFocusState();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) void syncFocusState();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'SYNC_NOW') {
    syncFocusState().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
