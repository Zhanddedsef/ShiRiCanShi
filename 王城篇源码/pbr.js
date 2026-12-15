import * as T from 'three'
import wall from './maps/wall.jpg'
import wn from './maps/wn.jpg'
import plate from './maps/plate.jpg'
import pn from './maps/pn.jpg'
import pr from './maps/pr.jpg'
import floor from './maps/floor.jpg'
import fn from './maps/fn.jpg'
import fr from './maps/fr.jpg'
import slate from './maps/slate.jpg'
import { mat } from './art'
const loader = new T.TextureLoader()
let pending = []
function load(url, color = false) {
  let done
  pending.push(new Promise((resolve) => (done = resolve)))
  let m = loader.load(url, done, undefined, done)
  if (color) m.colorSpace = T.SRGBColorSpace
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 8
  return m
}
const metal = {
  map: load(plate, true),
  normalMap: load(pn),
  normalScale: new T.Vector2(0.67, 0.67),
  roughnessMap: load(pr),
}
export const rockmap = {
    map: load(wall, true),
    normalMap: load(wn),
    normalScale: new T.Vector2(0.82, 0.82),
  },
  roadmap = {
    map: load(floor, true),
    normalMap: load(fn),
    roughnessMap: load(fr),
    normalScale: new T.Vector2(0.83, 0.83),
  },
  slab = load(slate, true)
export const ready = Promise.all(pending)
export function iron(color, rough = 0.61, met = 0.75) {
  let o = mat(color, met, rough, { ...metal, side: T.DoubleSide })
  o.color.multiplyScalar(4.48)
  return o
}
export function blocks(color, sz = 3.7, maps = rockmap) {
  let o = mat(color, 0.045, 0.91, { ...maps })
  o.userData.units = sz
  return o
}
