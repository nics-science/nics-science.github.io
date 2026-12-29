// Shows the homepage text from text/home-en.txt and text/home-de.txt (see text/README.txt).
// Without this script, the section links to the two files.
const about = document.querySelector('.about');
const body = about.querySelector('.about-text');
const buttons = [...about.querySelectorAll('button')];

function render(text) {
  const out = [];
  const add = (tag, content, parent) => {
    const el = document.createElement(tag);
    el.textContent = content;
    parent ? parent.append(el) : out.push(el);
    return el;
  };
  let open = null; // the paragraph or list that the next line continues
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) open = null;
    else if (/^#+\s/.test(line)) { add('h2', line.replace(/^#+\s+/, '')); open = null; }
    else if (/^[-*]\s/.test(line)) {
      if (open?.tagName !== 'UL') open = add('ul', '');
      add('li', line.slice(2).trim(), open);
    }
    else if (open) (open.lastElementChild ?? open).textContent += ' ' + line;
    else open = add('p', line);
  }
  return out;
}

let wanted;
async function show(lang) {
  wanted = lang;
  const reply = await fetch(`text/home-${lang}.txt`, { cache: 'no-cache' }); // edits show up at once
  if (!reply.ok) throw new Error(`home-${lang}.txt: ${reply.status}`);
  const parts = render(await reply.text());
  if (wanted !== lang) return; // the other language was chosen meanwhile
  body.lang = lang;
  body.replaceChildren(...parts);
  for (const b of buttons) b.setAttribute('aria-pressed', b.lang === lang);
  about.querySelector('.languages').hidden = false;
}

for (const b of buttons) b.addEventListener('click', () => show(b.lang).catch(console.error));
show(navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en').catch(console.error);
