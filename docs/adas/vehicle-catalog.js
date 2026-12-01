import {vehicleAdditions} from './vehicle-library/vehicle-additions.js';
import {clayVehicleCatalog} from './clay-vehicle-catalog.js';
export const trafficModelSpec=Object.freeze({
 id:'model-y',name:'Tesla Model Y',label:'特斯拉 Model Y',length:4.75,author:'Nieve5677',
 source:'https://sketchfab.com/3d-models/tesla-model-y-bc8ac22c744b4d11b92f2f31ab0297d0',
 license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
 adaptation:'Exterior rebuilt from the original model with body seams preserved, rear fascia refined, and neutral materials applied',
 preparedSource:'https://github.com/Paxton0209/DriveScene-Studio-Community/blob/6d09b1e01457c04c22ddf6fb81b8a3a744868345/studio/engine/assets/traffic-README.md'
});
export const vehicleCatalog=Object.freeze([
 {id:'x6',name:'BMW X6',label:'宝马 X6',author:'vecarz (heynic)',source:'https://sketchfab.com/3d-models/bmw-x6m-competition-assetto-wwwvecarzcom-3979a908081948e0971f5a5380b60a0f'},
 {id:'model-3',name:'Tesla Model 3',label:'特斯拉 Model 3',author:'RBLXSupercars',source:'https://sketchfab.com/3d-models/2024-tesla-model-3-fd22be415215453693d67e33aa7812d0'},
 {id:'ix',name:'BMW iX',label:'宝马 iX',author:'DisneyCars (supercarmodels)',source:'https://sketchfab.com/3d-models/2024-bmw-ix-b277d6b6109845ffb3cc5de325e71948'},
 {id:'xc90',name:'Volvo XC90',label:'沃尔沃 XC90',author:'Nieve5677',source:'https://sketchfab.com/3d-models/volvo-xc90-8135a6c9c9344079bfaefc9d747e2ceb'},
 ...vehicleAdditions
]);
export function vehicleSpec(id){return vehicleCatalog.find(model=>model.id===id)||vehicleCatalog[0];}
export function nearbyVehicleSpec(id){return id===trafficModelSpec.id?trafficModelSpec:clayVehicleCatalog.find(model=>model.id===id)||vehicleSpec(id);}
export function vehicleReadme(readme,id,parkedIds=[]){
 const model=vehicleSpec(id);
 const nearby=[...new Set(parkedIds)].filter(parkedId=>parkedId!==id).map(parkedId=>nearbyVehicleSpec(parkedId));
 const attribution=nearby.length?'\n\n旁车模型：\n'+nearby.map(model=>model.procedural
  ?`${model.label} — ${model.author}（程序化建模）`
  :`${model.label} — ${model.author}（${model.license||'CC BY 4.0'}）\n${model.source}${model.preparedSource?`\n处理来源：${model.preparedSource}\n许可：${model.licenseUrl}\n改动：${model.adaptation}`:''}`).join('\n'):'';
 return readme.replace(/Vehicle: BMW[^\n]+/,`车辆：${model.label}（${model.name}），作者：${model.author}。模型元数据声明采用 CC BY 4.0 许可。已优化用于网页交付的几何与纹理，并调整材质、朝向和比例。${model.id==='911-gt3-r'?'保留原模型的 Rennsport 赛车涂装。':''}\n模型来源：${model.source}\n车辆资源库：vehicle-library/README.md`)+attribution;
}
