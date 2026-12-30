/** @file 相遇时播放角色自己的招呼动作。不写入存档，不要求房间脚本认识插件。
 * @param {import('project-ultra/player').PluginKit} kit
 */
export default function salute({ engine, lookupArt, bindSpriteTrack }) {
  const id = 'ultra/salute'
  return {
    id,
    api: 1,
    version: '1.0.0',
    setup(api) {
      api.forRooms(({ world }, room) => {
        engine.watch(
          world,
          {
            id,
            from: (o) => o.kind === 'npc',
            to: '$hero',
            radius: 92,
            delay: 0.18,
          },
          room,
        )
        room.on(
          'sense:enter',
          ({ data }) => {
            const { scope, from } = data
            if (data.world !== world || !from.npc || scope.disposed) return
            const npc = from.npc,
              slot = 'npc/' + npc.id
            const keys = [slot]
            if (npc.prefab) keys.push('prefab/' + npc.prefab)
            for (const tag of npc.tags ?? []) keys.push('tag/' + tag)
            const art = lookupArt(room.events, keys)
            if (!art) return
            const {
              binding,
              source: { asset },
            } = art
            const clip = binding.aliases?.greet ?? 'greet'
            if (!Object.hasOwn(asset.clips, clip)) return

            // 插件或剧情脚本可以改用另一段动作，或在不宜寒暄的场合取消请求。
            scope.request(
              'user:salute',
              { npc, clip, asset },
              ({ clip }) => {
                if (!Object.hasOwn(asset.clips, clip)) return
                const track = bindSpriteTrack(scope, asset, {
                  id: id + '/' + npc.id,
                  slots: [slot],
                  initial: clip,
                  phases: ['world'],
                  oneShot: true,
                  finish: 'release',
                  priority: 10,
                  style: { scale: binding.scale || undefined, flipX: binding.flip },
                  transform: (name, index) => {
                    const t = index / Math.max(1, asset.clips[name].frames.length - 1)
                    return { x: binding.dx ?? 0, y: (binding.dy ?? 0) - 4 * Math.sin(Math.PI * t) }
                  },
                })
                track.speed = (binding.rate ?? 100) / 100
                // 离开视野由感知作用域收尾，交互和播放完毕也可以提前交还画笔。
                const stop = () => track.scope.dispose()
                track.scope.on('npc:interact', stop, { target: npc.id })
                track.scope.on('animation:end', ({ data }) => {
                  if (data.track === track) stop()
                })
                if (!track.play(clip, { restart: true })) stop()
              },
              npc.id,
            )
          },
          { target: id },
        )
      })
    },
  }
}
