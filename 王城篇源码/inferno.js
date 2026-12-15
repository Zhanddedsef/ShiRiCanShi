import { Vector3 } from 'three'
// Both visuals and damage use these shield-local bounds. Positive z is the players' side.
export const width = 3.48,
  back = 6.25,
  front = 0.24,
  warning = 3.6,
  duration = 8.25,
  rally = 3.45
export function formation(pos) {
  const yaw = Math.atan2(pos.x, pos.z)
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const ahead = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
  const center = pos.clone().addScaledVector(ahead, 5.25).addScaledVector(right, 4.98)
  const local = (x, y, z) => center.clone().addScaledVector(right, x).addScaledVector(ahead, -z).setY(y)
  const delta = new Vector3()
  function covers(p) {
    delta.subVectors(p, center)
    const z = -delta.dot(ahead)
    return Math.abs(delta.dot(right)) <= width && z >= front && z <= back
  }
  return { yaw, center, local, covers, elapsed: 0, next: warning }
}
