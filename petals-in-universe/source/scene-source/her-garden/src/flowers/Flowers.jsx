import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SPECIES, SPECIES_KEYS } from './geometry'
import { layoutFlowers } from './layout'
import { windUniforms, windGLSL } from '../shaders/wind'
import { setHeads } from '../store'
import { SUN } from '../world/Landscape'
import { NEAR } from '../world/terrain'
import { GARDEN_RENDER_CONFIG } from '../../../../src/config/gardenRenderConfig'

/** One InstancedMesh per species. Wind and the mouse bend them on the GPU. */
function flowerMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 })
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, windUniforms)
    sh.uniforms.uSun = { value: SUN }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${windGLSL}\nattribute float aK;\nattribute float aPetal;\nattribute vec3 aTint;\nvarying float vGlow;\nvarying vec3 vWPos;\nvarying float vPetal;`)
      .replace('#include <color_vertex>', `#include <color_vertex>\n  vColor.rgb *= mix(vec3(1.0), aTint, aPetal);`)
      .replace(
        '#include <project_vertex>',
        `vec4 wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float flex = 0.16 * length(instanceMatrix[1].xyz);
        vec2 off = windAt(root.xz, aK, flex, uTime) + pointerPush(root.xz, aK, flex * 2.2);
        wp.xz += off;
        wp.y -= dot(off, off) * 0.6;
        vGlow = aPetal * uPointerOn * (1.0 - smoothstep(0.0, 2.4, length(root.xz - uPointer.xz)));
        vWPos = wp.xyz;
        vPetal = aPetal;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`
      )
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vGlow;\nvarying vec3 vWPos;\nvarying float vPetal;\nuniform vec3 uSun;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  if (!(dot(normal, normal) > 1e-6)) normal = vec3(0.0, 0.0, 1.0);`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  if (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.12 + vGlow * 0.35);
  // golden-hour translucency: petals glow when you look toward the low sun through them
  float back = pow(max(dot(normalize(vWPos - cameraPosition), uSun), 0.0), 4.0);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.5) * back * (0.25 + 0.5 * vPetal);`)
  }
  return m
}

export default function Flowers({ density = 1, farDetailScale = GARDEN_RENDER_CONFIG.flowerLod.farGeometryScale }) {
  const material = useMemo(() => flowerMaterial(), [])
  const batches = useMemo(() => {
    const { bySpecies, heads } = layoutFlowers(density)
    setHeads('mesh', heads)
    const dummy = new THREE.Object3D()
    return SPECIES_KEYS.flatMap((k) => {
      const list = bySpecies[k]
      if (list.length === 0) return []

      const makeMesh = (detail, capacity) => {
        const geometry = SPECIES[k].build(detail)
        const tint = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
        geometry.setAttribute('aTint', tint)
        const mesh = new THREE.InstancedMesh(geometry, material, capacity)
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        mesh.count = 0
        mesh.receiveShadow = true
        return { mesh, tint }
      }

      const chunkLists = Array.from({ length: GARDEN_RENDER_CONFIG.flowerLod.chunkCount }, () => [])
      list.forEach((flower) => {
        const normalizedDepth = (flower.z - NEAR.z0) / (NEAR.z1 - NEAR.z0)
        const chunkIndex = Math.max(0, Math.min(
          GARDEN_RENDER_CONFIG.flowerLod.chunkCount - 1,
          Math.floor(normalizedDepth * GARDEN_RENDER_CONFIG.flowerLod.chunkCount),
        ))
        chunkLists[chunkIndex]?.push(flower)
      })

      return chunkLists.flatMap((chunkFlowers, chunkIndex) => {
        if (chunkFlowers.length === 0) return []
        const near = makeMesh(1, chunkFlowers.length)
        const far = makeMesh(farDetailScale, chunkFlowers.length)
        const entries = chunkFlowers.map((flower) => {
          dummy.position.set(flower.x, flower.y - 0.02, flower.z)
          dummy.rotation.set(flower.tilt, flower.rot, flower.tilt * 0.6)
          dummy.scale.setScalar(flower.s)
          dummy.updateMatrix()
          return {
            x: flower.x,
            y: flower.y,
            z: flower.z,
            matrix: dummy.matrix.clone(),
            color: [flower.tint.r, flower.tint.g, flower.tint.b],
          }
        })

        return [{ key: `${k}-${chunkIndex}`, entries, near, far }]
      })
    })
  }, [density, farDetailScale, material])
  const lastLodCamera = useMemo(() => new THREE.Vector3(Infinity, Infinity, Infinity), [])

  useFrame(({ camera }) => {
    if (lastLodCamera.distanceToSquared(camera.position) < GARDEN_RENDER_CONFIG.flowerLod.updateDistance ** 2) return
    lastLodCamera.copy(camera.position)
    const nearDistanceSquared = GARDEN_RENDER_CONFIG.flowerLod.nearDistance ** 2
    let nearTotal = 0
    let farTotal = 0

    for (const batch of batches) {
      let nearCount = 0
      let farCount = 0
      const nearColors = batch.near.tint.array
      const farColors = batch.far.tint.array

      for (const entry of batch.entries) {
        const dx = entry.x - camera.position.x
        const dy = entry.y - camera.position.y
        const dz = entry.z - camera.position.z
        if (dx * dx + dy * dy + dz * dz <= nearDistanceSquared) {
          batch.near.mesh.setMatrixAt(nearCount, entry.matrix)
          nearColors.set(entry.color, nearCount * 3)
          nearCount += 1
        } else {
          batch.far.mesh.setMatrixAt(farCount, entry.matrix)
          farColors.set(entry.color, farCount * 3)
          farCount += 1
        }
      }

      for (const [lod, count] of [[batch.near, nearCount], [batch.far, farCount]]) {
        lod.mesh.count = count
        if (lod === batch.near) nearTotal += count
        else farTotal += count
        if (count === 0) continue
        lod.mesh.instanceMatrix.needsUpdate = true
        lod.tint.needsUpdate = true
        lod.mesh.computeBoundingSphere()
      }
    }

    const wrapper = document.querySelector('[data-scene-wrapper]')
    wrapper?.setAttribute('data-3d-flower-count', String(nearTotal + farTotal))
    wrapper?.setAttribute('data-3d-flower-near-count', String(nearTotal))
    wrapper?.setAttribute('data-3d-flower-far-count', String(farTotal))
  })

  useEffect(() => () => {
    for (const batch of batches) {
      batch.near.mesh.geometry.dispose()
      batch.far.mesh.geometry.dispose()
    }
    material.dispose()
  }, [batches, material])

  console.info('[valley] 3D flowers:', batches.reduce((count, batch) => count + batch.entries.length, 0))
  return (
    <group>
      {batches.flatMap((batch, index) => [
        <primitive key={`flower-near-${index}`} object={batch.near.mesh} />,
        <primitive key={`flower-far-${index}`} object={batch.far.mesh} />,
      ])}
    </group>
  )
}
