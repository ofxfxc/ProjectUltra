import { type ActObstacle, type Combat, allyEffect, departureSeal } from '../combat.ts'
import type { Text } from '../i18n.ts'
import type { Option } from './model.ts'
export const actions = ['attack', 'act', 'magic', 'item', 'spare', 'defend'] as const
/** @brief 遭遇的当前阶段，供界面选择合适的指令、弹幕或结算面板。 */
export type Stage =
  | 'command'
  | 'target'
  | 'detail'
  | 'branch'
  | 'timing'
  | 'log'
  | 'speech'
  | 'wave'
  | 'won'
  | 'lost'
  | 'escaped'

/** @brief 只使用现有状态和已预留的预算。预测时不执行行动脚本。 */
function canSoothe(b: Combat, index: number) {
  const spell = b.party[b.actor]?.skills[index]
  if (!spell?.effect.pacify) return false
  const target = b.agents.findIndex(
    (agent) => agent.active && agent.state.tired && !departureSeal(agent.state, 'pacify'),
  )
  return target !== -1 && b.canPlan({ kind: 'magic', target, index })
}
function recommend(b: Combat, action: (typeof actions)[number]) {
  if (action === 'spare')
    return b.agents.some((a) => a.active && a.state.mercy === 100 && !departureSeal(a.state, 'spare'))
  if (action === 'magic') return !!b.party[b.actor]?.skills.some((_, i) => canSoothe(b, i))
  return false
}

function explain(b: Combat, o: ActObstacle, lockedHint?: string): Text {
  if (o.reason === 'condition') return lockedHint ?? '@error.locked'
  if (o.reason === 'tp') return { key: 'error.needTP', values: { n: o.needed } }
  if ('helper' in o) return { key: 'error.' + o.reason, values: { name: b.party[o.helper].name } }
  return '@error.' + o.reason
}

/** @brief 纯函数构建菜单，所用 ID 保持原列表索引。 */
export function options(
  b: Combat,
  stage: Stage,
  action: (typeof actions)[number],
  detail: number,
  target: number,
): Option[] {
  const tr = b.i18n
  if (stage === 'command')
    return actions.map((key, id) => ({
      id,
      text: tr.t('cmd.' + key),
      hint: tr.t('hint.' + key, { amount: b.defendTP }),
      ...(recommend(b, key) ? { highlight: true } : {}),
    }))
  if (stage === 'target') {
    if (
      action === 'item' ||
      (action === 'magic' && allyEffect(b.party[b.actor].skills[detail]?.effect ?? {}))
    )
      return b.fielded.map((id) => {
        const h = b.party[id]
        return {
          id,
          side: 'party' as const,
          cost: action === 'magic' ? b.party[b.actor].skills[detail]?.cost : undefined,
          text: tr.resolve(h.name),
          hint: 'HP ' + h.hp + '/' + h.maxHp,
        }
      })
    return b.enemies.flatMap((e, id) =>
      b.agents[id].active
        ? [
            {
              id,
              side: 'enemy' as const,
              cost: action === 'magic' ? b.party[b.actor].skills[detail]?.cost : undefined,
              text: tr.resolve(e.name),
              hint:
                tr.t('hint.enemy', { hp: e.hp, max: e.maxHp, mercy: e.mercy }) +
                (e.tired ? ' · ' + tr.t('hint.tired') : '') +
                e.statuses
                  .filter((s) => s.seal)
                  .map((s) => ' · ' + tr.t('hint.seal.' + s.seal, { reason: s.name }))
                  .join(''),
            },
          ]
        : [],
    )
  }
  if (stage === 'detail') {
    if (action === 'act')
      return b.enemies[target].acts.flatMap((a, id) => {
        const pick = b.actOption(target, id)
        if (!pick) return []
        const helpers = b.assistants(a)
        const names = helpers.map((i) => tr.resolve(b.party[i].name)).join(' + ')
        const hint = [
          a.cost ? a.cost + ' TP' : '',
          names ? tr.t('hint.team', { names }) : '',
          a.hint ? tr.resolve(a.hint) : a.mercy ? tr.t('hint.mercy', { amount: a.mercy }) : '',
        ]
          .filter(Boolean)
          .join(' · ')
        return [
          {
            id,
            owner: b.agents[target].id,
            ...(a.id && { key: 'act:id:' + a.id }),
            text: tr.resolve(a.name),
            hint: pick.locked && a.lockedHint ? tr.resolve(a.lockedHint) : hint,
            helpers,
            cost: a.cost,
            ...(pick.obstacle && {
              obstacle: pick.obstacle,
              lockHint: explain(b, pick.obstacle, a.lockedHint),
            }),
            disabled: pick.disabled,
          },
        ]
      })
    if (action === 'magic')
      return b.party[b.actor].skills.map((s, id) => ({
        id,
        cost: s.cost,
        ...(canSoothe(b, id) ? { highlight: true } : {}),
        text: tr.resolve(s.name),
        hint:
          s.cost +
          ' TP · ' +
          ((s.hint && tr.resolve(s.hint).trim()) ||
            [
              s.effect.all ? tr.t('hint.all') : '',
              s.effect.heal ? tr.t('hint.heal', { amount: s.effect.heal }) : '',
              s.effect.damage ? tr.t('hint.damage', { amount: s.effect.damage }) : '',
              s.effect.mercy ? tr.t('hint.mercy', { amount: s.effect.mercy }) : '',
              s.effect.fatigue ? tr.t('hint.fatigue', { amount: s.effect.fatigue }) : '',
              s.effect.freeze ? tr.t('hint.freeze') : '',
              s.effect.pacify ? tr.t('hint.pacify') : '',
              s.effect.cleanse ? tr.t('hint.cleanse') : '',
              s.effect.dispel ? tr.t('hint.dispel', { name: { key: s.effect.dispel } }) : '',
              s.effect.status ? tr.resolve(s.effect.status.name) : '',
            ]
              .filter(Boolean)
              .join(' · ')),
      }))
    return b.items.flatMap((s, id) =>
      s.kind === 'key'
        ? []
        : [
            {
              id,
              text: tr.resolve(s.name),
              hint: [
                tr.t(s.heal ? 'hint.stock' : 'hint.stockCount', {
                  count: b.availableItem(id),
                  heal: s.heal,
                }),
                s.tp ? 'TP +' + s.tp : '',
                s.all ? tr.t('hint.all') : '',
                s.cleanse ? tr.t('hint.cleanse') : '',
                s.reviveOnly ? tr.t('hint.revive') : '',
                s.hint ? tr.resolve(s.hint) : '',
              ]
                .filter(Boolean)
                .join(' · '),
            },
          ],
    )
  }
  return []
}
