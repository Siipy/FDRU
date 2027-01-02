// FREEPORT. Keep relative paths for subdirectory hosting.
import * as THREE from './vendor/three.module.min.js'

export const surfaces = {
  cobbles: ['cobblestone_floor_01', true],
  street: ['asphalt_02', true],
  render: ['plastered_wall', true],
  weathered: ['rough_plaster_broken', false],
  brick: ['red_brick_03', false],
  grass: ['aerial_grass_rock', false],
  quay: ['rock_wall_02', true],
  pavement: ['pavement_03', true],
  roof: ['roof_tiles_14', false],
}

export const skyNames = ['day', 'sunset']
export const assetURL = (name) => new URL('./assets/' + name + '.jpg', import.meta.url)

export function createLibrary(renderer) {
  const loader = new THREE.TextureLoader()
  const cache = new Map()
  const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8)
  function texture(id, normal = false, panorama = false) {
    if (!cache.has(id)) {
      const map = loader.loadAsync(assetURL(id).href).then((t) => {
        if (!normal) t.colorSpace = THREE.SRGBColorSpace
        if (panorama) t.mapping = THREE.EquirectangularReflectionMapping
        else {
          t.wrapS = t.wrapT = THREE.RepeatWrapping
          t.anisotropy = anisotropy
        }
        return t
      })
      cache.set(id, map)
    }
    return cache.get(id)
  }
  return {
    sky: (name) => texture(name, false, true),
    async material(name, { normals = true, ...params } = {}) {
      const [id, hasNormal] = surfaces[name]
      const [map, normalMap] = await Promise.all([
        texture(id),
        hasNormal && normals ? texture(id + '-n', true) : null,
      ])
      return new THREE.MeshStandardMaterial({ map, normalMap, ...params })
    },
    async dispose() {
      const pending = Array.from(cache.values())
      cache.clear()
      for (const result of await Promise.allSettled(pending)) {
        if (result.status === 'fulfilled') result.value.dispose()
      }
    },
  }
}
