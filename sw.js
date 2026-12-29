/* Titan Spending — service worker
   หน้าแอป (index.html): ใช้ของใหม่จาก GitHub ก่อน ถ้าเน็ตช้า/ไม่มีเน็ต ใช้ของที่เก็บไว้ในเครื่อง
   ไอคอน/ไฟล์อื่นของแอป: ใช้ของในเครื่องก่อน · ข้อมูลการเงินไม่ถูกเก็บที่นี่ (ไปหลังบ้านโดยตรงเสมอ) */
const CACHE = 'titan-shell-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './titan-192.png', './titan-512.png', './titan-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('titan-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // หลังบ้าน / Google / ฟอนต์: ไม่ยุ่ง
  if (url.search) return;   // index.html?v=… (เช็กเวอร์ชัน) ไปเน็ตตรง
  const isPage = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (isPage) {
    e.respondWith(new Promise(resolve => {
      let done = false;
      const fromCache = () => caches.match('./index.html').then(r => r || caches.match('./'));
      const timer = setTimeout(() => fromCache().then(r => { if (r && !done) { done = true; resolve(r); } }), 3500);
      fetch(req, { cache: 'no-cache' }).then(res => {
        clearTimeout(timer);
        if (!res || !res.ok) { fromCache().then(r => { if (!done) { done = true; resolve(r || res); } }); return; }   // GitHub ล่ม (5xx/404) → ใช้หน้าที่เก็บไว้ในเครื่อง
        const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy));
        if (!done) { done = true; resolve(res); }
      }).catch(() => { clearTimeout(timer); fromCache().then(r => { if (!done) { done = true; resolve(r || Response.error()); } }); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
