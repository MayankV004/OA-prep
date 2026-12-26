const timerEl = document.getElementById('timer');
const taskEl = document.getElementById('task');
const backLink = document.getElementById('backLink');

function formatLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

async function init() {
  const { apiBase = 'https://bigoprep.tech', state = {} } =
    await chrome.storage.local.get(['apiBase', 'state']);
  backLink.href = `${apiBase.replace(/\/$/, '')}/focus`;

  if (state.taskLabel) {
    taskEl.textContent = `Working on: ${state.taskLabel}`;
  }

  const tick = () => {
    if (!state.endsAt) {
      timerEl.textContent = '--:--';
      return;
    }
    const left = new Date(state.endsAt).getTime() - Date.now();
    timerEl.textContent = formatLeft(left);
  };
  tick();
  setInterval(tick, 1000);
}

void init();
