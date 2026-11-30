import {createModel3Reflections} from './model3-reflections.js';

export function finishExteriorSurface(material, role) {
 if (!material.isMeshStandardMaterial) return;
 if (role === 'paint') {
  material.color.multiplyScalar(.82);
  material.metalness = .25;
  material.roughness = Math.max(material.roughness, .27);
  if (!material.envMap) material.envMap = createModel3Reflections();
  material.envMapIntensity = .88;
  if (material.isMeshPhysicalMaterial) {
   material.clearcoat = .9;
   material.clearcoatRoughness = .21;
  }
 } else if (role === 'glass') {
  // Keep the windows opaque on exterior-only models, with a faint broad reflection.
  material.roughness = .42;
  material.envMapIntensity = .36;
  if (material.isMeshPhysicalMaterial) {
   material.clearcoat = Math.min(material.clearcoat, .12);
   material.specularIntensity = Math.min(material.specularIntensity, .45);
  }
 } else if (role === 'tail' || role === 'tail-lens') {
  material.emissiveIntensity *= .8;
 } else {
  return;
 }
 material.needsUpdate = true;
}
