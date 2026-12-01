import {MeshPhysicalMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fetchAsset} from './asset-request.js';
import {decompressAsset} from './decompress-asset.js';
import {trafficModelSpec} from './vehicle-catalog.js';

let request;
export function loadTrafficModelY(){
 if(!request){
  request=(async()=>{
   const url=new URL('./assets/traffic-model-y/model-y.glb.gz?v=v0.3',import.meta.url);
   const bytes=await decompressAsset(await fetchAsset(url));
   const {scene:root}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'');
   const finish=new MeshPhysicalMaterial({
    vertexColors:true,roughness:.5,metalness:.02,clearcoat:.18,clearcoatRoughness:.42,specularIntensity:.38
   });
   root.name=trafficModelSpec.label;
   root.userData.vehicleSpec=trafficModelSpec;
   root.traverse(object=>{
    if(!object.isMesh)return;
    object.material=finish;
   });
   return {...trafficModelSpec,root};
  })().catch(error=>{request=null;throw error;});
 }
 return request;
}
