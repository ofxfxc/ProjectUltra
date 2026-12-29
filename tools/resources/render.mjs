/** @file 利用真实的 Canvas 和 Web Audio 渲染项目自己的资源。 */
import { build } from 'esbuild'
import { openChrome } from '../chrome.mjs'
import { importAseprite } from '../../src/author/index.ts'
import { Animator } from '../../src/engine/index.ts'

/** @brief 将渲染结果逐件交给调用方，接收端控制文件名和写入范围。 */
export async function render(save) {
  const { outputFiles } = await build({
    stdin: {
      contents:
        "export {cast} from './tools/resources/cast.ts'; export {audio} from './tools/resources/audio.ts'",
      resolveDir: process.cwd(),
    },
    platform: 'browser',
    format: 'iife',
    globalName: 'resources',
    bundle: true,
    write: false,
  })
  const browser = await openChrome()
  try {
    const page = await browser.newPage()
    await page.context().setOffline(true)
    await page.addScriptTag({ content: outputFiles[0].text })
    const { names, sounds, tempo } = await page.evaluate(() => ({
      names: resources.cast.names,
      sounds: resources.audio.sounds,
      tempo: resources.audio.tempo,
    }))
    const sprites = [],
      audio = []
    for (const name of names) {
      const { sheet, base64 } = await page.evaluate(async (id) => {
        const entry = resources.cast.render(id)
        const png = new Image()
        png.src = 'data:image/png;base64,' + entry.base64
        await png.decode()
        const size = entry.sheet.meta.size
        if (png.naturalWidth !== size.w || png.naturalHeight !== size.h)
          throw Error('图集尺寸错误 ' + id)
        return entry
      }, name)
      const clips = importAseprite(sheet)
      new Animator(clips, Object.keys(clips)[0])
      const src = 'sprites/' + name + '.png'
      const path = 'sprites/' + name + '.json'
      await save(src, Buffer.from(base64, 'base64'))
      await save(path, sheet)
      sprites.push({
        name,
        src,
        path,
        anchor: sheet.meta.anchor,
        frames: sheet.frames.length,
        tags: Object.keys(clips),
      })
    }
    for (const type of ['effects', 'voices', 'tracks'])
      for (const value of sounds[type]) {
        const { base64, ...meta } = await page.evaluate(
          ({ type, value }) => {
            const { audio } = resources
            if (type === 'voices') return audio.voice(value)
            if (type === 'effects') return audio.effect(value)
            return audio.track(value)
          },
          { type, value },
        )
        const name = type === 'voices' ? value.id + '-' + value.variant : value
        const src = type + '/' + name + '.wav'
        if (type === 'tracks' && meta.frames !== Math.round(((256 * 15) / tempo[name]) * meta.rate))
          throw Error(name + ' 循环点不在整小节结尾')
        await save(src, Buffer.from(base64, 'base64'))
        const info = type === 'tracks' ? { bpm: tempo[name] } : type === 'voices' ? value : {}
        audio.push({ type, name, src, ...info, ...meta })
      }
    return { sprites, audio }
  } finally {
    await browser.close()
  }
}
