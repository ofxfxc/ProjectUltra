import assert from 'node:assert/strict'
import { test } from 'node:test'
import { executablePath, openChrome } from '../tools/chrome.mjs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import * as api from '../src/player/audio.ts'
import { tempo, playStep } from '../src/player/sound/music.ts'
import { voicePCM, voices as profiles, VoiceBank } from '../src/player/sound/voice.ts'
import { patches, effect } from '../src/player/sound/effects.ts'

const cues = [...Object.keys(patches), 'talk']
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

test('自定义合成片段和录音整组校验，未解锁不会提前创建音频设备', () => {
  const drop = ['sine', 760, 112, 0.24, 0.15]
  assert.equal(api.playEffect([drop]), false)
  assert.equal(api.playEffect({ buffer: { duration: 0.18 } }), false)
  assert.throws(() => api.playEffect({ buffer: { duration: 0.18 }, rate: -1 }), RangeError)
  for (const invalid of [
    ['bad', 1, 1, 1, 1],
    ['noise', 0, 1, 1, 1],
    [...drop, -2],
    [...drop, 0, 2],
    [...drop, 0, 0, NaN],
  ]) {
    assert.throws(() => api.playEffect([drop, invalid]), RangeError)
  }
})

test('全部乐曲循环及全部对话声线的音色参数有效', () => {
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
  profiles.forEach((style) => {
    const pcm = voicePCM(style, 0)
    assert.ok(pcm.every((x) => Number.isFinite(x) && Math.abs(x) < 0.4))
    assert.ok(Math.abs(pcm[0]) < 0.001 && Math.abs(pcm.at(-1)) < 0.001)
    assert.deepEqual(pcm, voicePCM(style))
    assert.notDeepEqual(pcm, voicePCM(style, 1))
    voices.add(JSON.stringify(pcm))
  })
  assert.equal(voices.size, profiles.length)
  assert.equal(voices.size, 16)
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
        export { Bus, mixer } from './sound/synth.ts'
        export {VoiceBank,voices} from './sound/voice.ts'`,
        resolveDir: fileURLToPath(new URL('../src/player', import.meta.url)),
      },
      bundle: true,
      format: 'iife',
      globalName: 'audio',
      write: false,
    })
    const browser = await openChrome()
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.context().setOffline(true)
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      // 错开 51 帧进入第二个 128 帧的音频块。换起音点不能借来振荡器默认的 440 Hz。
      const attack = await page.evaluate(async () => {
        async function sample(offset) {
          const ctx = new OfflineAudioContext(1, 2400, 44100)
          new audio.Bus(ctx.destination, 2).play(offset / 44100, ['sine', 1684, 1670, 0.28, 0.1])
          return (await ctx.startRendering()).getChannelData(0).slice(offset, offset + 480)
        }
        const [a, b] = await Promise.all([sample(0), sample(179)])
        let ab = 0,
          aa = 0,
          bb = 0
        for (let i = 0; i < a.length; i++) {
          ab += a[i] * b[i]
          aa += a[i] ** 2
          bb += b[i] ** 2
        }
        return ab / Math.sqrt(aa * bb)
      })
      assert.ok(attack > 0.998, '滑音起点相似度 ' + attack)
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
        const bank = new audio.VoiceBank()
        for (let i = 0; i < audio.voices.length; i++) {
          stats['voice' + i] = await render(0.9, (b) => {
            bank.reset()
            for (let k = 0; k < 8; k++) bank.play(b.dialogue, k * 0.1, i)
          })
        }
        const decoder = new OfflineAudioContext(1, 24000, 24000)
        const sample = decoder.createBuffer(1, 2400, 24000)
        const wave = sample.getChannelData(0)
        for (let i = 0; i < wave.length; i++) wave[i] = Math.sin(i * 0.12) * 0.15
        bank.set(41, { samples: [sample], rates: [0.95, 1.08] })
        stats.sample = await render(0.35, (b) => {
          bank.play(b.dialogue, 0, 41)
          bank.play(b.dialogue, 0.17, 41)
        })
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
          bank.play(b.dialogue, 0, 2)
          b.dialogue.stop()
          b.effects.stop()
          b.score.stop()
        })
        return { stats, silent }
      })
      const entries = Object.entries(result.stats)
      assert.equal(entries.length, cues.length + Object.keys(tempo).length + profiles.length + 2)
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
        window.firstClock = () => [...intervals][0]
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
        const passage = audio.composeLoop({ bpm: 172, steps: 5, repeatFrom: 2 }, (at) => {
          at(0, 'start', ['sine', 410, 400, 0.08, 0.1])
          at(2, 'drum', ['triangle', 370, 180, 0.115, 0.14])
          at(3, 'flute', ['chip', 240, 230, 0.115, 0.08])
        })
        audio.music(passage)
        const same = window.firstClock()
        const solo = audio.arrangeLoop(passage, { flute: 0 })
        for (let i = 0; i < 100; i++) audio.music(i % 2 ? solo : passage)
        if (!same || window.firstClock() !== same || window.clockCount() !== 1)
          throw Error('编配切换重启了音乐时钟')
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
test('自定义声线、限流、缓存、采样轮播和解码错误回滚', async () => {
  const bank = new VoiceBank(),
    calls = []
  let count = 0
  const bus = {
    buffer(data, rate) {
      count++
      return { data, rate }
    },
    sample(...args) {
      calls.push(args)
    },
  }
  const custom = { ...profiles[3], pitch: 123, interval: 0.09 }
  bank.set(42, custom)
  assert.ok(bank.play(bus, 0, 42))
  assert.equal(bank.play(bus, 0.06, 42), false)
  assert.equal(calls.length, 1)
  for (let j = 1; j < 12; j++) assert.ok(bank.play(bus, j * 0.1, 42))
  assert.equal(count, 6)
  assert.equal(calls[0][1], calls[6][1])
  assert.deepEqual(calls[0][1].data, voicePCM(custom))
  bank.remove(42)
  bank.play(bus, 2, 42)
  assert.deepEqual(calls.at(-1)[1].data, voicePCM(profiles[0]))
  const samples = [{ duration: 0.11 }, { duration: 0.25 }]
  bank.set(42, { samples, rates: [0.8, 0.9], gain: 0.4 })
  assert.ok(bank.play(bus, 2.04, 42))
  assert.ok(bank.play(bus, 2.12, 42))
  assert.deepEqual(calls.at(-2), [2.04, samples[0], 0.4, 0.8])
  assert.deepEqual(calls.at(-1), [2.12, samples[1], 0.4, 0.9])
  const fail = {
    decodeAudioData() {
      return Promise.reject(new Error('格式不支持'))
    },
  }
  await assert.rejects(() => bank.decode(42, fail, [new ArrayBuffer(10)]))
  assert.ok(bank.play(bus, 2.2, 42))
  assert.equal(calls.at(-1)[1], samples[0])
  assert.throws(() => bank.set(5, { ...custom, formants: [0, 1] }), RangeError)
  assert.throws(() => bank.set(-1, custom), RangeError)
  assert.throws(() => bank.set(17, { samples: [] }), RangeError)
  assert.throws(() => bank.set(17, { samples, rates: [0] }), RangeError)
  assert.throws(() => voicePCM(custom, 999, 100000000), RangeError)
})

test('声库预检不会把缺少的编号算成默认音色，余响配置独立于作者输入', () => {
  const bank = new VoiceBank()
  for (const id of [-1, 0.5, profiles.length, NaN]) assert.equal(bank.has(id), false)
  for (const id of profiles.keys()) assert.ok(bank.has(id))
  const dry = { ...profiles[1] }
  const ring = [1120, 0.7, 0.04]
  const wet = { ...dry, ring }
  const a = voicePCM(wet)
  assert.notDeepEqual(a, voicePCM(dry))
  assert.deepEqual(voicePCM({ ...dry, ring: [4100, 0.7, 0.04] }, 0, 8000), voicePCM(dry, 0, 8000))
  bank.set(87, wet)
  assert.ok(bank.has(87))
  ring[0] = -1
  assert.ok(bank.play({ buffer: (data) => data, sample: (_, data) => assert.deepEqual(data, a) }, 0, 87))
  for (const value of [ring, [], [1000, 2, 0.03], [1000, 0.7, NaN]]) {
    assert.throws(() => bank.set(87, { ...wet, ring: value }), RangeError)
  }
  bank.remove(87)
  assert.equal(bank.has(87), false)
})
