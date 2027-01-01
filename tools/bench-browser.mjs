/** @file Chromium 真实 Canvas 场景。以 requestAnimationFrame 采样主线程和帧间隔。 */
import { args, counts as sizes, log } from './bench-output.mjs'
import { build } from 'esbuild'
import { openChrome } from './chrome.mjs'
import assert from 'node:assert/strict'

const batch = !args.includes('--plain')
const counts = sizes(true)
const frames = 180
const warmup = 60
const { outputFiles } = await build({
  stdin: {
    contents: `
    import {scenario,simulate,summarize} from './tools/stress.mjs'
    import {drawArena} from './src/player/arena/view.ts'
    const c = document.querySelector('canvas').getContext('2d')
    c.imageSmoothingEnabled=false
    const frame=()=>new Promise(requestAnimationFrame)
    window.measure=async({count,frames,warmup,batch})=>{
      const costs=[],intervals=[],physics=[],draw=[]
      const arena=scenario(count)
      let last=await frame()
      for(let n=-warmup;n<frames;n++){
        const now=await frame()
        const t=performance.now()
        simulate(arena,n)
        const sim=performance.now()
        drawArena(c,arena,{batch})
        const end=performance.now()
        if(n>=0){
          intervals.push(now-last)
          costs.push(end-t)
          physics.push(sim-t)
          draw.push(end-sim)
        }
        last=now
      }
      return {count,live:arena.bullets.length,time:arena.time,
        physics95:summarize(physics).p95Ms, draw95:summarize(draw).p95Ms,
        ...summarize(costs),
        fps:+(1000*frames/intervals.reduce((a,b)=>a+b,0)).toFixed(1),
        over25ms:intervals.filter(n=>n>25).length}
    }
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  write: false,
})
const browser = await openChrome()
try {
  const page = await browser.newPage({ viewport: { width: 768, height: 432 } })
  await page.setContent('<body style="margin:0"><canvas width="768" height="432"></canvas>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const title =
    'Chromium ' +
    browser.version() +
    ' · 768×432 · ' +
    frames +
    ' frames after ' +
    warmup +
    ' warmup · physics + canvas · batch=' +
    batch
  const results = []
  for (const count of counts) {
    const result = await page.evaluate((params) => window.measure(params), {
      count,
      frames,
      warmup,
      batch,
    })
    assert.equal(result.live, count)
    assert.ok(Math.abs(result.time - (frames + warmup) / 60) < 1e-6)
    results.push(result)
  }
  log(title, results, {
    runtime: 'chromium',
    version: browser.version(),
    viewport: '768x432',
    warmup,
    frames,
    batch,
  })
} finally {
  await browser.close()
}
