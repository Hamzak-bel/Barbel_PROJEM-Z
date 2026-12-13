const sections = [...document.querySelectorAll('section')];
const links = [...document.querySelectorAll('nav a')];
const normalize = value => value.toLocaleLowerCase('tr-TR').replaceAll('ı', 'i');
const index = sections.map((section, i) => normalize(links[i].textContent + ' ' + section.textContent));
document.querySelector('#theme').onclick = () => document.documentElement.classList.toggle('light');
document.querySelector('#search').oninput = event => {
  const term = normalize(event.target.value.trim());
  let matches = 0;
  sections.forEach((section, i) => {
    section.hidden = links[i].hidden = !index[i].includes(term);
    if (!section.hidden) matches++;
  });
  document.querySelector('#count').textContent = term ? matches + ' bölüm eşleşti' : '';
  window.scrollTo(0, 0);
};
function mark() {
  for (const link of links) {
    if (link.hash === (location.hash || '#s0')) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', mark);
mark();
for (const code of document.querySelectorAll('code')) {
  const button = document.createElement('button');
  button.textContent = 'Kopyala';
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Kopyalandı';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = 'Seçildi · Ctrl+C';
    }
  };
  code.before(button);
}
let closed = [];
window.onbeforeprint = () => {
  closed = [...document.querySelectorAll('details:not([open])')];
  closed.forEach(item => item.open = true);
};
window.onafterprint = () => closed.forEach(item => item.open = false);
