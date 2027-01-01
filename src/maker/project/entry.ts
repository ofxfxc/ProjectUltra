/** @file 下载的单页从专用数据节点读取剧本，工程中的同名入口改为读取 draft.json。 */
import { readDraft } from './draft.ts'
import { openingFor } from './opening.ts'
import { makeGame } from './game.ts'

/** @brief 只传入经过结构检查的游戏数据。 */
const draft = readDraft(JSON.parse(document.getElementById('ultra-pier')!.textContent!))
export const project = makeGame(draft)
export const opening = openingFor(draft)
