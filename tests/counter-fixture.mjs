/** @file 交易和店主界面共用的满背包、两件限量和三类商品。 */
export function counter(options = {}) {
  const q = { id: 'velvet', max: 2, ...options }
  return {
    id: 'counter',
    gold: 60,
    inventory: { pocket: 1, storage: 3 },
    heroes: [{ name: 'P', hp: 9, maxHp: 21, attack: 3, skills: [] }],
    items: [
      { name: '绒线', count: 1, heal: 7 },
      { name: '梭', count: 1, heal: 0, kind: 'key' },
    ],
    gear: [{ name: '背带', slot: 'armor', defense: 1, count: 1 }],
    shops: {
      desk: {
        name: '衣箱',
        heal: 5,
        stock: [
          { item: 0, price: 12, quota: q },
          { gear: 0, price: 18, quota: { ...q } },
          { item: 1, price: 2 },
        ],
      },
    },
    rooms: [
      {
        id: 'hub',
        spawn: { x: 60, y: 80 },
        npcs: [{ name: '裁缝', id: 't', x: 108, y: 80, lines: [{ text: '要多少？', shop: 'desk' }] }],
      },
    ],
    encounters: {},
  }
}
