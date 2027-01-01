/** @file 素材索引显示名，原始 ID 供创作者匹配文件、动作与 API。 */
import { fixtureNames } from '../../src/kit/objects/names.ts'
import { speakerVoice } from '../../src/example/voices.ts'
const labels: Record<string, [string, string, string]> = {
  ...Object.fromEntries(Object.entries(fixtureNames).map(([id, words]) => ['prop-' + id, words])),
  open: ['打开', 'Open', '開く'],
  close: ['关闭', 'Close', '閉じる'],
  active: ['已触发', 'Active', '作動中'],
  engage: ['扳下', 'Switch on', '入れる'],
  reset: ['复位', 'Switch off', '戻す'],
  announcer: ['广播员', 'Announcer', '車内放送'],
  field: ['地图', 'Map', 'マップ'],
  face: ['头像', 'Face', '顔'],
  battle: ['战斗', 'Battle', '戦闘'],
  enemy: ['敌人', 'Foe', '敵'],
  idle: ['待机', 'Idle', '待機'],
  walk: ['行走', 'Walk', '歩く'],
  run: ['跑步', 'Run', '走る'],
  up: ['上', 'Up', '上'],
  down: ['下', 'Down', '下'],
  left: ['左', 'Left', '左'],
  right: ['右', 'Right', '右'],
  guard: ['防御', 'Guard', '防御'],
  act: ['行动', 'Act', '行動'],
  item: ['道具', 'Item', 'アイテム'],
  cast: ['施法', 'Cast', '詠唱'],
  victory: ['胜利', 'Victory', '勝利'],
  ko: ['倒地', 'Downed', '戦闘不能'],
  normal: ['平静', 'Neutral', '普通'],
  talk: ['说话', 'Talking', '会話'],
  smile: ['微笑', 'Smile', '笑顔'],
  angry: ['生气', 'Angry', '怒り'],
  sad: ['难过', 'Sad', '悲しみ'],
  shock: ['惊讶', 'Surprised', '驚き'],
  hurt: ['受击', 'Hurt', 'ダメージ'],
  ready: ['可饶恕', 'Spareable', '逃がせる'],
  tired: ['疲倦', 'Tired', '疲労'],
  fly: ['飞行', 'Flight', '飛ぶ'],
  pacified: ['安睡', 'Asleep', '眠り'],
  frozen: ['冰封', 'Frozen', '氷結'],
  defeated: ['战败后', 'Defeated', '敗北後'],
  night: ['夜班', 'Night shift', '夜勤'],
  seen: ['找到信件', 'Letter found', '手紙を発見'],
  day: ['天亮', 'Daybreak', '夜明け'],
  call: ['来电', 'Ringing', '着信'],
  read: ['已读', 'Read', '既読'],
  speak: ['说话', 'Speech', '会話'],
  move: ['移动光标', 'Move cursor', 'カーソル移動'],
  ok: ['确认', 'Confirm', '決定'],
  back: ['取消', 'Cancel', '戻る'],
  menu: ['打开菜单', 'Open menu', 'メニュー'],
  error: ['不可执行', 'Unavailable', '選択不可'],
  spinIn: ['战斗框展开', 'Arena opens', '枠の展開'],
  spinOut: ['战斗框收起', 'Arena closes', '枠の収納'],
  pulse: ['蓄力', 'Charge', 'チャージ'],
  attack: ['攻击', 'Attack', '攻撃'],
  foeHit: ['敌人受击', 'Foe hit', '敵の被弾'],
  evade: ['闪避', 'Dodge', '回避'],
  freeze: ['冻结', 'Freeze', '凍結'],
  critical: ['暴击', 'Critical', '会心'],
  hit: ['队员受击', 'Hero hit', '仲間の被弾'],
  heal: ['回复', 'Heal', '回復'],
  magic: ['魔法', 'Magic', '魔法'],
  spare: ['饶恕', 'Spare', '逃がす'],
  defend: ['防御', 'Defend', '防御'],
  graze: ['擦弹', 'Graze', 'かすり'],
  shoot: ['射击', 'Shoot', '射撃'],
  jump: ['跳跃', 'Jump', 'ジャンプ'],
  notice: ['警觉', 'Alert', '警戒'],
  encounter: ['遭遇', 'Encounter', '遭遇'],
  win: ['获胜', 'Win', '勝利'],
  lose: ['战败', 'Defeat', '敗北'],
  step: ['脚步', 'Footstep', '足音'],
  save: ['存档', 'Save', 'セーブ'],
  buy: ['购买', 'Buy', '購入'],
  equip: ['换装', 'Equip', '装備'],
  bellLow: ['低钟声', 'Low bell', '低い鐘'],
  bellHigh: ['高钟声', 'High bell', '高い鐘'],
  projector: ['放映机起转', 'Projector motor', '映写機の起動'],
  filmBreak: ['胶片断裂', 'Film snap', 'フィルム切れ'],
  shutter: ['快门', 'Shutter', 'シャッター'],
  chuckle: ['轻笑', 'Chuckle', '笑い声'],
  railway: ['列车', 'Train', '列車'],
  door: ['门扉', 'Door', '扉'],
  chest: ['开宝箱', 'Open chest', '宝箱'],
  'track-world': ['风向标', 'Weather Vane', '風見鶏'],
  'track-battle': ['逆流齿轮', 'Countercurrent', '逆回転の歯車'],
  'track-boss': ['黑潮警报', 'Black Tide Warning', '黒潮警報'],
  'track-fair': ['把月光称两份', 'Two Measures of Moonlight', '月明かりを二人分'],
  'track-clatter': ['蒸笼打拍子', 'Steam & Rim', 'せいろの手拍子'],
  'track-ascent': ['绳结以上', 'Above the Knot', '結び目の向こう'],
  'track-duskwing': ['还有一张月台票', 'One More Platform Ticket', '入場券がもう一枚'],
  'track-punchcard': ['迟到六十秒', 'Sixty Seconds Late', '六十秒の遅刻'],
  'track-buttonhole': ['半价的星期三', 'Half-Price Wednesday', '水曜日は半額'],
  'track-selvage': ['裁两次', 'Cut Twice', '二度裁ち'],
  'track-firstlight': ['七点零三分', 'Seven Oh Three', '七時三分'],
  'track-homebound': ['窗台上的脚步', 'Footsteps on the Sill', '窓辺の足音'],
  'track-quiet': ['熄灯之后', 'After Lights Out', '消灯後'],
}

/** @brief 按页面语种显示名称，陌生的自制 ID 保持原样。 */
const cast: Record<string, string> = {}
export function characters(names: Record<string, string>) {
  Object.assign(cast, names)
}
/** @brief 名称的全部语言变体，用于离线查找角色和动作。 */
export function synonyms(key: string) {
  return [key, ...(labels[key] ?? [])].join(' ')
}
export function label(key: string) {
  const i = document.documentElement.lang === 'en' ? 1 : document.documentElement.lang === 'ja' ? 2 : 0
  return cast[key] ?? labels[key]?.[i] ?? key
}
export function spriteLabel(key: string) {
  const cut = key.indexOf('-')
  return label(key.slice(0, cut)) + ' · ' + label(key.slice(cut + 1))
}
export const roles = Object.entries(speakerVoice)
  .sort(([, a], [, b]) => a - b)
  .map(([role]) => role)
