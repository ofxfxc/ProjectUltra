/** @file 行旅手记。加载后打开背包，查看走过的地点和亲自做过的选择。 */
const messages = {
  'zh-CN': [
    '行旅手记',
    '翻看经过的地方。',
    '到访',
    '作出决定',
    '战斗胜利',
    '和平解决',
    '花费',
    '这里的记录会随旅程更新。',
  ],
  en: [
    'Field notes',
    'Look back at the places you visited.',
    'Visits',
    'Decisions',
    'Battles won',
    'Peaceful wins',
    'Spent',
    'These notes grow as you travel.',
  ],
  ja: [
    '旅の手帳',
    '訪れた場所を振り返る。',
    '訪問',
    '選択',
    '勝利',
    '平和的な解決',
    '買い物',
    '歩くたびに記録が増えていく。',
  ],
}
const terms = ['title', 'hint', 'visits', 'choices', 'wins', 'peace', 'spent', 'more']
const prefix = 'user:field-notes/'
const catalog = Object.fromEntries(
  Object.entries(messages).map(([tag, words]) => [
    tag,
    Object.fromEntries(words.map((word, i) => ['notes.' + terms[i], word])),
  ]),
)

/** @type {import('project-ultra').Plugin} */
const notes = {
  id: 'ultra/field-notes',
  api: 1,
  version: '1.0.0',
  setup(api) {
    const { game, memory } = api
    if (game.role !== 'story' && game.role !== 'playtest') return
    api.translations(catalog)
    const read = (id) => memory.get('log/' + id) ?? {}
    const add = (field, n = 1, id = game.world.room.id) => {
      const state = read(id)
      memory.set('log/' + id, { ...state, [field]: (state[field] ?? 0) + n })
    }
    // 热装或读档只补一条缺失记录。实际跨房间才会增加到访次数。
    api.forRooms(({ room, reason }) => {
      if (reason === 'travel' || !memory.has('log/' + room.id)) add('visits', 1, room.id)
    })
    api.on('dialogue:commit', ({ data }) => {
      if (data.choice) add('choices')
    })
    api.on('campaign:after', ({ data: { action } }) => {
      if (action.kind === 'buy' || action.kind === 'heal') add('spent', action.price)
    })
    api.on('battle:result', ({ data: { battle, result } }) => {
      if (result !== 'won') return
      add('wins')
      if (battle.combat.enemies.every((e) => e.spared)) add('peace')
    })
    const label = (room) => {
      const key = 'map.' + room.id
      const value = game.i18n.t(key)
      return value === key ? room.id : value
    }
    // 只记录稳定键与数字。切语言后仍能用项目提供的地名。
    game.panels.patch((base, { page }) => {
      if (page !== 'bag' && !page.startsWith(prefix)) return base
      const visited = game.project.rooms.filter((r) => memory.has('log/' + r.id))
      if (page === 'bag')
        return {
          ...base,
          items: [
            {
              key: 'notes',
              label: '@notes.title',
              meta: String(visited.length),
              hint: '@notes.hint',
              accept: (nav) => nav.open(prefix + 'index'),
            },
            ...base.items,
          ],
        }
      if (page === prefix + 'index')
        return {
          title: '@notes.title',
          items: visited.map((room) => ({
            key: 'notes/' + room.id,
            label: label(room),
            meta: '× ' + read(room.id).visits,
            hint: '@notes.hint',
            accept: (nav) => nav.open(prefix + 'room/' + room.id),
          })),
        }
      const room = visited.find((room) => page === prefix + 'room/' + room.id)
      if (!room) return base
      const info = read(room.id)
      return {
        title: label(room),
        items: terms.slice(2, 7).map((key) => ({
          key: 'notes/stat/' + key,
          label: '@notes.' + key,
          meta: String(info[key] ?? 0) + (key === 'spent' ? ' G' : ''),
          hint: '@notes.more',
          accept: (nav) => nav.back(),
        })),
      }
    }, api)
  },
}
export default notes
