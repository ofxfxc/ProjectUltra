/** @file 计算波次、人物和装备共同提供的擦弹加成。 */

/** @brief 数值为相对原值的增量。例如 0.2 表示增加 20%，-0.25 表示减少四分之一。 */
export interface GrazeBonus {
  /** @brief 擦弹判定圆半径。伤害判定圆不随之改变。 */
  reach?: number
  /** @brief 擦弹所得 TP，不影响格挡或拾取。 */
  tp?: number
  /** @brief 擦弹缩短敌方攻击时间的幅度。 */
  time?: number
}

/** @brief 各项先相加，待生成本轮弹幕时才限制倍率，避免装备顺序改变结果。 */
export function combineGraze(...sources: readonly (GrazeBonus | undefined)[]): Required<GrazeBonus> {
  let reach = 0,
    tp = 0,
    time = 0
  for (const source of sources) {
    if (source === undefined) continue
    if (!source || typeof source !== 'object' || Array.isArray(source))
      throw RangeError('擦弹加成格式无效')
    for (const x of [source.reach, source.tp, source.time])
      if (x !== undefined && !Number.isFinite(x)) throw RangeError('擦弹加成必须是有限数值')
    reach += source.reach ?? 0
    tp += source.tp ?? 0
    time += source.time ?? 0
  }
  if (![reach, tp, time].every(Number.isFinite)) throw RangeError('擦弹加成溢出')
  return { reach, tp, time }
}

/** @brief 每一项最终倍率落在零至三倍之间。 */
export function factors(bonus?: GrazeBonus) {
  const { reach, tp, time } = combineGraze(bonus)
  const scale = (n: number) => Math.max(0, Math.min(3, 1 + n))
  return { reach: scale(reach), tp: scale(tp), time: scale(time) }
}
