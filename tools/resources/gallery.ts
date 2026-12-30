/** @file 素材包直接从本地 PNG 与 WAV 预览，不请求网络或读取存档。 */
import { finder } from './find.ts'
import { characters, label, spriteLabel, roles, synonyms } from './names.ts'
import { matchLocale } from '../../src/engine/i18n.ts'
import { viewer, type SpriteFile } from './player.ts'

const copy = {
  title: ['创作素材', 'Creator resources', '創作用素材'],
  sprites: ['角色与物件', 'Sprites', 'キャラと物'],
  search: ['搜名称、动作、文件名', 'Search name, clip or file', '名前・動作・ファイル名'],
  voiceSearch: ['搜角色、#编号或文件名', 'Search character, #ID or file', '名前・#番号・ファイル名'],
  none: ['没有匹配项', 'No matches', '該当なし'],
  effects: ['音效', 'Effects', '効果音'],
  voices: ['对白音节', 'Voice clips', 'セリフ音'],
  tracks: ['循环曲', 'Music', 'ループ曲'],
  waves: ['无伤录像', 'No-hit demos', '操作のお手本'],
  locales: ['翻译模板', 'Translations', '翻訳用辞書'],
  tag: ['动作', 'Animation', 'アクション'],
  frame: ['动画帧', 'Frame', 'フレーム'],
  play: ['播放', 'Play', '再生'],
  pause: ['暂停', 'Pause', '一時停止'],
  waveHint: [
    '工作台按 F3，在「录制与回放」中导入 JSON。',
    'Press F3 in the workshop. Use Input replay → Open replay.',
    'ワークショップで F3 を押し、操作リプレイから記録を開いてください。',
  ],
  localeHint: [
    '工作台按 F3，在「翻译试读」中载入 JSON。',
    'Press F3 in the workshop. Use Try a translation → Preview JSON.',
    'ワークショップで F3 を押し、翻訳プレビューから辞書を読み込んでください。',
  ],
  keys: ['条词条', 'entries', '項目'],
  tick: ['帧', 'frames', 'フレーム'],
}
const select = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const groups = ['sprites', 'effects', 'voices', 'tracks', 'waves', 'locales'] as const
type Group = (typeof groups)[number]
type Sound = {
  type: Group
  name: string
  src: string
  frames: number
  rate: number
  bpm?: number
  id?: number
  variant?: number
}

const data: {
  version: string
  sprites: SpriteFile[]
  cast: Record<string, Record<string, string>>
  sheets: Record<string, unknown>
  jsonFiles: Record<string, string>
  audio: Sound[]
  waves: { src: string; frames: number; names: Record<string, string> }[]
  locales: { name: string; src: string; count: number }[]
} = JSON.parse(select('#content').textContent!)
const field = select<HTMLSelectElement>('#lang')
const langs = [...field.options].map((o) => o.value)
field.value = matchLocale(
  langs,
  new URLSearchParams(location.search).get('lang'),
  ...navigator.languages,
)!
const tr = (key: keyof typeof copy) => copy[key][field.selectedIndex]

let mode: Group = 'sprites',
  playing: Sound | undefined
const roster = viewer(data.sheets, (active) => tr(active ? 'pause' : 'play'))
const audio = select<HTMLAudioElement>('audio')
const names = select('#names')
const library = select('#library')
const tabs = select('#tabs')
const index = finder(select<HTMLInputElement>('#search'), select<HTMLOutputElement>('#matches'))
function alias(id: string) {
  return [synonyms(id), ...Object.values(data.cast).map((cast) => cast[id])].join(' ')
}
function spriteTerms(file: SpriteFile) {
  const cut = file.name.indexOf('-')
  return [
    file.src,
    file.path,
    synonyms(file.name.slice(0, cut)),
    alias(file.name.slice(cut + 1)),
    ...file.tags.flatMap((tag) => [tag, ...tag.split('-').map(synonyms)]),
  ].join(' ')
}
function soundTerms(clip: Sound) {
  if (clip.type === 'voices') return clip.src + ' #' + clip.id + ' ' + alias(roles[clip.id!])
  return clip.src + ' ' + synonyms(clip.type === 'tracks' ? 'track-' + clip.name : clip.name)
}

