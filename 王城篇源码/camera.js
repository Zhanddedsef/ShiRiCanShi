import { MathUtils } from 'three'
const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
export function chase(keys) {
  let yaw = 0,
    pitch = 0,
    normalPitch = 0,
    free = false,
    dx = 0,
    dy = 0,
    turn = 0
  const held = () => keys.has('ControlLeft') || keys.has('ControlRight')
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !(document.pointerLockElement || e.target.id === 'view')) return
    dy += e.movementY * 0.004
    if (held()) {
      dx -= e.movementX * 0.005
    } else turn -= e.movementX * 0.005
  })
  function reset(a = 0, b = 0) {
    yaw = a
    normalPitch = pitch = b
    free = false
    dx = dy = turn = 0
  }
  function steer(dt) {
    let x = turn
    turn = 0
    let arrows = held() ? 0 : Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))
    return held() ? 0 : x + arrows * dt * 2.38
  }
  function follow(dt, facing, tilt = 0, tower = false, panorama = false) {
    const limit = Math.PI / 2 - 0.002
    const vertical = dy + dt * (Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))) * 1.63
    if (held() || panorama) {
      yaw += dx + turn + dt * (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * 2.18
      pitch = MathUtils.clamp(pitch + vertical, tower ? -limit : -0.95, tower ? limit : 1.36)
      free = true
    } else {
      if (tower) {
        normalPitch = MathUtils.clamp(normalPitch + vertical, -limit, limit)
        tilt = normalPitch
        if (!free) pitch = tilt
      }
      let diff = delta(facing, yaw)
      yaw += diff * (1 - Math.exp(-dt * (free ? 10 : 27)))
      pitch += (tilt - pitch) * (1 - Math.exp(-dt * 11))
      if (Math.abs(diff) < 0.004 && Math.abs(pitch - tilt) < 0.004) {
        yaw = facing
        pitch = tilt
        free = false
      }
    }
    turn = dx = dy = 0
    return { yaw, pitch, free: held() || free }
  }
  return {
    held,
    reset,
    steer,
    follow,
    clear: () => {
      turn = dx = dy = 0
    },
  }
}
