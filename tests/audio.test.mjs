import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import * as api from '../src/player/audio.ts'
import { tempo, playStep } from '../src/player/sound/music.ts'
import { patches, effect } from '../src/player/sound/effects.ts'

const cues = [...Object.keys(patches), 'talk']
const executablePath =
  process.env.CHROME_PATH ||
  ['/usr/bin/chromium', '/usr/bin/google-chrome', chromium.executablePath()].find(existsSync)

test('无音频设备时保留静音模式，全部场景和音效均可安全触发', () => {
  const required =
    'move ok back menu error pulse attack foeHit evade freeze critical hit heal magic spare defend graze shoot jump encounter win lose step save buy equip door chest talk'.split(
      ' ',
    )
  for (const name of required) assert.ok(cues.includes(name), '缺少音效 ' + name)
  api.unlock()
  for (const cue of cues) api.sfx(cue)
  for (const scene of Object.keys(tempo)) api.music(scene)
  api.pauseAudio(true)
  assert.equal(api.toggleAudio(), false)
  api.pauseAudio(false)
  assert.equal(api.toggleAudio(), true)
  api.disposeAudio()
})

test('四首完整乐曲循环及五种对话声线的音色参数有效', () => {
  let tones = []
  const bus = {
    play(time, tone) {
      tones.push([time, ...tone])
    },
  }
  for (const scene of Object.keys(tempo)) {
    tones = []
    for (let i = 0; i < 256; i++) playStep(bus, scene, i, (i * 15) / tempo[scene])
    assert.ok(tones.length > 120)
    for (const [time, , start, end, length, gain] of tones) {
      assert.ok(Number.isFinite(time) && start > 0 && end > 0 && length > 0 && gain > 0 && gain < 1)
    }
    tones = []
    playStep(bus, scene, 0, 0)
    const first = tones
    tones = []
    playStep(bus, scene, 256, 0)
    assert.deepEqual(tones, first)
  }
  const voices = new Set()
  for (let i = 0; i < 5; i++) {
    tones = []
    effect(bus, 0, 'talk', i)
    voices.add(JSON.stringify(tones))
  }
  assert.equal(voices.size, 5)
})

test(
  'Chromium 离线渲染全部音效、配乐和混音，检查能量、峰值、静音和复用',
  {
    skip: executablePath ? false : '请设置 CHROME_PATH 指向本机 Chromium',
  },
  async () => {
    const bundle = await build({
      stdin: {
        contents: `
        export * from './audio.ts'
        export { effect, patches } from './sound/effects.ts'
        export { playStep, tempo } from './sound/music.ts'
        export { mixer } from './sound/synth.ts'`,
        resolveDir: fileURLToPath(new URL('../src/player', import.meta.url)),
      },
      bundle: true,
      format: 'iife',
      globalName: 'audio',
      write: false,
    })
    const browser = await chromium.launch({ executablePath, headless: true })
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.context().setOffline(true)
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      const result = await page.evaluate(async () => {
        async function render(seconds, feed) {
          const rate = 24000
          const c = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
          // 离线一次性预约两小节，测试容量高于实时约 110 毫秒的预约窗口。
          const buses = audio.mixer(c, 256)
          feed(buses)
          const buffer = await c.startRendering()
          let sum = 0,
            peak = 0
          for (let channel = 0; channel < 2; channel++) {
            const samples = buffer.getChannelData(channel)
            for (const sample of samples) {
              sum += sample * sample
              peak = Math.max(peak, Math.abs(sample))
            }
          }
          return { rms: Math.sqrt(sum / (2 * buffer.length)), peak }
        }
        const stats = {}
        for (const name of [...Object.keys(audio.patches), 'talk']) {
          stats[name] = await render(1.6, (b) => audio.effect(b.effects, 0, name))
        }
        for (const [name, bpm] of Object.entries(audio.tempo)) {
          const unit = 15 / bpm
          stats[name] = await render(unit * 32, (b) => {
            for (let i = 0; i < 32; i++) audio.playStep(b.score, name, (240 + i) % 256, unit * i)
          })
        }
        stats.mixed = await render(1.5, (b) => {
          for (const name of Object.keys(audio.patches)) audio.effect(b.effects, 0, name)
          audio.playStep(b.score, 'boss', 0, 0)
        })
        const silent = await render(1, (b) => {
          audio.effect(b.effects, 0, 'win')
          audio.playStep(b.score, 'battle', 0, 0)
          b.effects.stop()
          b.score.stop()
        })
        return { stats, silent }
      })
      const entries = Object.entries(result.stats)
      assert.equal(entries.length, cues.length + 5)
      for (const [name, { rms, peak }] of entries) {
        assert.ok(rms > 0.0004 && peak < 1, name + ': rms=' + rms + ' peak=' + peak)
      }
      assert.deepEqual(result.silent, { rms: 0, peak: 0 })
      assert.equal(new Set(cues.map((name) => result.stats[name].rms)).size, cues.length)
      console.log(
        'Web Audio',
        entries.length,
        '组音频，最低 RMS',
        Math.min(...entries.map(([, v]) => v.rms)).toFixed(5),
        '最大峰值',
        Math.max(...entries.map(([, v]) => v.peak)).toFixed(5),
      )

      // 真实用户手势解锁，检查重复请求不累积时钟，静音、暂停与释放会停止调度。
      await page.evaluate(() => {
        const intervals = new Set()
        const start = window.setInterval,
          stop = window.clearInterval
        window.setInterval = (callback, ms) => {
          const id = start(callback, ms)
          intervals.add(id)
          return id
        }
        window.clearInterval = (id) => {
          intervals.delete(id)
          stop(id)
        }
        window.clockCount = () => intervals.size
        audio.music('battle')
        window.addEventListener('pointerdown', audio.unlock, { once: true })
      })
      await page.mouse.click(30, 30)
      await page.waitForFunction(() => window.clockCount() === 1, null, { timeout: 5000 })
      const counts = await page.evaluate(() => {
        const state = []
        for (let i = 0; i < 100; i++) {
          audio.music('battle')
          audio.sfx('graze')
        }
        state.push(window.clockCount())
        audio.music('quiet')
        audio.setMix(0.5, 0.8)
        state.push(window.clockCount())
        audio.pauseAudio(true)
        state.push(window.clockCount())
        audio.pauseAudio(false)
        state.push(window.clockCount())
        audio.toggleAudio()
        state.push(window.clockCount())
        audio.toggleAudio()
        state.push(window.clockCount())
        audio.music('off')
        state.push(window.clockCount())
        audio.music('boss')
        audio.disposeAudio()
        state.push(window.clockCount())
        return state
      })
      assert.deepEqual(counts, [1, 1, 0, 1, 0, 1, 0, 0])
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  },
)
