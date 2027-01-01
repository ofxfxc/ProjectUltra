/** @file 可热卸载的练习室。使用作品的弹谱、情境和运行时，录像只保留在本次剧情实例里。 */
const index = 'user:rehearsal'
const gold = '#ffcf72',
  mint = '#91ffe7',
  white = '#fff6ef'
const words = {
  title: ['弹幕练习室', 'Practice room', '弾幕練習室'],
  note: [
    '练习与剧情分开。C 随时退出。',
    'A separate run. Leave with C.',
    '本編とは別の練習。C で終了。',
  ],
  pick: [
    '选择一段弹幕，试着擦过弹尖。',
    'Pick a pattern. Skim the edge of a shot.',
    '弾幕を選んで、弾のきわをかすめよう。',
  ],
  play: ['开始练习', 'Start', '練習開始'],
  speed: ['播放速度', 'Speed', '速度'],
  repeat: ['上次录像', 'Last run', '前回の記録'],
  none: [
    '打完这一段后可看录像。',
    'Finish this pattern to watch your run.',
    '最後まで遊ぶと記録が残ります。',
  ],
  take: ['Z 接手，从这一帧改走法。', 'Press Z to take over here.', 'Z でこのコマから交代。'],
  again: ['Z 重试    X 回放', 'Z  Retry     X  Replay', 'Z  もう一度     X  再生'],
  end: ['C  选谱', 'C  Back', 'C  戻る'],
  control: ['Z 切换速度', 'Z  Change speed', 'Z で速度変更'],
  mark: ['受击 {hits}  擦弹 {grazes}', 'Hits {hits}   Grazes {grazes}', '被弾 {hits}  かすり {grazes}'],
  live: ['练习', 'LIVE', '練習'],
  replay: ['回放', 'REPLAY', '再生'],
  ready: ['预备', 'Ready', '用意'],
  clear: ['无伤', 'No hits', 'ノーダメージ'],
  finish: ['完成', 'Finish', '完走'],
  changed: ['回放结果与原记录不同', 'Replay differs', '記録と結果が異なります'],
  limit: ['已到录制上限', 'Recording limit', '記録の上限です'],
}
// 保留上一版运行器的静态提示，支持变量的版本自动匹配当前设备。
function prompts(value) {
  return value.replace(
    /\b[ZXC]\b/g,
    (k) => '{bind:key.' + { Z: 'ok', X: 'back', C: 'menu' }[k] + '=' + k + '}',
  )
}
const catalog = (dynamic) =>
  Object.fromEntries(
    ['zh-CN', 'en', 'ja'].map((tag, i) => [
      tag,
      Object.fromEntries(
        Object.entries(words).map(([name, row]) => [
          'rehearsal.' + name,
          dynamic ? prompts(row[i]) : row[i],
        ]),
      ),
    ]),
  )

/** @brief 不私自运行未选中的波次。仅在按下“开始”之后建新的演练实例。 */
function exercises(kit, game) {
  const { practiceCount, practiceName } = kit.engine
  const rows = []
  for (const [id, spec] of Object.entries(game.project.encounters)) {
    for (let wave = 0; wave < practiceCount(spec); wave++) {
      rows.push({ id, wave, name: practiceName(spec, wave), order: rows.length })
    }
  }
  return rows
}
function number(row) {
  return String(row.order + 1).padStart(2, '0')
}
function caption(tr, row) {
  return row.name ?? tr.t('practice.wave') + ' ' + number(row)
}

/** @brief 独立 ESM 工厂。练习目录是普通页面，运行中的弹幕是可取消的子活动。
 * @param {import('project-ultra/player').PluginKit} kit
 * @returns {import('project-ultra').Plugin}
 */
