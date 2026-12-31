/** @file 未写自定义说明时供地图、战斗和独立工程共用的本地化描述。 */
import type { I18n } from '../i18n.ts'
import type { Effect, Item } from './model.ts'

/** @brief 只描述效果。名称、消耗和库存由对应界面处理。 */
export function describeEffect(tr: I18n, e: Readonly<Effect>) {
  return [
    e.all ? tr.t('hint.all') : '',
    e.heal ? tr.t('hint.heal', { amount: e.heal }) : '',
    e.damage ? tr.t('hint.damage', { amount: e.damage }) : '',
    e.mercy ? tr.t('hint.mercy', { amount: e.mercy }) : '',
    e.fatigue ? tr.t('hint.fatigue', { amount: e.fatigue }) : '',
    e.freeze ? tr.t('hint.freeze') : '',
    e.pacify ? tr.t('hint.pacify') : '',
    e.cleanse ? tr.t('hint.cleanse') : '',
    e.dispel ? tr.t('hint.dispel', { name: { key: e.dispel } }) : '',
    e.status ? tr.resolve(e.status.name) : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** @brief 与库存数量无关的消耗品说明。重要物品由作品给出说明。 */
export function describeItem(tr: I18n, s: Readonly<Item>, withHeal = true) {
  return [
    withHeal && s.heal ? tr.t('hint.heal', { amount: s.heal }) : '',
    s.tp ? 'TP +' + s.tp : '',
    s.all ? tr.t('hint.all') : '',
    s.cleanse ? tr.t('hint.cleanse') : '',
    s.reviveOnly ? tr.t('hint.revive') : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
