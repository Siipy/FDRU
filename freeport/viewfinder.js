// The preview is a shallow copy used only by the renderer. The game clock,
// weather, contracts and serialised game never receive the preview values.
const lighting = [
  ['Live', null],
  ['First light', 6.95],
  ['Midday', 13.1],
  ['Sunset', 18.97],
  ['Blue hour', 19.86],
  ['Night', 23.4],
]
const weather = [null, 'Rain', 'Clear']
export function viewfinder() {
  let time = 0,
    sky = 0,
    focus = false
  return {
    reset() {
      time = sky = 0
      focus = false
    },
    adjust(key, quality) {
      if (key === 'KeyT') time = (time + 1) % lighting.length
      else if (key === 'KeyR') sky = (sky + 1) % weather.length
      else if (key === 'KeyB' && quality > 0) focus = !focus
      else return false
      return true
    },
    scene(state) {
      if (!time && !sky) return state
      return { ...state, hour: lighting[time][1] ?? state.hour, weather: weather[sky] ?? state.weather }
    },
    get focus() {
      return focus
    },
    get name() {
      return lighting[time][0]
    },
    get preview() {
      return !!(time || sky)
    },
  }
}
