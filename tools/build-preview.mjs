// Makes assets/preview.png, the picture shown when someone shares the game's link: the icon's globe with the game's name.
// Run it after build-icon.mjs, from the same folder. See tools/README.md.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const need = createRequire(process.cwd() + '/'), pw = await import(pathToFileURL(need.resolve('playwright')).href), chromium = pw.chromium || pw.default.chromium;
const at = p => fileURLToPath(new URL('../' + p, import.meta.url)), css = readFileSync(at('src/app.css'), 'utf8'), color = n => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]+)`))[1];
const font = (name, weight, file) => `@font-face{font-family:${name};font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(at(`assets/fonts/${file}.woff2`)).toString('base64')})}`;
const badge = c => `<i style="background:${color(c)}"></i>`;

const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 1200, height: 630}});
await page.setContent(`<style>${font('Title', 800, 'alegreya-sans-sc-latin-800-normal')}${font('Text', 500, 'alegreya-sans-latin-500-normal')}
body{margin:0;width:1200px;height:630px;background:${color('page')};color:#fff;display:flex;align-items:center;gap:36px;padding:0 60px;box-sizing:border-box}
svg{width:500px;height:500px;flex:none} h1{font:800 98px/.95 Title;margin:0 0 24px} p{font:500 40px/1.25 Text;margin:0 0 34px;text-wrap:balance;color:#e4f3f7} i{display:inline-block;width:52px;height:52px;border-radius:50%;margin-right:14px;border:4px solid ${color('deepink')}}</style>
${readFileSync(at('assets/icons/globe.svg'), 'utf8')}<div><h1>World Geography Quiz</h1><p>Learn the whole world, one map at a time.</p>${['africa', 'europe', 'asia', 'oceania', 'namerica', 'samerica'].map(badge).join('')}</div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({path: at('assets/preview.png')});
await browser.close();
