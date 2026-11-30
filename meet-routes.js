// meet-routes.js: "Meet the boys". Each person gets a photo, a nickname and a short bio, written in the admin panel.
// Public: GET /api/meet (the cards) and GET /api/photo/:id. Admin: list, save text, upload a photo, remove a photo.
// Added to server.js with:  require('./meet-routes')(app, { adminOk, categories, store });
const express = require('express');

module.exports = function mountMeet(app, { adminOk, categories, store }) {
  const profiles = store.doc('profiles', {});            // { personId: { nick, bio } }, saved in MongoDB
  // The people: every nominee EXCEPT the stickers, listed once, with the awards they are up for.
  const people = [], seen = new Map();
  categories.forEach((c) => c.nominees.forEach((n) => {
    if (/^v?sticker\d+$/.test(n.id)) return;
    if (!seen.has(n.id)) { const p = { id: n.id, name: n.name, tag: n.tag || '', cats: [] }; seen.set(n.id, p); people.push(p); }
    seen.get(n.id).cats.push(c.name);
  }));
  const card = (p) => {
    const pr = profiles.get()[p.id] || {}, ph = store.photos.list().find((x) => x.id === p.id);
    return { id: p.id, name: p.name, tag: pr.nick || p.tag, nick: pr.nick || '', bio: pr.bio || '', cats: p.cats,
      photo: ph ? `/api/photo/${p.id}?v=${Date.parse(ph.at)}` : `/img/${p.id}.jpg`, custom: !!ph };
  };

  // Only WRONG keys are counted (20 a minute per address), so the admin is never slowed down.
  const bad = new Map();
  const gate = (req, res, next) => {
    const now = Date.now(), recent = (bad.get(req.ip) || []).filter((t) => now - t < 60000);
    if (recent.length >= 20) return res.status(429).json({ error: 'Too many wrong keys. Wait a minute.' });
    if (!adminOk(req)) { recent.push(now); bad.set(req.ip, recent); return res.status(401).json({ error: 'Wrong admin key.' }); }
    next();
  };

  app.get('/api/meet', (req, res) => { res.set('Cache-Control', 'no-cache'); res.json(people.map(card)); });
  app.get('/api/photo/:id', async (req, res) => {
    const p = await store.photos.get(String(req.params.id).slice(0, 40)).catch(() => null);
    if (!p) return res.status(404).end();
    res.set({ 'Content-Type': p.meta.type, 'Cache-Control': 'public, max-age=86400', 'Content-Length': p.buf.length }).end(p.buf);   // the ?v= in the link changes when the photo does
  });
  app.get('/api/admin/profiles', gate, (req, res) => res.json(people.map(card)));
  app.post('/api/admin/profile', gate, (req, res) => {       // save the nickname and bio (and optionally remove the custom photo)
    const b = req.body || {}; if (!seen.has(b.id)) return res.status(400).json({ error: 'Unknown person.' });
    const all = { ...profiles.get() }; all[b.id] = { nick: String(b.nick || '').trim().slice(0, 60), bio: String(b.bio || '').trim().slice(0, 280) };
    profiles.set(all);
    Promise.resolve(b.removePhoto ? store.photos.remove(b.id) : null).then(() => res.json({ ok: true })).catch(() => res.status(500).json({ error: 'Could not remove the photo.' }));
  });
  app.post('/api/admin/profile-photo', gate, express.raw({ type: () => true, limit: '1mb' }), async (req, res) => {
    const id = String(req.query.id || ''); if (!seen.has(id)) return res.status(400).json({ error: 'Unknown person.' });
    const b = req.body; if (!Buffer.isBuffer(b) || b.length < 100) return res.status(400).json({ error: 'The photo is empty.' });
    const type = b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'image/png' : (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') ? 'image/webp' : '';
    if (!type) return res.status(400).json({ error: 'Use a JPEG, PNG or WEBP picture.' });
    try { await store.photos.put(id, b, type); res.json({ ok: true }); } catch (e) { console.error('Photo save failed:', e.message); res.status(500).json({ error: 'Could not save the photo.' }); }
  });
};