export default function rehearsal(kit) {
  const { titlePages } = kit
  return {
    id: 'ultra/rehearsal',
    api: 1,
    version: '1.1.0',
    setup(api) {
      const { game } = api
      if (game.role !== 'story' && game.role !== 'playtest') return
      const list = exercises(kit, game)
      if (!list.length) return
      api.translations(catalog(typeof game.i18n.bindFields === 'function'))
      const tr = game.i18n
      const takes = new Map()
      const keep = (row, tape) => {
        takes.delete(row)
        takes.set(row, tape)
        if (takes.size > 12) takes.delete(takes.keys().next().value)
      }
      const entrance = {
        key: 'rehearsal',
        label: '@rehearsal.title',
        hint: '@rehearsal.note',
        accept: (n) => n.open(index),
      }
      const speed = [0.5, 0.75, 1, 1.25]
      let rate = 2
      const menu = list.map((row) => ({
        key: 'study/' + row.order,
        accept: (n) => n.open(index + '/' + row.order),
      }))
      game.panels.patch((base, { page }) => {
        if (page === titlePages.start || page === titlePages.menu || page === 'bag') {
          const items = [...base.items]
          const position = page === 'bag' ? items.length : Math.min(2, items.length)
          items.splice(position, 0, entrance)
          return { ...base, items }
        }
        if (page === index)
          return {
            title: '@rehearsal.title',
            items: list.map((row) => ({
              ...menu[row.order],
              label: caption(tr, row),
              meta: number(row),
              hint: takes.has(row) ? tr.t('rehearsal.mark', takes.get(row).result) : '@rehearsal.pick',
            })),
          }
        if (!page.startsWith(index + '/')) return base
        const row = list[Number(page.slice(index.length + 1))]
        if (!row || page !== index + '/' + row.order) return base
        const tape = takes.get(row)
        const go = (record) => launch(kit, api, row, speed[rate], record, keep)
        return {
          title: caption(tr, row),
          items: [
            { key: 'begin', label: '@rehearsal.play', hint: '@rehearsal.note', accept: () => go() },
            {
              key: 'rate',
              label: '@rehearsal.speed',
              adjustable: true,
              meta: speed[rate] + '×',
              hint: '@rehearsal.control',
              accept: ({ step = 1 }) => {
                rate = (rate + step + speed.length) % speed.length
              },
            },
            {
              key: 'replay',
              label: '@rehearsal.repeat',
              disabled: !tape,
              meta: tape ? tr.t('rehearsal.mark', tape.result) : '—',
              hint: tape ? '@rehearsal.take' : '@rehearsal.none',
              accept: () => go(tape),
            },
          ],
        }
      }, api)
    },
  }
}

