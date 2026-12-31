/** @file 在实际浏览器内对比直接绘制和单纹理填充。小裁片随机边界的黑线很难靠一张预览分辨。 */
import assert from 'node:assert/strict'
import { build } from 'esbuild'

export async function checkBackdrop(browser) {
  const p = await browser.newPage()
  try {
    const { outputFiles } = await build({
      stdin: {
        contents: `
  import {createSpriteAsset} from './src/author/art.ts'
  import {drawBackdrop} from './src/player/battle/backdrop.ts'
  globalThis.testStage=(canvas)=>{
    const c=canvas.getContext('2d',{willReadFrequently:true})
    const data=new Uint8Array([255,0,0,255,0,0,255,255,0,255,0,255,255,255,255,255])
    const frame=(x,w,trim)=>({duration:.5,value:{x,y:0,w,h:1,trim}})
    const a=createSpriteAsset({width:4,height:1,data},{
      checker:{frames:[frame(0,2),frame(2,2)],repeat:'loop'},
      inset:{frames:[frame(2,1,{x:1,y:0,w:2,h:1})],repeat:'loop'}
    })
    const style={clip:'checker',repeat:'both',x:21,y:12,vx:-5,scale:2}
    const four=(x,y,w=1)=>Array.from(c.getImageData(x,y,w,1).data)
    const color=(x,y)=>four(x,y)[3]
    const a0=c.globalAlpha, m0=c.globalCompositeOperation
    drawBackdrop(c,a,style,0)
    const line=four(0,4,768)
    const first=line.slice(0,16)
    const repeat=line.every((value,i)=>value===first[i%16])
    const before=first.every((v,i)=>i%4!==3||v===255)
    const clip=[color(0,271),color(0,272),color(767,271)]
    c.clearRect(0,0,768,432)
    drawBackdrop(c,a,style,0,{x:0,y:0,w:24,h:9})
    const direct=four(0,4,24).every((v,i)=>line[i]===v)
    drawBackdrop(c,a,style,.55)
    const second=four(0,4,4)
    c.clearRect(0,0,768,432)
    drawBackdrop(c,a,{...style,clip:'inset'},0)
    const cropped=[color(0,0),color(1,0),color(2,0),color(3,0)]
    c.clearRect(0,0,768,432)
    drawBackdrop(c,a,{...style,angle:25,spin:-4,opacity:.5},10)
    const corners=[color(0,0),color(0,271),color(767,0),color(767,271)]
    return {clip,first,second,before,repeat,direct,cropped,corners,preserved:a0===c.globalAlpha&&m0===c.globalCompositeOperation&&c.getTransform().isIdentity}
  }`,
        resolveDir: process.cwd(),
      },
      write: false,
      bundle: true,
      format: 'iife',
      target: 'es2020',
    })
    await p.setContent('<canvas width=768 height=432></canvas>')
    await p.addScriptTag({ content: outputFiles[0].text })
    const out = await p.evaluate(() => globalThis.testStage(document.querySelector('canvas')))
    assert.ok(out.preserved && out.direct && out.repeat && out.before, JSON.stringify(out))
    assert.deepEqual(out.clip, [255, 0, 255])
    assert.ok(out.second.every((v, i) => i % 4 !== 1 || v === 255))
    assert.ok(
      out.corners.every((x) => x === 127 || x === 128),
      JSON.stringify(out),
    )
    assert.deepEqual(out.cropped, [0, 255, 255, 0])
    console.log('PASS 小图平铺、裁切原点、动画、旋转视口、透明度、裁剪和状态恢复')
  } finally {
    await p.close()
  }
}
