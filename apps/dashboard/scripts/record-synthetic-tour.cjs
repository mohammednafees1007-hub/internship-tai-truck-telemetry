// Optional authoring tool. Install Playwright and its FFmpeg encoder before running.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs/promises'),path=require('node:path');
(async()=>{
 const out=path.resolve('output/demo-recordings'),temp=path.join(out,'capture');await fs.mkdir(temp,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.EDGE_BINARY||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const context=await browser.newContext({viewport:{width:1600,height:1100},recordVideo:{dir:temp,size:{width:1600,height:1100}}});
 const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
 try {
  await page.goto('http://localhost:3001/truck-tracking/');
  await page.getByRole('button',{name:'Play demo',exact:true}).click();
  // Waits in bounded pieces so progress remains available while the whole sequence records.
  for(let n=0;n<13;n++){
   await page.waitForTimeout(10000);
   const status=await page.getByRole('region',{name:'Recorded demo player'}).getByRole('status').innerText();
   console.log(`Walkthrough recording: ${status}`);
  }
  await page.getByRole('region',{name:'Recorded demo player'}).getByRole('status').filter({hasText:'ENDED'}).waitFor({timeout:8000});
  if(errors.length)throw Error(errors.join('\n'));
  const video=page.video();await context.close();await video.saveAs(path.join(out,'project-walkthrough.webm'));await video.delete();
  console.log('Saved synthetic video: output/demo-recordings/project-walkthrough.webm');
 } finally {await context.close().catch(()=>{});await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
