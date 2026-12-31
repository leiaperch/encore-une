// Refait les icônes à partir du modèle 3D. Usage : npm start, puis PORT=8080 node tools/icones.cjs (Playwright requis).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), M = 'android/app/src/main/res/mipmap-xxxhdpi/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.route('**/src/main.js', (r) => r.abort());
  await p.goto(`http://localhost:${process.env.PORT || 8080}/`);
  // [fichier, taille, fond, part occupée par la tête]
  for (const [f, s, fond, k] of [['icons/icone-180.png', 180, 1, 0.98], ['icons/icone-192.png', 192, 1, 0.98], ['icons/icone-512.png', 512, 1, 0.86], [`${M}ic_launcher.png`, 192, 1, 0.98], [`${M}ic_fond.png`, 432, 1, 0], [`${M}ic_dessin.png`, 432, 0, 0.66]]) {
    const d = await p.evaluate(async ([s, fond, k]) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d');
      if (fond) { c.fillStyle = '#fff3e4'; c.fillRect(0, 0, s, s); c.fillStyle = '#e2504a'; for (let i = 0; i < 6; i++) c.fillRect(((i * 2 + 0.5) / 11) * s, 0, s / 11, s); }
      if (k) { const { frimousse } = await import('/src/studio.js'); const n = Math.round(s * k); c.drawImage(frimousse(n, n), (s - n) / 2, (s - n) * (k < 0.7 ? 0.5 : 1)); }
      return cv.toDataURL('image/png');
    }, [s, fond, k]);
    fs.writeFileSync(path.join(R, f), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();