function button(label: string, selected: boolean, action: () => void) {
  const item = document.createElement('button')
  item.textContent = label
  item.setAttribute('aria-pressed', String(selected))
  item.onclick = action
  return item
}
function activate(container: HTMLElement, selected: HTMLElement) {
  for (const btn of container.querySelectorAll('button'))
    btn.setAttribute('aria-pressed', String(btn === selected))
}
function note(el: HTMLElement, content: string) {
  const small = document.createElement('small')
  small.textContent = content
  el.append(small)
  return el
}
function link(label: string, src: string, description: string) {
  const a = document.createElement('a')
  a.download = src.split('/').at(-1)!
  a.href = 'data:application/json;base64,' + data.jsonFiles[src]
  a.textContent = '↓ ' + label
  return note(a, description)
}
function soundName(s: Sound) {
  if (s.type === 'voices') return label(roles[s.id!]) + ' · ' + s.name
  if (s.type === 'tracks') return label('track-' + s.name) + ' · ' + s.name
  return label(s.name) + ' · ' + s.name
}
function choose(clip: Sound) {
  if (playing !== clip) {
    playing = clip
    audio.pause()
    audio.src = clip.src
    audio.loop = clip.type === 'tracks'
    select<HTMLAnchorElement>('#wav').href = clip.src
  }
  select('#sound').textContent = soundName(clip)
}
function refresh(next: Group) {
  mode = next
  const media = mode === 'effects' || mode === 'tracks' || mode === 'voices'
  for (const [i, item] of [...tabs.querySelectorAll('button')].entries()) {
    const group = groups[i]
    const count =
      group === 'sprites' || group === 'waves' || group === 'locales'
        ? data[group].length
        : data.audio.filter((s) => s.type === group).length
    item.textContent = tr(group) + ' ' + count
    item.setAttribute('aria-pressed', String(mode === group))
  }
  select('#sprites').hidden = mode !== 'sprites'
  select('#sounds').hidden = !media
  select('#data').hidden = media || mode === 'sprites'
  roster.active(mode === 'sprites')
  if (!media) audio.pause()
  if (mode === 'sprites') index(mode, names, data.sprites.map(spriteTerms), tr('search'), tr('none'))
  if (media) {
    audio.setAttribute('aria-label', tr(mode))
    const sounds = data.audio.filter((clip) => clip.type === mode)
    choose(playing?.type === mode ? playing : sounds[0])
    library.replaceChildren(
      ...sounds.map((clip) => {
        const el = button('▶ ' + soundName(clip), playing === clip, () => {
          activate(library, el)
          choose(clip)
          audio.currentTime = 0
          void audio.play().catch(() => {})
        })
        const duration = (clip.frames / clip.rate).toFixed(3) + ' s'
        return note(el, (clip.bpm ? clip.bpm + ' BPM · ' : '') + duration)
      }),
    )
    index(
      mode,
      library,
      sounds.map(soundTerms),
      tr(mode === 'voices' ? 'voiceSearch' : 'search'),
      tr('none'),
    )
  }
  if (mode === 'waves' || mode === 'locales') {
    select('#hint').textContent = tr(mode === 'waves' ? 'waveHint' : 'localeHint')
    select('#files').replaceChildren(
      ...(mode === 'waves'
        ? data.waves.map((w) => link(w.names[field.value], w.src, w.frames + ' ' + tr('tick')))
        : data.locales.map((pack) => link(pack.name, pack.src, pack.count + ' ' + tr('keys')))),
    )
    const keys =
      mode === 'waves'
        ? data.waves.map((w) => [w.src, ...Object.values(w.names)].join(' '))
        : data.locales.map((p) => p.src)
    index(mode, select('#files'), keys, tr('search'), tr('none'))
  }
}

function language() {
  document.documentElement.lang = field.value
  characters(data.cast[field.value])
  for (const [i, item] of [...names.querySelectorAll('button')].entries()) {
    const id = data.sprites[i].name
    item.title = id
    item.textContent = spriteLabel(id)
  }
  document.title = tr('title') + ' · ProjectUltra'
  select('#info').textContent = tr('title') + ' · ProjectUltra ' + data.version
  for (const [id, key] of [
    ['#tag', 'tag'],
    ['#at', 'frame'],
    ['canvas', 'sprites'],
  ] as const)
    select(id).setAttribute('aria-label', tr(key))
  refresh(mode)
}
field.onchange = language
select('#version').textContent = data.version
tabs.replaceChildren(...groups.map((group) => button(tr(group), false, () => refresh(group))))
const initial = data.sprites.find((s) => s.name === 'enemy-maestro') ?? data.sprites[0]
for (const file of data.sprites) {
  const item = button(file.name, file === initial, () => {
    activate(names, item)
    void roster.open(file)
    if (matchMedia('(max-width:800px)').matches) select('#sprites').scrollIntoView({ block: 'start' })
  })
  names.append(item)
}
language()
void roster.open(initial)
