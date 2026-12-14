import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { MaterialMaps } from './render'

export const environments = [
  { name: '摄影棚', file: 'studio_small_03_1k.exr' },
  { name: '威尼斯日落', file: 'venice_sunset_1k.exr' },
  { name: '晴天户外', file: 'syferfontein_18d_clear_1k.exr' },
  { name: '罗格兰夜景', file: 'rogland_clear_night_1k.hdr' },
]
export type Environment = { url: string; kind: 'hdr' | 'exr' }
export const bundledEnvironment = (file: string): Environment => ({
  url: import.meta.env.BASE_URL + 'material-hdri/' + file,
  kind: file.endsWith('.exr') ? 'exr' : 'hdr',
})

const geometries: Record<string, () => THREE.BufferGeometry> = {
  sphere: () => new THREE.SphereGeometry(.95, 128, 90),
  plane: () => new THREE.PlaneGeometry(1.8, 1.8, 96, 96),
  cube: () => new THREE.BoxGeometry(1.42, 1.42, 1.42, 48, 48, 48),
  rounded: () => new RoundedBoxGeometry(1.53, 1.53, 1.53, 12, .19),
  cylinder: () => new THREE.CylinderGeometry(.76, .76, 1.52, 100, 56),
}

function toTexture(bytes: MaterialMaps[string] | undefined, size: number, color = false) {
  if (!bytes) return null
  const texture = new THREE.DataTexture(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), size, size)
  texture.flipY = true
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 16
  texture.needsUpdate = true
  return texture
}

export function HdriPreview({ readMaps, size, shape, environment, exposure, showSky, directX, heightScale, onUnavailable, capture }: {
  readMaps: () => MaterialMaps; size: number; shape: string; environment: Environment; exposure: number; showSky: boolean;
  directX: boolean; heightScale: number; onUnavailable: () => void; capture: { current: (() => HTMLCanvasElement) | null }
}) {
  const maps = readMaps()
  const host = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const ready = useRef<{
    renderer: THREE.WebGLRenderer; material: THREE.MeshStandardMaterial; mesh: THREE.Mesh; scene: THREE.Scene;
    environmentMap: THREE.Texture | null; sky: THREE.Texture | null; render: () => void; pmrem: THREE.PMREMGenerator;
  } | null>(null)
  useEffect(() => {
    const target = host.current
    if (!target) return
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }) }
    catch { onUnavailable(); return }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.domElement.setAttribute('aria-label', '三维材质预览')
    renderer.domElement.setAttribute('role', 'img')
    target.append(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#151515')
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 40)
    camera.position.set(1.7, 1.05, 3.3)
    const orbit = new OrbitControls(camera, renderer.domElement)
    orbit.enablePan = false
    orbit.minDistance = 2.25
    orbit.maxDistance = 8
    const material = new THREE.MeshStandardMaterial({ color: '#c2c2c2', roughness: .5 })
    const mesh = new THREE.Mesh(geometries.sphere(), material)
    scene.add(mesh)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const render = () => renderer.render(scene, camera)
    orbit.addEventListener('change', render)
    const observer = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = target
      if (!clientWidth || !clientHeight) return
      renderer.setSize(clientWidth, clientHeight)
      camera.aspect = clientWidth / clientHeight
      // Keep the model inside the shorter dimension of a portrait viewport.
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(17)) / Math.min(1, camera.aspect)))
      camera.updateProjectionMatrix()
      render()
    })
    observer.observe(target)
    capture.current = () => { render(); return renderer.domElement }
    ready.current = { renderer, material, mesh, scene, render, pmrem, environmentMap: null, sky: null }
    return () => {
      ready.current = null
      capture.current = null
      observer.disconnect()
      orbit.dispose()
      mesh.geometry.dispose()
      material.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [onUnavailable])

  const switches = useRef({ exposure, showSky })
  switches.current = { exposure, showSky }
  useEffect(() => {
    const state = ready.current
    if (!state) return
    const { scene, pmrem, render, mesh } = state
    let cancelled = false
    let source: THREE.Texture | undefined
    let lighting: THREE.WebGLRenderTarget | undefined
    setError('')
    const loader = environment.kind === 'exr' ? new EXRLoader() : new HDRLoader()
    void loader.loadAsync(environment.url).then(texture => {
      if (cancelled) { texture.dispose(); return }
      source = texture
      texture.mapping = THREE.EquirectangularReflectionMapping
      lighting = pmrem.fromEquirectangular(texture)
      state.environmentMap = lighting.texture
      state.sky = texture
      scene.environment = lighting.texture
      scene.background = switches.current.showSky ? texture : new THREE.Color('#151515')
      mesh.visible = Object.keys(mapsRef.current).some(key => key !== 'node')
      render()
    }).catch(() => {
      if (!cancelled) setError('环境贴图读取失败，请选择其他 HDRI。')
    })
    return () => {
      cancelled = true
      state.environmentMap = null
      state.sky = null
      scene.environment = null
      scene.background = new THREE.Color('#151515')
      lighting?.dispose()
      source?.dispose()
    }
  }, [environment])

  const mapsRef = useRef(maps)
  mapsRef.current = maps
  useEffect(() => {
    const state = ready.current
    if (!state) return
    const { material, mesh, render } = state
    material.map = toTexture(maps.base_color, size, true)
    material.normalMap = toTexture(maps.normal, size)
    material.normalScale.set(1, directX ? -1 : 1)
    material.metalnessMap = toTexture(maps.metallic, size)
    material.metalness = material.metalnessMap ? 1 : 0
    material.roughnessMap = toTexture(maps.roughness, size)
    material.roughness = material.roughnessMap ? 1 : .55
    material.aoMap = toTexture(maps.ambient_occlusion, size)
    material.alphaMap = toTexture(maps.alpha, size)
    material.transparent = Boolean(material.alphaMap)
    material.emissiveMap = toTexture(maps.emissive, size, true)
    material.emissive.set(material.emissiveMap ? 'white' : 'black')
    material.displacementMap = toTexture(maps.height, size)
    material.displacementScale = heightScale
    material.displacementBias = -heightScale / 2
    material.color.set(material.map ? 'white' : '#c2c2c2')
    material.needsUpdate = true
    mesh.visible = Object.keys(maps).some(key => key !== 'node')
    render()
    const textures = [material.map, material.normalMap, material.roughnessMap, material.metalnessMap, material.aoMap, material.alphaMap, material.emissiveMap, material.displacementMap]
    return () => textures.forEach(texture => texture?.dispose())
  }, [maps, size, directX, heightScale])

  useEffect(() => {
    const state = ready.current
    if (!state) return
    state.mesh.geometry.dispose()
    state.mesh.geometry = geometries[shape]()
    state.render()
  }, [shape])
  useEffect(() => {
    const state = ready.current
    if (!state) return
    state.renderer.toneMappingExposure = 2 ** exposure
    state.scene.background = showSky && state.sky ? state.sky : new THREE.Color('#151515')
    state.render()
  }, [showSky, exposure])

  return <div className="mc-hdri-view" ref={host}>{error && <span className="mc-preview-empty" role="alert">{error}</span>}</div>
}
