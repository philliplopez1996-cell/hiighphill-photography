/* HiighPhill site: photo lightbox (cards, frames strip, collection previews) and the mailto contact form (kept from v5). Plain JS. */
const PHOTOS = {
 "bap-cover.jpg": "img/bap-cover-1000.webp",
 "gallery-01-bridge.jpg": "img/gallery-01-bridge-500.webp",
 "gallery-02-skyline.jpg": "img/gallery-02-skyline-500.webp",
 "gallery-03-trains-blue.jpg": "img/gallery-03-trains-blue-500.webp",
 "gallery-04-building.jpg": "img/gallery-04-building-500.webp",
 "gallery-05-tracks.jpg": "img/gallery-05-tracks-500.webp",
 "gallery-06-atlanta-night.jpg": "img/gallery-06-atlanta-night-500.webp",
 "gallery-07-stone-mountain.jpg": "img/gallery-07-stone-mountain-500.webp",
 "gallery-08-atlanta-buildings.jpg": "img/gallery-08-atlanta-buildings-500.webp",
 "gallery-09-foggy-trees.jpg": "img/gallery-09-foggy-trees-1582.webp",
 "gallery-10-branches-bw.jpg": "img/gallery-10-branches-bw-1500.webp",
 "gallery-11-leaf-sun.jpg": "img/gallery-11-leaf-sun-1333.webp",
 "gallery-12-sky-fisheye.jpg": "img/gallery-12-sky-fisheye-1600.webp",
 "gallery-13-basketball-bw.jpg": "img/gallery-13-basketball-bw-1058.webp",
 "gallery-14-snowy-mountains.jpg": "img/gallery-14-snowy-mountains-1600.webp",
 "gallery-15-train-yard.jpg": "img/gallery-15-train-yard-1600.webp",
 "gallery-16-snowy-valley.jpg": "img/gallery-16-snowy-valley-1600.webp",
 "gallery-17-olympic-park.jpg": "img/gallery-17-olympic-park-1024.webp",
 "gallery-18-atlanta-highways.jpg": "img/gallery-18-atlanta-highways-1600.webp",
 "gallery-19-atlanta-aerial.jpg": "img/gallery-19-atlanta-aerial-2000.webp",
 "gallery-20-atlanta-cranes.jpg": "img/gallery-20-atlanta-cranes-1600.webp",
 "gallery-21-atlanta-rooftop.jpg": "img/gallery-21-atlanta-rooftop-1600.webp",
 "gallery-23-atlanta-park.jpg": "img/gallery-23-atlanta-park-1600.webp",
 "gallery-24-atlanta-skyline.jpg": "img/gallery-24-atlanta-skyline-1024.webp"
};
const PHOTO_ALT = {
 "bap-cover.jpg": "Black-and-white Atlanta construction site with tower cranes and gold B.A.P lettering",
 "gallery-01-bridge.jpg": "Wooden suspension footbridge through a dense green forest",
 "gallery-02-skyline.jpg": "Black-and-white city skyline seen from above",
 "gallery-03-trains-blue.jpg": "Rows of trains in a rail yard from above, tinted electric blue",
 "gallery-04-building.jpg": "Glass office tower shot looking up, bent into a curved, mirrored facade",
 "gallery-05-tracks.jpg": "Rail tracks and a puddle reflection in vivid purple and orange false color",
 "gallery-06-atlanta-night.jpg": "Person with a backpack looking out at a lit Ferris wheel and skyline at dusk",
 "gallery-07-stone-mountain.jpg": "Sunset sky over the wide granite top of Stone Mountain",
 "gallery-08-atlanta-buildings.jpg": "Atlanta skyscraper framed between two tall buildings",
 "gallery-09-foggy-trees.jpg": "Bare trees fading into dark fog",
 "gallery-10-branches-bw.jpg": "Black-and-white bare branches against a pale sky",
 "gallery-11-leaf-sun.jpg": "Sun shining through a green leaf",
 "gallery-12-sky-fisheye.jpg": "Blue sky and bare branches seen through an octagonal opening",
 "gallery-13-basketball-bw.jpg": "Black-and-white basketball hoop under a tree canopy, seen from below",
 "gallery-14-snowy-mountains.jpg": "Snow-dusted mountains and town under low cloud",
 "gallery-15-train-yard.jpg": "Aerial view of freight trains lined up in a rail yard",
 "gallery-16-snowy-valley.jpg": "Snowy forested valley and mountains under a grey sky",
 "gallery-17-olympic-park.jpg": "Top-down aerial view of Centennial Olympic Park",
 "gallery-18-atlanta-highways.jpg": "Atlanta skyline with highways leading into downtown",
 "gallery-19-atlanta-aerial.jpg": "Aerial view over downtown Atlanta towers",
 "gallery-20-atlanta-cranes.jpg": "Downtown Atlanta tower and skyline under a hazy sky",
 "gallery-21-atlanta-rooftop.jpg": "Ornate rooftop of a downtown Atlanta tower seen from above",
 "gallery-23-atlanta-park.jpg": "Atlanta high-rises beside a green park on a clear day",
 "gallery-24-atlanta-skyline.jpg": "Atlanta skyline under scattered clouds"
};
const WORK = Array.from(document.querySelectorAll('.card-open')).map(b => b.dataset.key);
const FILM = Array.from(document.querySelectorAll('.strip-item')).map(f => f.dataset.key);

