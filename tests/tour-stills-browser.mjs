/** @file 解码原图和大图，核对每个像素、对应帧和失败输出。 */
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readAlbum } from '../tools/tour/evidence.mjs'
import { record } from '../tools/tour/output.mjs'
import { digest } from '../tools/tour/runner.mjs'

async function samePixels(page, original, large, scale) {
  return page.evaluate(
    async ([a, b, factor]) => {
      const pixels = async (value, k) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + value
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        if (c.width !== k * 768 || c.height !== k * 432) throw Error('画面大小不符')
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0)
        return new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer)
      }
      const [s, t] = await Promise.all([pixels(a, 1), pixels(b, factor)])
      for (let y = 0; y < factor * 432; y++)
        for (let x = 0; x < factor * 768; x++)
          if (s[Math.floor(y / factor) * 768 + Math.floor(x / factor)] !== t[y * 768 * factor + x])
            return [x, y]
      return true
    },
    [original.toString('base64'), large.toString('base64'), scale],
  )
}

export async function stillsBrowser(browser, packed, locked, reference) {
  const root = await mkdtemp(join(tmpdir(), 'stills-'))
  const page = await browser.newPage()
  try {
    const { dir, run } = await record(browser, packed, locked, root, { shotScale: 3 })
    assert.deepEqual(run, reference)
    const read = (file) => readFile(join(dir, file))
    const sheet = JSON.parse(await read('stills.json'))
    assert.deepEqual(
      { ...sheet, shots: sheet.shots.length },
      {
        format: 'ultra.stills/1',
        html: run.html,
        locale: locked.locale,
        width: 2304,
        height: 1296,
        scale: 3,
        shots: run.shots.length,
      },
    )
    const sums = String(await read('SHA256SUMS'))
      .trim()
      .split('\n')
    for (const [index, s] of sheet.shots.entries()) {
      const { frame, index: step, file, sha256 } = run.shots[index]
      assert.equal(s.index, step)
      assert.equal(s.frame, frame)
      assert.equal(s.source, 'screens/' + file)
      assert.equal(s.file, 'stills-3x/' + file)
      assert.equal(s.sourceSha256, sha256)
      const [a, b] = await Promise.all([read(s.source), read(s.file)])
      assert.equal(digest(a), sha256)
      assert.equal(digest(b), s.sha256)
      assert.ok(sums.includes(s.sha256 + '  ' + s.file))
      assert.equal(await samePixels(page, a, b, 3), true)
    }
    assert.ok(sums.includes(digest(await read('stills.json')) + '  stills.json'))
    assert.deepEqual(
      (await readdir(join(dir, 'stills-3x'))).sort(),
      run.shots.map((s) => s.file),
    )
    const failed = await record(
      browser,
      packed,
      { ...locked, steps: [locked.steps[0], { frames: 1, expect: { room: 'missing' } }] },
      root,
      { shotScale: 2 },
    )
    assert.match(failed.run.error, /画面不符/)
    assert.equal(failed.run.shots.length, 2)
    assert.ok(!(await readdir(failed.dir)).some((p) => p.includes('stills')))
    assert.doesNotMatch(await readFile(join(failed.dir, 'SHA256SUMS'), 'utf8'), /stills/)
    await assert.rejects(() => readAlbum(failed.dir), /途中停止/)
    const source = await readAlbum(dir)
    const edit = structuredClone(locked)
    delete edit.steps[0].shot
    edit.steps[1].shot = 'New'
    edit.steps.at(-2).shot = 'Changed'
    edit.steps.pop()
    const good = await record(browser, packed, edit, root, { reference: source, shotScale: 2 })
    const proof = JSON.parse(await readFile(join(good.dir, 'reference.json'), 'utf8'))
    assert.equal(proof.manifest, digest(await read('SHA256SUMS')))
    assert.equal(proof.checked, 2)
    assert.deepEqual(
      proof.images.map((r) => r.original),
      [null, '002.png'],
    )
    // 模拟一次相同输入和标记、原图却不同的重演。最早的差异落在未选入宣传图的第一步。
    source.run.shots[0].sha256 = '0'.repeat(64)
    const drift = await record(browser, packed, edit, root, { reference: source, shotScale: 2 })
    assert.match(drift.run.error, /第 1 步.*原图不符/)
    assert.equal(drift.run.shots.length, 1)
    assert.equal(drift.run.shots[0].index, 1)
    assert.ok(!(await readdir(drift.dir)).some((f) => f.includes('stills') || f === 'reference.json'))
    console.log('PASS 参考相册原图、实机大图逐像素校验与失败路线隔离')
  } finally {
    await page.close()
    await rm(root, { recursive: true, force: true })
  }
}
