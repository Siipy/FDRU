// Travel in metres per full left-right stride. Couple the cycle to distance,
// so sprinting has a flight phase and pushing against a wall comes to rest.
import { pi, mix, clamp } from './layout.js'
const weight = (n, a, b) => clamp((n - a) / (b - a), 0, 1)
export function cycleLength(speed) {
  return (
    1.435 +
    0.606 * weight(speed, 1.65, 3.75) +
    1.278 * weight(speed, 3.75, 7.3) +
    0.14 * Math.max(0, speed - 7.3)
  )
}
const first = 0.438,
  second = 0.34,
  heel = 0.124
const smooth = (t) => t * t * (3 - 2 * t)
// Solve the hip, knee and ankle from a foot path. Positive z is behind
// the character. The sole rolls over the heel, plant, then push-off.
function stride(u, s, v, jog, run, length, slope) {
  const stance = 0.536 - 0.13 * jog - 0.137 * run
  const reach = Math.min(0.47, (length * stance) / 2)
  let z, angle, lift
  if (u < stance) {
    const k = u / stance
    z = reach * (2 * k - 1)
    angle = 0.18 * (1 - smooth(Math.min(1, k * 4))) - (0.367 + 0.19 * run) * smooth(weight(k, 0.626, 1))
    lift = 0
  } else {
    const k = (u - stance) / (1 - stance),
      arc = Math.sin(k * pi)
    z = reach * Math.cos(k * pi) + (0.059 + 0.19 * run) * arc * (1 - k)
    angle = mix(-0.367 - 0.19 * run, 0.18, smooth(k)) - (0.432 + 0.406 * run) * arc
    lift = (0.087 + 0.099 * jog + 0.092 * run) * arc * (1.365 - 0.847 * k)
  }
  angle *= v
  const sole =
    (Math.max(0.086 * Math.sin(angle), -0.186 * Math.sin(angle)) + heel * Math.cos(angle)) *
    Math.hypot(1, slope)
  return { s, z: mix(0.051 * s, z, v), angle, foot: sole + v * lift }
}
export function legs(phase, speed, slope = 0) {
  const v = weight(speed, 0, 1.24),
    jog = weight(speed, 1.65, 3.75),
    run = weight(speed, 3.75, 7.3)
  const cycle = phase / (2 * pi)
  const length = cycleLength(speed)
  const feet = [-1, 1].map((s) => {
    const t = cycle + (s < 0 ? 0.5 : 0)
    return stride(t - Math.floor(t), s, v, jog, run, length, slope)
  })
  const pulse = Math.cos(phase * 2 - 0.087)
  let height = 0.894 - v * (0.022 + 0.026 * jog + 0.034 * run) - v * 0.019 * pulse
  for (const foot of feet) {
    foot.foot += slope * foot.z
    // Accommodate an extended heel without stretching the leg.
    height = Math.min(height, foot.foot + Math.sqrt(Math.max(0, (first + second - 0.004) ** 2 - foot.z ** 2)))
  }
  for (const foot of feet) {
    const y = height - foot.foot,
      z = foot.z
    const cosine = (y * y + z * z - first * first - second * second) / (2 * first * second)
    const knee = -Math.acos(clamp(cosine, -1, 1))
    const hip = Math.atan2(-z, y) + Math.atan2(-second * Math.sin(knee), first + second * Math.cos(knee))
    foot.hip = hip
    foot.knee = knee
    foot.ankle = foot.angle - hip - knee - Math.atan(slope)
  }
  return { height, feet, v, run, jog }
}
export function animate(pivot, torso, head, limbs, id) {
  return (t, phase, speed, air = false, swim = false, wave = false, pilot = false, slope = 0) => {
    const { height, feet, v, run, jog } = legs(phase, speed, slope)
    const sway = Math.sin(phase - 0.47),
      stroke = Math.cos(phase + 0.156)
    const breath = Math.sin(t * 2.18 + id)
    const idle = 1 - v
    pivot.position.set(
      0.021 * sway * v + 0.011 * idle * Math.sin(t * 0.95 + id),
      height + 0.048 + 0.003 * idle * breath,
      0,
    )
    pivot.rotation.z = -0.016 + Math.sin(phase) * v * 0.027 + 0.009 * Math.sin(t * 1.12 + id) * idle
    torso.rotation.x = -0.039 - jog * 0.107 - run * 0.111 + 0.009 * breath * idle
    torso.rotation.y = -stroke * v * (0.117 + 0.103 * run) + idle * Math.sin(t * 0.91 + id) * 0.052
    torso.rotation.z = -pivot.rotation.z * 0.84
    head.rotation.x = -torso.rotation.x * 0.79 + idle * Math.sin(t * 0.75 + id) * 0.035
    head.rotation.y = Math.sin(t * 0.91 + id) * 0.184 * idle - 0.43 * torso.rotation.y
    if (pilot) {
      pivot.position.set(0, 0.77 + 0.005 * breath, 0)
      pivot.rotation.z = 0
      torso.rotation.set(-0.235, 0, 0)
      head.rotation.x = 0.18
    } else if (swim) {
      pivot.position.set(0, 0.73 + 0.035 * sway, 0.25)
      pivot.rotation.z = 0
      torso.rotation.set(-1.07, 0.087 * sway, 0.11 * stroke)
      head.rotation.x = 0.84
    } else if (air) {
      pivot.position.y = 0.857
      torso.rotation.x = -0.227
      head.rotation.x = 0.212
    }
    for (const [i, { hip, knee, ankle, arm, elbow, s }] of limbs.entries()) {
      const foot = feet[i]
      hip.rotation.x = foot.hip
      knee.rotation.x = foot.knee
      ankle.rotation.x = foot.ankle
      hip.rotation.z = s * 0.033 * (1 - v)
      ankle.rotation.y = -s * 0.114 * (1 - v * 0.68)
      arm.rotation.x =
        -stroke * s * v * (0.47 + 0.167 * run) - 0.184 - 0.257 * jog + 0.033 * Math.cos(t * 1.58 + s) * idle
      arm.rotation.z = s * (0.093 + 0.018 * Math.sin(t * 1.6 + s) + v * 0.034)
      elbow.rotation.x = 0.34 + 0.13 * v + 0.596 * jog + 0.246 * run + 0.03 * breath * idle
      elbow.rotation.z = 0
      if (pilot) {
        arm.rotation.x = 1.054
        arm.rotation.z = -s * 0.136
        elbow.rotation.x = 1.02
        hip.rotation.x = 1.476
        knee.rotation.x = -1.59
        ankle.rotation.x = 0.114
      } else if (swim) {
        hip.rotation.x = -0.94 + s * 0.34 * sway
        knee.rotation.x = -0.32 - s * 0.172 * stroke
        ankle.rotation.x = -0.24
        arm.rotation.x = phase + (s === 1 ? pi : 0)
        arm.rotation.z = s * 0.53
        elbow.rotation.x = 0.63
      } else if (air) {
        hip.rotation.x = s * 0.49 + 0.39
        knee.rotation.x = -0.98
        ankle.rotation.x = 0.145
        arm.rotation.x = -s * 0.9
        arm.rotation.z = s * 0.806
      } else if (wave && s === 1) {
        arm.rotation.x = mix(arm.rotation.x, 1.346 + 0.19 * breath, wave)
        arm.rotation.z = mix(arm.rotation.z, 0.743, wave)
        elbow.rotation.x = mix(elbow.rotation.x, 1.605 + 0.133 * breath, wave)
        elbow.rotation.z = wave * 0.326 * Math.sin(6.71 * t)
      }
    }
  }
}