/** @brief 按住方向时以正常采样移动。低速下暂存短按，接手键本身不会被记成一次射击。 */
function launch(kit, api, row, speed, tape, keep) {
  const { engine, practiceFrame, present } = kit
  const { game } = api
  const parent = engine.topActivity(game.events)
  const owner = parent ? api.fork(parent.scope) : api.fork()
  const pending = new Set()
  let run, wait, credit, end, pointer, release
  function tell(kind) {
    owner.emit(
      'user:rehearsal',
      {
        kind,
        encounter: row.id,
        wave: row.wave,
        speed,
        frames: run.frames,
        replay: run.replaying,
        verified: run.verified,
        result: run.result,
      },
      row.id,
    )
  }
  function start(record) {
    const next = record
      ? engine.WaveRun.replay(game.project, record)
      : new engine.WaveRun(game.project, row.id, row.wave)
    run?.dispose()
    run = next
    wait = 0.75
    credit = 0
    end = 0
    release = true
    pending.clear()
    pointer = undefined
    tell('start')
  }
  function step({ dt, activity, pressed, held, pointer: at }) {
    if (pressed.has('menu')) {
      activity.finish(run.result)
      return
    }
    if (!held.has('ok')) release = false
    if (wait > 0) {
      wait = Math.max(0, wait - dt)
      return
    }
    if (run.done) {
      end += dt
      if (end < 0.25) return
      if (pressed.has('ok')) start()
      else if (tape && pressed.has('back')) start(tape)
      return
    }
    if (run.replaying && pressed.has('ok') && !release && run.takeOver()) {
      release = true
      pending.clear()
      pointer = undefined
      tell('takeover')
      if (!activity.active) return
    }
    if (!run.replaying) {
      for (const k of pressed) if (k !== 'ok' || !release) pending.add(k)
      if (at && !release) pointer = { x: at.x, y: at.y - engine.practiceTop }
    }
    credit = Math.min(8, credit + dt * 60 * speed)
    while (credit >= 1 && activity.active && !run.done) {
      credit--
      for (const k of held) if (k !== 'ok' || !release) pending.add(k)
      practiceFrame(run.arena, () => run.step(pending, pointer))
      pending.clear()
      pointer = undefined
      if (!activity.active) return
      if (run.done) {
        if (!run.replaying) {
          tape = run.tape()
          if (tape) keep(row, tape)
        }
        tell('finish')
        return
      }
    }
  }
  // 弹幕拥有自己的剧情实例，明确按菜单、卸载、读档、故障或父活动关闭都释放。
  try {
    const a = present(owner, {
      id: 'rehearsal',
      opaque: true,
      start: () => start(tape),
      step,
      draw: (c) => draw(c, kit, game.i18n, row, run, speed, wait),
      end: () => {
        run?.dispose()
        owner.dispose()
      },
    })
    if (a.scope.disposed) owner.dispose()
  } catch (error) {
    owner.dispose()
    throw error
  }
}

/** @brief 上下两条信息栏均在标准训练区外。字宽交给播放器量，弹幕和擦弹护盾沿用项目画笔。 */
function draw(c, kit, tr, row, run, speed, wait) {
  const { engine, paint, drawArena, drawActivity, soulHint } = kit
  const a = run.arena,
    done = run.done
  const t = (name) => tr.t('rehearsal.' + name)
  const put = (str, x, y, w, size = 18, color = white, align = 'center') =>
    paint.text(c, str, x, y, size, color, align, w)
  const bar = (x, y, w, h, col) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  paint.grid(c, run.frames / 60, 432)
  c.save()
  try {
    c.translate(0, engine.practiceTop)
    drawArena(c, a)
  } finally {
    c.restore()
  }
  bar(0, 0, 768, 55, '#090714')
  bar(0, 325, 768, 107, '#090714')
  bar(0, 52, 768, 3, '#443457')
  bar(0, 52, Math.round(768 * (1 - a.remaining)), 3, run.replaying ? mint : gold)
  bar(18, 19, 12, 12, run.replaying ? mint : '#ff3654')
  put(t(run.replaying ? 'replay' : 'live'), 42, 26, 92, 17, run.replaying ? mint : white, 'left')
  put(number(row) + '   ' + tr.resolve(caption(tr, row)), 384, 26, 458, 21, gold)
  put(speed + '×', 742, 26, 100, 18, mint, 'right')
  const result = tr.t('practice.result', { hits: run.hits, grazes: a.graze.count, tp: a.tp })
  const tag =
    run.verified === false ? 'changed' : a.remaining > 0 ? 'limit' : run.hits ? 'finish' : 'clear'
  put(result, 384, 349, 684, 19)
  put(
    done ? t(tag) : wait > 0 ? t('ready') : run.replaying ? t('take') : tr.t(soulHint(a)),
    384,
    380,
    724,
    18,
    run.verified === false ? '#ff927d' : done ? gold : mint,
  )
  put((done ? t('again') + '      ' : '') + t('end'), 384, 411, 716, 16, '#bdafdb')
  if (wait > 0) {
    bar(305, 322, 158, 3, '#393353')
    bar(305, 322, Math.round(158 * (1 - wait / 0.75)), 3, mint)
  }
  drawActivity(c, a.events)
}
