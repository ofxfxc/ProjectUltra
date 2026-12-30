/** @file 布景挂件面板的三语标签。 */
export const pinWords = {
  'pin.link': ['挂到对象上', 'Attach to', '取り付け先'],
  'pin.fixed': ['固定在地图', 'Fixed to map', 'マップに固定'],
  'pin.leader': ['领队', 'Leader', '先頭'],
  'pin.ally': ['同伴', 'Partner', '仲間'],
  'pin.guide': ['向导', 'Guide', '案内役'],
  'pin.stray': ['巡逻者', 'Patrol', '巡回役'],
  'pin.dx': ['左右偏移', 'Offset X', '左右のずれ'],
  'pin.dy': ['上下偏移', 'Offset Y', '上下のずれ'],
  'pin.angle': ['旋转 °', 'Angle °', '回転 °'],
  'pin.bob': ['浮动 px', 'Bobbing px', '上下動 px'],
  'pin.period': ['周期 ms', 'Period ms', '周期 ms'],
  'pin.behind': ['画在身后', 'Draw behind', '後ろに描く'],
  'pin.turn': ['随朝向翻转', 'Flip when facing left', '左向きで反転'],
  'pin.across': ['跨房间跟随', 'Follow across rooms', '部屋をまたぐ'],
  'pin.used': [
    '此处已有挂件或门的落点。请先移走对应连接。',
    'Remove the attached object or change the door’s arrival point first.',
    '先に飾りを外すか、ドアの着地点を変更してください。',
  ],
  'pin.hint': [
    '拖动挂件或用方向键调整相对位置。挂件沿用显示条件和动画，不挡路。',
    'Drag or use arrow keys to set the offset. Attachments keep visibility and animation rules without blocking movement.',
    'ドラッグか方向キーで位置を調節。表示条件と動作は保たれ、通行は妨げません。',
  ],
} as const
