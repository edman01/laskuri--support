// Keep independent sample counts in this page only.
const instructions = document.querySelector('.instructions');
instructions.querySelector('h2').textContent = 'Try a counter';
instructions.querySelector('p').hidden = false;

for (const sample of document.querySelectorAll('.sample')) {
  const output = sample.querySelector('output');
  const buttons = sample.querySelectorAll('button[data-step]');
  const limit = 999999999;
  let value = Number(output.value);
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', () => {
      value = Math.min(limit, Math.max(-limit, value + Number(button.dataset.step)));
      output.value = String(value);
      output.style.fontSize = output.value.length > 3 ? '1rem' : '';
      for (const control of buttons) {
        control.disabled = value === limit * Number(control.dataset.step);
      }
    });
  }
}

// Each link still opens the full screenshot when a dialog is unavailable.
const viewer = document.querySelector('.viewer');
if (typeof viewer.showModal === 'function') {
  const image = document.getElementById('viewer-image');
  const title = document.getElementById('viewer-title');
  for (const link of document.querySelectorAll('.screen-link')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.dataset.alt || link.querySelector('img').alt;
      title.textContent = link.dataset.title;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => image.removeAttribute('src'));
}
