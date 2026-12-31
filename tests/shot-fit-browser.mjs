/** @file 在导入过的原画上运行实际弹体画笔。像素面积和后备形状都必须与预演一致。 */
import assert from 'node:assert/strict'
import { build } from 'esbuild'

export async function checkShotFit(browser, rounds = 1) {
  const p = await browser.newPage()
  try {
    const { outputFiles } = await build({
      stdin: {
        contents: `
    import {createSpriteAsset} from './src/author/art.ts'
    import {EventBus,EventScope} from './src/engine/index.ts'
    import {inkForShots} from './src/chart/painter.ts'
    import {markPicture,pictureKind} from './src/chart/image.ts'
    import {brushes} from './src/player/arena/brushes.ts'
    globalThis.trial=(rounds)=>{
      const bus=new EventBus(), scope=new EventScope(bus,'spec')
      const canvas=document.createElement('canvas')
      canvas.width=64*24
      canvas.height=32*16
      const c=canvas.getContext('2d',{willReadFrequently:true})
      const data=new Uint8Array(16*16*4)
      for(let y=6;y<10;y++) for(let x=2;x<14;x++) data[4*(16*y+x)+3]=255
      const frame=(y,h)=>({duration:.4,value:{x:0,y,w:16,h}})
      const asset=createSpriteAsset({width:16,height:16,data},{
        fly:{frames:[frame(0,16),frame(0,4)],repeat:'loop'}
      })
      inkForShots(JSON.parse(JSON.stringify({sources:[{id:'paper',asset}]}))).setup(scope)
      const brush=brushes(bus).get(pictureKind)
      const style={source:'paper',clip:'fly',turn:'body',draw:'instead',scale:100,rate:100}
      const bullet={x:12,y:8,age:.1,warning:0,angle:0,rule:'normal',shape:{type:'rect',width:24,height:16}}
      const draw=(b)=>brush.draw(bus,{c,bullet:b},()=>fallback++)
      const count=(w=24,h=16)=>{
        const pixels=c.getImageData(0,0,w,h).data
        let size=0
        for(let i=3;i<pixels.length;i+=4) if(pixels[i]) size++
        return size
      }
      let fallback=0
      const areas=[undefined,'contain','stretch'].map(fit=>{
        c.clearRect(0,0,24,16)
        markPicture(bullet,{...style,fit})
        draw(bullet)
        return count()
      })
      draw(Object.assign(bullet,{age:.5}))
      bullet.rule='decoration'
      draw(bullet)
      const fleet=Array.from({length:2048},(_,i)=>{
        const b={...bullet,age:.1,x:i%64*24+12,y:Math.floor(i/64)*16+8}
        markPicture(b,{...style,fit:'stretch'})
        return b
      })
      const samples=[]
      for(let i=0;i<rounds;i++){
        c.clearRect(0,0,canvas.width,canvas.height)
        const start=performance.now()
        for(const b of fleet) draw(b)
        samples.push(performance.now()-start)
      }
      return {areas,fallback,covered:count(canvas.width,canvas.height),smooth:c.imageSmoothingEnabled,samples}
    }`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    })
    await p.addScriptTag({ content: outputFiles[0].text })
    const { areas, fallback, covered, smooth, samples } = await p.evaluate(
      (n) => globalThis.trial(n),
      rounds,
    )
    assert.deepEqual(areas, [48, 24 * 8, 24 * 16])
    assert.equal(fallback, 1)
    assert.equal(covered, 2048 * 24 * 16)
    assert.ok(smooth)
    return samples
  } finally {
    await p.close()
  }
}
