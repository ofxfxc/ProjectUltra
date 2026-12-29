import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { openChrome, executablePath } from '../tools/chrome.mjs'
import { decodeAudio, setEffect, music, disposeAudio } from '../src/player/audio.ts'
import { LoopCursor, recordings } from '../src/player/sound/recordings.ts'

const track = { buffer: { duration: 10, sampleRate: 48000 }, loopStart: 2, loopEnd: 6 }

test('前奏只播一次。暂停、恢复、重复同步和静音不引入额外循环或计时', () => {
  const calls = []
  const bus = { loop: (...args) => calls.push(args) }
  const clock = new LoopCursor()
  clock.start(bus, track, 1)
  clock.start(bus, track, 1.4)
  clock.pause(track, 1.75)
  clock.pause(track, 4.5)
  clock.start(bus, track, 12)
  clock.pause(track, 27)
  clock.start(bus, track, 30)
  clock.reset()
  clock.start(bus, track, 33)
  assert.deepEqual(
    calls.map((args) => [args[0], ...args.slice(3)]),
    [
      [1, 0, 2, 6],
      [12, 0.75, 2, 6],
      [30, 3.75, 2, 6],
      [33, 0, 2, 6],
    ],
  )
})

test('校验循环端点与素材。无效切换保留已装入音效，解码不会消耗传入的数据', async () => {
  const clip = { buffer: track.buffer, rate: 1.5 }
  setEffect('step', clip)
  assert.throws(() => setEffect('step', { ...clip, rate: 0 }), RangeError)
  assert.throws(() => setEffect('step', { ...clip, gain: NaN }), RangeError)
  assert.equal(recordings.get('step').rate, 1.5)
  setEffect('step')
  assert.ok(!recordings.has('step'))
  for (const patch of [
    { loopEnd: 2 },
    { loopStart: -1 },
    { loopEnd: 11 },
    { loopStart: NaN },
    { gain: 2 },
  ])
    assert.throws(() => music({ ...track, ...patch }), RangeError)
  music(track)
  disposeAudio()
  await assert.rejects(decodeAudio('https://example.invalid/tap.wav'), TypeError)
  await assert.rejects(decodeAudio('data:text/html;base64,AAAA'), TypeError)
  await assert.rejects(decodeAudio(new ArrayBuffer(0)), RangeError)
  const input = new Uint8Array([1, 2, 3])
  const decoder = {
    decodeAudioData(bytes) {
      const data = new Uint8Array(bytes)
      assert.deepEqual([...data], [1, 2, 3])
      data[0] = 55
      return 'ok'
    },
  }
  assert.equal(await decodeAudio(input.buffer, decoder), 'ok')
  assert.equal(input[0], 1)
  assert.equal(await decodeAudio(new Uint8Array([9, 1, 2, 3, 7]).subarray(1, 4), decoder), 'ok')
  assert.equal(await decodeAudio('data:audio/wav;base64,AQID', decoder), 'ok')
})

test(
  '浏览器离线解码微型 WAV，按样点循环，替换音效后仍限流，恢复内置场景时停止录音',
  {
    skip: !executablePath && '请设置 CHROME_PATH',
  },
  async () => {
    const { outputFiles } = await build({
      stdin: {
        contents:
          "export * from './src/player/audio.ts';export {Bus} from './src/player/sound/synth.ts'",
        resolveDir: process.cwd(),
      },
      bundle: true,
      format: 'iife',
      globalName: 'sound',
      write: false,
    })
    const browser = await openChrome()
    try {
      const page = await browser.newPage()
      await page.context().setOffline(true)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addScriptTag({ content: outputFiles[0].text })
      const render = await page.evaluate(async () => {
        // 150 ms 测试信号。前三个区间分别为常量正、负、正，可按样点分辨前奏与循环。
        const hz = 48000,
          part = hz / 20,
          n = 3 * part
        const bytes = new ArrayBuffer(44 + n * 2)
        const view = new DataView(bytes)
        const str = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
        const u32 = (at, v) => view.setUint32(at, v, true)
        const u16 = (at, v) => view.setUint16(at, v, true)
        str(0, 'RIFF')
        u32(4, 36 + 2 * n)
        str(8, 'WAVEfmt ')
        u32(16, 16)
        u16(20, 1)
        u16(22, 1)
        u32(24, hz)
        u32(28, hz * 2)
        u16(32, 2)
        u16(34, 16)
        str(36, 'data')
        u32(40, 2 * n)
        for (let i = 0; i < n; i++)
          view.setInt16(44 + 2 * i, [8192, -16384, 16384][Math.floor(i / part)], true)
        const buffer = await sound.decodeAudio(bytes)
        const ctx = new OfflineAudioContext(1, n * 2, hz)
        const bus = new sound.Bus(ctx.destination, 4)
        bus.loop(0, buffer, 1, 0, 0.05, 0.15)
        const out = await ctx.startRendering()
        const data = out.getChannelData(0)
        window.sample = buffer
        window.launches = []
        const start = AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.buffer === buffer)
            window.launches.push([this.loop, this.loopStart, this.loopEnd, this.playbackRate.value])
          return start.apply(this, args)
        }
        sound.music({ buffer, loopStart: 0.05, loopEnd: 0.15 })
        window.addEventListener('pointerdown', sound.unlock, { once: true })
        return [
          bytes.byteLength,
          buffer.length,
          [0.035, 0.085, 0.135, 0.185, 0.235, 0.285].map((t) => data[Math.round(t * hz)]),
        ]
      })
      assert.deepEqual(render.slice(0, 2), [14444, 7200])
      // 16 位正半轴可能按 32767 或 32768 归一化，允许一个量化单位。循环对应点必须完全一致。
      const levels = [0.25, -0.5, 0.5, -0.5, 0.5, -0.5]
      assert.ok(render[2].every((v, i) => Math.abs(v - levels[i]) <= 1 / 32767))
      assert.deepEqual(render[2].slice(1, 4), render[2].slice(3, 6))
      await page.mouse.click(20, 20)
      await page.waitForFunction(() => window.launches.length > 0)
      const result = await page.evaluate(() => {
        sound.setEffect('step', { buffer: window.sample, rate: 1.5 })
        for (let i = 0; i < 64; i++) {
          sound.music({ buffer: window.sample, loopStart: 0.05, loopEnd: 0.15 })
          sound.sfx('step')
        }
        sound.pauseAudio(true)
        sound.pauseAudio(false)
        sound.music('boss')
        sound.music('off')
        sound.disposeAudio()
        return window.launches
      })
      assert.equal(result.filter((c) => c[0]).length, 2)
      assert.deepEqual(
        result.filter((c) => !c[0]).map((c) => c[3]),
        [1.5],
      )
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  },
)
