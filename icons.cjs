const { chromium } = require('playwright-core')
const fs = require('fs')
;(async () => {
  const browser = await chromium.launch({channel:'msedge'})
  const page = await browser.newPage()
  await page.setContent('<style>body{margin:0}</style>'+fs.readFileSync('public/icon.svg','utf8'))
  for(const size of [192,512,256]){
    await page.setViewportSize({width:size,height:size})
    const png = await page.screenshot({omitBackground:true})
    if(size!==256) fs.writeFileSync('public/'+size+'.png',png)
    else {
      const header = Buffer.from('00000100010000000000010020000000000016000000','hex')
      header.writeUInt32LE(png.length,14)
      fs.writeFileSync('public/planner.ico',Buffer.concat([header,png]))
    }
  }
  await browser.close()
})()
