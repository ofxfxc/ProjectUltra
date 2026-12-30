/** @file 多阶段战斗与取景页词条。 */
export const phaseLabels = {
  'gate.title': ['阶段与转场', 'Phases and transitions', '段階と切り替え'],
  'gate.use': ['阶段引用', 'Used by phase', '使用中の段階'],
  'gate.help': [
    '每波结束后，HP 降到下限或饶恕升到上限即可转段。最少回合未满时会停在门槛。末段解除限制。',
    'After a wave, reaching either the HP floor or mercy cap advances the phase once the minimum turns have elapsed. Both limits lift in the last phase.',
    '各ウェーブ後、最低ターンを過ぎて HP 下限かみのがし上限に達すると次へ進みます。最終段階では制限が消えます。',
  ],
  'gate.first': ['添加阶段', 'Add phase', '段階を追加'],
  'gate.add': ['追加门槛', 'Append gate', '末尾に追加'],
  'gate.insert': ['在此之前插入', 'Insert before', '前に挿入'],
  'gate.full': [
    '此处的 HP 或饶恕值已没有间隔。请先调整相邻门槛。',
    'No room between these limits. Adjust an adjacent gate first.',
    '前後の HP かみのがしの値を調整して間隔を空けてください。',
  ],
  'gate.hp': ['HP 下限', 'HP floor', 'HP 下限'],
  'gate.mercy': ['饶恕上限 %', 'Mercy cap %', 'みのがし上限 %'],
  'gate.min': ['至少战斗几回合', 'Minimum turns', '最低ターン数'],
  'gate.time': ['到时自动转段', 'Advance on timeout', '時間で次へ'],
  'gate.timeout': ['最多几回合', 'Turn limit', '上限ターン数'],
  'gate.note': [
    '进入下一段时先解除、再赋予。状态在上方的“行动与状态”中创建。',
    'On entry, remove first, then apply. Create statuses in ACTs and statuses above.',
    '次の段階では解除してから付与します。状態は上のメニューで作成します。',
  ],
  'gate.counter': ['全程', 'Phases', '段階数'],
  'gate.after': ['预览转场后的状态', 'Show after transition', '切り替え後の状態を表示'],
  'gate.beforeHelp': [
    '正在预览本段门槛。试战从实际开局开始。',
    'Preview at the current gate. Playtests start at the opening.',
    '現在の段階の境界を表示中です。テストは開幕から始まります。',
  ],
  'gate.afterHelp': [
    '正在预览跨过这道门槛后的状态，按每段最少回合推算。',
    'Preview after this gate, assuming minimum turns in each phase.',
    '各段階の最短ターンで、移行後の状態を表示中です。',
  ],
  'gate.preview': ['查看这一段的选敌页', 'Preview this phase', 'この段階を確認'],
  'gate.sample': ['预览阶段', 'Preview phase', '段階をプレビュー'],
  'gate.hint': [
    '按每段最少回合推算状态，仅供取景。',
    'Statuses assume minimum turns per phase.',
    '各段階の最短ターンでの状態を表示します。',
  ],
  'gate.locked': ['暂不疲惫', 'Gated', '疲労制限'],
  'gate.hpHint': [
    '总 HP 需高于第一道门槛。',
    'Max HP must exceed the first floor.',
    '最大 HP は最初の下限より大きい値です。',
  ],
} as const
