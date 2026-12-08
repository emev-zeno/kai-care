const tabs = [document.getElementById('supportTab'), document.getElementById('visionTab')];
const panels = [document.getElementById('supportDemo'), document.getElementById('visionDemo')];
const navLinks = [document.getElementById('supportLink'), document.getElementById('visionLink')];
const sticker = document.getElementById('stickerDialog');
const defaultTab = location.pathname.endsWith('/vision/') ? 1 : 0;

function showTab(index) {
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[position].hidden = !active;
    navLinks[position].classList.toggle('active', active);
  });
}

function syncTab() {
  const index = location.hash === '#vision' ? 1
    : ['#support', '#parts'].includes(location.hash) ? 0 : defaultTab;
  showTab(index);
}

function selectTab(index) {
  history.replaceState(null, '', index === 1 ? '#vision' : '#support');
  showTab(index);
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(index));
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
    selectTab(next);
    tabs[next].focus();
  });
});

document.querySelectorAll('form').forEach(form => {
  form.addEventListener('submit', event => event.preventDefault());
});

for (const id of ['stickerOpen', 'stickerOpen2']) {
  document.getElementById(id).addEventListener('click', () => sticker.showModal());
}

document.getElementById('closeSticker').addEventListener('click', () => sticker.close());
document.getElementById('openSupport').addEventListener('click', () => {
  sticker.close();
  selectTab(0);
  tabs[0].focus();
});
window.addEventListener('hashchange', syncTab);
syncTab();
