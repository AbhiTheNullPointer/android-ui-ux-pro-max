// Shared by every page: copy buttons, the install command and copy buttons on guide code.
const REPO = 'AbhiTheNullPointer/android-ui-ux-pro-max';

async function copy(button, text) {
  let label = 'Copied';
  try { await navigator.clipboard.writeText(text); } catch { label = 'Select and copy'; }
  button.textContent = label;
  setTimeout(() => { button.textContent = 'Copy'; }, 1600);
}

document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-copy]');
  if (button) copy(button, document.querySelector(button.dataset.copy).textContent);
});

for (const pre of document.querySelectorAll('.guide pre')) {
  const block = document.createElement('div');
  block.className = 'block';
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: 'Copy' });
  // Comments explain a line to the reader; they are not part of the command.
  button.addEventListener('click', () => copy(button, pre.textContent.replace(/ +# .*$/gm, '')));
  pre.replaceWith(block);
  block.append(pre, button);
}

const agent = document.getElementById('agent');
if (agent) {
  const show = () => {
    for (const id of ['install-cmd', 's1']) document.getElementById(id).textContent = `npx github:${REPO} init --ai ${agent.value}`;
  };
  agent.addEventListener('change', show);
  show();
}
