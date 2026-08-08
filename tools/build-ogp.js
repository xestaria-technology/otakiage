// OGP画像(1200×630)と apple-touch-icon(180×180)を生成する。
//
//   npm i puppeteer && node tools/build-ogp.js
//
// tools/ogp-template.html を puppeteer で開いて撮影する。Pillow で描いていた頃と違い、
// 鳥居SVGとデザイントークンを index.html から複製するだけで座標が合うため、
// 「本体とOGPで鳥居の形がずれる」事故が起きない。
//
// 注意: Webフォント(Shippori Mincho / Noto Sans JP)の読み込み待ちが要る。
// document.fonts.ready を await しないとフォールバック書体で描画される。
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT = path.resolve(__dirname, '..');
const TEMPLATE = path.join(__dirname, 'ogp-template.html');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
           '--font-render-hinting=none', '--force-color-profile=srgb'],
  });

  // ---- ogp.png (1200×630) ----
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.goto('file://' + TEMPLATE, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await sleep(500);

  const ogp = path.join(ROOT, 'ogp.png');
  await page.screenshot({ path: ogp });
  console.log('  ✓ ogp.png', `(${(fs.statSync(ogp).size / 1024).toFixed(0)} KB)`);

  // ---- apple-touch-icon.png (180×180) ----
  // 鳥居だけを正方形に切り出す。OGPの縮小ではなく専用の描画にする
  const icon = await browser.newPage();
  await icon.setViewport({ width: 180, height: 180, deviceScaleFactor: 2 });
  await icon.setContent(`<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{width:180px;height:180px;background:#0a0d13;overflow:hidden}
    .box{width:180px;height:180px;display:flex;align-items:center;justify-content:center;position:relative;
         background:radial-gradient(80% 80% at 50% 108%, rgba(216,79,22,0.34) 0%, rgba(10,13,19,0) 62%)}
    /* SVGに drop-shadow を掛けると影が矩形に落ちるため、背後の灯りは擬似要素で作る */
    .box::before{content:"";position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);
         width:170px;height:170px;border-radius:50%;
         background:radial-gradient(circle, rgba(216,79,22,0.34) 0%, rgba(10,13,19,0) 68%)}
    svg{width:126px;height:auto;position:relative}
  </style></head><body><div class="box">
    <svg viewBox="0 0 200 150" fill="none">
      <rect x="38" y="56" width="124" height="9" fill="#a63a0c"/>
      <path d="M47.5,33 L56.5,33 L53.5,146 L42.5,146 Z" fill="#b8410f"/>
      <path d="M143.5,33 L152.5,33 L157.5,146 L146.5,146 Z" fill="#b8410f"/>
      <rect x="41" y="31.5" width="22" height="5" rx="1" fill="#c04510"/>
      <rect x="137" y="31.5" width="22" height="5" rx="1" fill="#c04510"/>
      <rect x="96" y="34" width="8" height="23" fill="#8a3208"/>
      <path d="M22,21.6 Q100,32.4 178,21.6 L178,30 Q100,40.8 22,30 Z" fill="#c04510"/>
      <path d="M12,12 Q100,24 188,12 L188,21 Q100,33 12,21 Z" fill="#d84f16"/>
    </svg>
  </div></body></html>`, { waitUntil: 'load' });
  await sleep(200);

  const iconPath = path.join(ROOT, 'apple-touch-icon.png');
  await icon.screenshot({ path: iconPath });
  console.log('  ✓ apple-touch-icon.png', `(${(fs.statSync(iconPath).size / 1024).toFixed(0)} KB)`);

  await browser.close();
})().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
