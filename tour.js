const tabList = document.querySelector('.device-tabs');
const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

function showDevice(selected) {
  tabs.forEach((tab, index) => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[index].hidden = !active;
  });
}

panels.forEach((panel, index) => {
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tabs[index].id);
  panel.tabIndex = 0;
});

function tabForHash() {
  return tabs.find(tab => '#' + tab.getAttribute('aria-controls') === window.location.hash);
}

showDevice(tabForHash() || tabs[0]);
tabList.hidden = false;
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showDevice(tab));
  tab.addEventListener('keydown', event => {
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showDevice(tabs[next]);
    tabs[next].focus();
  });
});
window.addEventListener('hashchange', () => {
  const tab = tabForHash();
  if (tab) showDevice(tab);
});

const viewer = document.querySelector('.viewer');
if (typeof viewer.showModal === 'function') {
  const image = document.getElementById('viewer-image');
  const title = document.getElementById('viewer-title');
  document.querySelectorAll('.screen-link').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      title.textContent = link.closest('figure').querySelector('figcaption').textContent;
      viewer.showModal();
    });
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => image.removeAttribute('src'));
}
