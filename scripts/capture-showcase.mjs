import { chromium } from 'playwright';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
const base = process.env.SHOWCASE_CAPTURE_URL ?? 'http://127.0.0.1:5174/showcase-capture.html';
const executablePath = process.env.PLAYWRIGHT_CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outputDir = path.resolve('public/media/showcase');
const scenes = [['reproduction','bug-reproduction.png'],['diagnosis','root-cause-diagnosis.png'],['replay','browser-replay.png'],['test','test-generation.png'],['repair','ai-code-repair.png'],['verification','verification.png']];
await mkdir(outputDir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox']});
try { for (const [scene,filename] of scenes) {
 console.log('opening',scene);
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
 await page.goto(`${base}?scene=${scene}`,{waitUntil:'load',timeout:60000});
 await page.locator('.capture-heading h1').waitFor({state:'visible',timeout:10000});
 if(scene==='reproduction') await page.evaluate(()=>Array.from(document.querySelectorAll('.cart-item button')).find(button => button.textContent?.trim() === 'Remove')?.click());
 await page.waitForTimeout(500);
 console.log('screenshot',scene, await page.locator('body').evaluate(el=>el.scrollHeight));
 await page.screenshot({path:path.join(outputDir,filename),timeout:60000,animations:'disabled'});
 console.log(filename,(await stat(path.join(outputDir,filename))).size);
 await page.close();
 }} finally {await browser.close();}

