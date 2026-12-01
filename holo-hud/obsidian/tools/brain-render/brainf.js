const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('file://' + process.cwd() + '/brainf.html');
  const mode = process.argv[2];
  if (mode === 'still') {
    for (const t of [0.17, 5]) { await p.evaluate(tt => window.frame(tt), t); await p.screenshot({ path: `bf-${t}.png` }); }
  } else {
    const frames = 320, fps = 20;
    for (let i = 0; i < frames; i++) { await p.evaluate(tt => window.frame(tt), i / fps); await p.screenshot({ path: `bfv/f${String(i).padStart(4, '0')}.png` }); }
  }
  await b.close();
})();