/* Contact: mailto only, no server. Never claims it was sent, never clears the message. */
(function(){
  const f = document.getElementById('contact-form');
  if (!f) return;
  const err = document.getElementById('form-error');
  const status = document.getElementById('form-status');
  const copyBtn = document.getElementById('copy-msg');
  const copyDone = document.getElementById('copy-done');
  const TO = 'philliplopez1996@gmail.com';
  const fields = [f.elements.name, f.elements.email, f.elements.message];
  const labelOf = el => f.querySelector(`label[for="${el.id}"]`).textContent.trim();
  function compose() {
    const name = f.elements.name.value.trim(), email = f.elements.email.value.trim();
    const subject = f.elements.subject.value.trim(), message = f.elements.message.value;
    return {
      subject: subject ? `[HiighPhill] ${subject}` : `[HiighPhill] New inquiry from ${name}`,
      body: `Name: ${name}\nEmail: ${email}\n\n${message}`
    };
  }
  fields.forEach(el => el.addEventListener('input', () => {
    if (el.checkValidity()) el.removeAttribute('aria-invalid');
    if (fields.every(x => x.checkValidity())) err.hidden = true;
  }));
  f.addEventListener('submit', e => {
    e.preventDefault();
    const bad = fields.filter(el => !el.checkValidity());
    fields.forEach(el => el.toggleAttribute('aria-invalid', !el.checkValidity()));
    if (bad.length) {
      err.textContent = 'Please fill in: ' + bad.map(el => el === f.elements.email && el.value ? 'a valid email' : labelOf(el)).join(', ') + '.';
      err.hidden = false;
      status.hidden = true;
      /* keep the heading + first field in view: scroll the form top under the nav, then focus without a second jump */
      const head = document.getElementById('contact-title');
      const top = head.getBoundingClientRect().top;
      const navH = document.querySelector('.top').offsetHeight;
      if (top < navH + 8 || bad[0].getBoundingClientRect().bottom > innerHeight - 24) {
        window.scrollTo({ top: window.scrollY + top - navH - 16, behavior: 'auto' });
      }
      bad[0].focus({ preventScroll: true });
      return;
    }
    const m = compose();
    status.hidden = false;
    copyDone.hidden = true;
    status.scrollIntoView({ block: 'nearest' });
    window.location.href = `mailto:${TO}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
  });
  copyBtn.addEventListener('click', async () => {
    const m = compose();
    const text = `To: ${TO}\nSubject: ${m.subject}\n\n${m.body}`;
    try { await navigator.clipboard.writeText(text); copyDone.textContent = ' Copied.'; }
    catch (_) { copyDone.textContent = ' Copy failed. Select the message above and copy it.'; }
    copyDone.hidden = false;
  });
})();

/* Lightbox */
(function () {
  const modal = document.getElementById('preview-modal');
  if (!modal) return;
  const img = document.getElementById('preview-modal-img'), title = document.getElementById('preview-modal-title');
  const counter = document.getElementById('preview-modal-counter'), soon = document.getElementById('preview-coming-soon');
  const prev = document.getElementById('preview-prev'), next = document.getElementById('preview-next');
  let list = [], idx = 0;
  function show(i) {
    idx = ((i % list.length) + list.length) % list.length;
    const k = list[idx]; img.src = PHOTOS[k] || k; img.alt = PHOTO_ALT[k] || '';
    counter.textContent = `${idx + 1} / ${list.length}`;
  }
  function open(keys, i, name) {
    list = keys; title.textContent = name;
    const empty = !list.length; img.hidden = empty; soon.hidden = !empty; prev.hidden = empty; next.hidden = empty;
    if (empty) counter.textContent = ''; else show(i);
    modal.showModal();
  }
  document.querySelectorAll('.card-open').forEach((b, i) => b.addEventListener('click', () => open(WORK, i, 'Selected Work')));
  document.querySelectorAll('.strip-open').forEach(b => b.addEventListener('click', () => open(FILM, Number(b.dataset.filmIndex), 'More frames')));
  document.querySelectorAll('.preview-btn').forEach(b => b.addEventListener('click', () => {
    const c = b.closest('[data-photos]'); open(JSON.parse(c.dataset.photos || '[]'), 0, c.querySelector('h3').textContent);
  }));
  const close = () => { if (modal.open) modal.close(); };
  document.getElementById('preview-modal-close').addEventListener('click', close);
  document.getElementById('preview-modal-backdrop').addEventListener('click', close);
  prev.addEventListener('click', () => show(idx - 1)); next.addEventListener('click', () => show(idx + 1));
  modal.addEventListener('close', () => img.removeAttribute('src'));
  document.addEventListener('keydown', e => { if (!modal.open) return; if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
})();

/* Top bar gets a soft backdrop once you're past the pinned story */
(function () {
  const top = document.querySelector('.top'), more = document.getElementById('more');
  if (!top || !more) return;
  const on = () => top.classList.toggle('solid', more.getBoundingClientRect().top < 60);
  addEventListener('scroll', on, { passive: true }); on();
})();
