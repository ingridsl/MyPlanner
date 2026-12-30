const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const assert = require('node:assert/strict')
;(async()=>{
  const server = spawn('python',['-c',`import planner, tempfile
with tempfile.TemporaryDirectory() as folder:
    planner.DB = planner.Path(folder) / 'test.sqlite3'
    planner.initialize()
    http = planner.ThreadingHTTPServer(('127.0.0.1',0),planner.Planner)
    print(http.server_port,flush=True)
    http.serve_forever()`],{windowsHide:true,stdio:['ignore','pipe','inherit']})
  let browser
  try{
    const port = await new Promise((resolve,reject)=>{
      server.stdout.once('data',data=>resolve(Number(data)))
      server.once('exit',()=>reject(Error('Servidor indisponível')))
    })
    browser=await chromium.launch({channel:'msedge'})
    assert.equal(server.exitCode,null)
    const page=await browser.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror',console.error)
    await page.goto('http://127.0.0.1:'+port)
    const click = text=>page.getByText(text,{exact:true}).click()
    await click('Novo compromisso')
    await page.locator('input:not([type])').fill('Passeio')
    await click('Salvar')
    await page.getByLabel('Concluir',{exact:true}).click()
    await page.getByText('1 de 1 concluídos').waitFor()
    await page.reload()
    await click('Passeio')
    await page.locator('input:not([type])').fill('Passeio no parque')
    await click('Salvar')
    await page.setViewportSize({width:360,height:800})
    await click('Passeio no parque')
    page.once('dialog',d=>d.accept())
    await click('Excluir')
    await page.getByText('Dia livre!').waitFor()
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=360))
    console.log('OK')
  }finally{server.kill();await browser?.close()}
})()
