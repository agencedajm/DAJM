const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const [url,out,w,h]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w||1920,height:+h||1080}});await p.goto(url);await p.waitForTimeout(500);await p.screenshot({path:out});await b.close()})();
