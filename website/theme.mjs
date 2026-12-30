// Themes the page with the color engine of the skill. engine/ is copied from the skill by the build.
import { CONTRAST_PAIRS, contrastRatio, generateScheme, toColorsXml } from './engine/color.mjs';

const $ = (id) => document.getElementById(id);
const SEEDS = [['Indigo', $('seed').value], ['Green', '#0B6E4F'], ['Red', '#B3261E'], ['Orange', '#C2570C'], ['Teal', '#00696D'], ['Pink', '#A8326E']];
const SHOWN = [['primary', 'onPrimary'], ['primaryContainer', 'onPrimaryContainer'], ['secondary', 'onSecondary'], ['secondaryContainer', 'onSecondaryContainer'],
  ['tertiary', 'onTertiary'], ['tertiaryContainer', 'onTertiaryContainer'], ['surfaceContainerHigh', 'onSurface'], ['error', 'onError']];
let night = false;

function render(changed) {
  const seed = $('seed').value;
  const { light, dark, extended } = generateScheme(seed, { variant: $('variant').value });
  if (changed) for (const role of Object.keys(light)) document.documentElement.style.setProperty(`--${role}`, `light-dark(${light[role]}, ${dark[role]})`);
  $('seed-hex').textContent = seed;
  $('colors-xml').textContent = night
    ? toColorsXml({ ...dark, ...extended.dark }, `Dark scheme generated from seed ${seed}`)
    : toColorsXml({ ...light, ...extended.light }, `Light scheme generated from seed ${seed}`);
  const roles = night ? dark : light;
  $('roles').replaceChildren(...SHOWN.map(([bg, fg]) => {
    const box = document.createElement('div');
    box.style.cssText = `background:${roles[bg]};color:${roles[fg]}`;
    box.textContent = `${bg.replace(/[A-Z]/g, '\u200b$&')} ${roles[bg]}`; // zero-width spaces: long names may wrap
    return box;
  }));
  const lowest = Math.min(...[light, dark].flatMap((s) => CONTRAST_PAIRS.map(([a, b]) => contrastRatio(s[a], s[b]))));
  $('contrast').textContent = `Lowest text contrast in both themes: ${lowest.toFixed(1)}:1. WCAG AA asks for 4.5:1.`;
  $('create-cmd').textContent = $('create-cmd').textContent.replace(/#[0-9A-Fa-f]{6}/, seed.toUpperCase());
  for (const b of $('dots').children) b.setAttribute('aria-pressed', String(b.value.toLowerCase() === seed.toLowerCase()));
  $('tab-light').setAttribute('aria-pressed', String(!night));
  $('tab-dark').setAttribute('aria-pressed', String(night));
}

$('dots').append(...SEEDS.map(([name, hex]) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', value: hex, title: `${name} ${hex}` });
  b.setAttribute('aria-label', name);
  b.style.background = hex;
  b.addEventListener('click', () => { $('seed').value = hex; render(true); });
  return b;
}));
$('seed').addEventListener('input', () => render(true));
$('variant').addEventListener('change', () => render(true));
$('tab-light').addEventListener('click', () => { night = false; render(); });
$('tab-dark').addEventListener('click', () => { night = true; render(); });
render();
