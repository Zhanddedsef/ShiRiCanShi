// Time before contact when the animation starts driving into the attack.
export function arcLead(kind) {
  switch (kind) {
    case 'quick':
      return 0.126
    case 'spin':
      return 0.71
    case 'pierce':
    case 'rush':
      return 0.36
    case 'claw':
      return 0.31
    case 'tail':
      return 0.505
    case 'dive':
      return 0.48
    default:
      return 0.172
  }
}
export const tellLead = 0.3,
  landing = 0.925,
  liftOff = 0.055,
  flaskAtMouth = 0.21

// One supporting foot changes at each half cycle. Restarts start on the next supporting foot.
export function gaitClock() {
  let phase = 0,
    moving = false
  return (walk, advance, turn = 0) => {
    const previous = Math.floor(phase / Math.PI)
    const starting = walk && !moving
    if (starting) phase = (previous + 1) * Math.PI
    phase += walk ? advance : turn
    moving = walk
    const contact = starting || Math.floor(phase / Math.PI) !== previous
    return { phase, contact }
  }
}
