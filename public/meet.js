// meet.js: the "Meet the boys" cards. renderMeet() returns a section that fills itself in from /api/meet.
// Used by the results page and by /meet.html. The text and photos are written in the admin panel.
function renderMeet(title) {
  const mk = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };   // textContent only, so bios can never inject HTML
  if (!document.getElementById('meet-css')) {
    const st = mk('style'); st.id = 'meet-css';
    st.textContent = `.meet{margin:3rem 0;text-align:center}.meet h2{font:700 2.3rem "Cormorant Garamond",Georgia,serif;color:var(--gold,#e8cf9a)}
.meet-sub{opacity:.8;margin:.3rem 0 1.4rem}.meet-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:1.4rem 1rem}@media(min-width:700px){.meet-grid{grid-template-columns:repeat(3,1fr)}}
.mc h3{font:700 1.45rem/1.1 "Cormorant Garamond",Georgia,serif;color:var(--gold,#e8cf9a);margin:.6rem 0 0}.mc-tag{font-style:italic;opacity:.85;margin:.15rem 0}
.mc-bio{font-size:.95rem;line-height:1.45;margin:.4rem 0}.mc-cats{margin-top:.3rem}.mc-cats span{display:inline-block;font-size:.72rem;padding:.12rem .6rem;margin:.12rem;border:1px solid var(--gold-d,#b98d45);border-radius:999px;opacity:.9}`;
    document.head.append(st);
  }
  const sec = mk('section', '', 'meet'), grid = mk('div', '', 'meet-grid');
  sec.append(mk('h2', title || 'Meet the boys'), mk('p', 'The faces behind the nominations.', 'meet-sub'), grid);
  fetch('/api/meet').then((r) => r.json()).then((list) => {
    list.forEach((p) => {
      const card = mk('article', '', 'mc'), fr = mk('span', '', 'frame'), img = mk('img');
      img.src = p.photo; img.alt = p.name; img.loading = 'lazy'; fr.append(img);
      card.append(fr, mk('h3', p.name));
      if (p.tag) card.append(mk('p', p.tag, 'mc-tag'));
      if (p.bio) card.append(mk('p', p.bio, 'mc-bio'));
      const cats = mk('div', '', 'mc-cats'); p.cats.forEach((c) => cats.append(mk('span', c))); card.append(cats);
      grid.append(card);
    });
    if (!list.length) sec.hidden = true;
  }).catch(() => { sec.hidden = true; });
  return sec;
}
