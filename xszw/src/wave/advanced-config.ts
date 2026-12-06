import type { CurveId, Params } from './model'
import { optionLabel } from './labels'

export const advancedNames = {
  ParticleSurface:'粒子曲面', FiberFlow:'流体光纤', RadialField:'放射光场',
  ContourField:'等高线光场', LiquidField:'液态光场',
} as const
export type AdvancedMode = keyof typeof advancedNames
export const isAdvanced = (mode:string):mode is AdvancedMode => Object.hasOwn(advancedNames,mode)

type Spec = readonly [string,number,number,number,number,string?]
const pct=(name:string,value:number,min=0,max=100):Spec=>[name,value,min,max,1,'%']
const integer=(name:string,value:number,min:number,max:number):Spec=>[name,value,min,max,1]
const real=(name:string,value:number,min:number,max:number,unit?:string):Spec=>[name,value,min,max,.1,unit]
const angle=(name:string,value:number):Spec=>[name,value,-180,180,1,'°']
const px=(name:string,value:number,min=.2,max=12):Spec=>real(name,value,min,max,'像素')
const axis=(name:string,value:number):Spec=>pct(name,value,-80,180)

export const advancedSpecs = {
  ParticleSurface:{
    surfaceType:integer('曲面类型',1,0,6), surfaceCols:integer('横向粒子数量',145,12,220), surfaceRows:integer('纵向粒子数量',92,8,145),
    surfaceSize:px('粒子大小',2.3,.4,15), surfaceAmp:pct('曲面振幅',49,0,160), surfacePitch:angle('摄像机俯仰角',21),
    surfaceShape:integer('粒子形状',0,0,3), surfaceSizeNoise:pct('粒子大小随机性',22), surfaceSpacing:pct('粒子间距',100,35,155),
    surfaceWidth:pct('曲面宽度',132,15,210), surfaceDepth:pct('曲面深度',115,15,210),
    surfaceFreqX:real('横向频率',2.1,.3,8), surfaceFreqZ:real('纵向频率',2.7,.3,8), surfacePhase:angle('曲面相位',5),
    surfaceNoise:pct('噪声强度',18), surfaceNoiseScale:real('噪声尺度',3.5,1,12), surfaceSmooth:pct('曲面平滑度',79),
    surfaceScatter:pct('粒子离散程度',0), surfaceGrid:integer('粒子连接线',0,0,1), surfaceGridAlpha:pct('连接线透明度',28),
    surfaceFade:pct('深度渐隐',76), surfaceHeightColor:pct('高度颜色映射',40), surfaceYaw:angle('摄像机旋转角',-7), surfacePerspective:pct('透视强度',71),
  },
  FiberFlow:{
    fiberPath:integer('路径造型',0,0,6), fiberCount:integer('光纤数量',33,5,180), fiberWidth:px('光纤粗细',1.9),
    fiberBundle:pct('光束宽度',72,5,145), fiberCurve:pct('路径弯曲',85,-100,130), fiberTwist:angle('扭转角度',92),
    fiberSpacing:pct('光纤间距',100,25,165), fiberStart:pct('起点聚集度',31), fiberEnd:pct('终点聚集度',27), fiberSpread:pct('中段扩散度',24,0,160),
    fiberTwistFreq:real('扭转频率',1.5,.2,7), fiberDepth:pct('纵深分布',47), fiberNoise:pct('流线扰动',14), fiberOpacityNoise:pct('透明度随机性',52),
    fiberFadeStart:pct('起点渐隐',6), fiberFadeEnd:pct('终点渐隐',12), fiberEnergyLength:pct('能量流长度',22,2,80),
    fiberEnergySpeed:integer('能量流速度',2,0,8), fiberTrail:pct('拖尾长度',42), fiberPathColor:pct('路径颜色渐变',65),
  },
  RadialField:{
    radialType:integer('放射模式',0,0,5), radialCount:integer('射线数量',116,6,300), radialX:axis('放射中心 X',50), radialY:axis('放射中心 Y',50),
    radialSpan:integer('放射角度范围',360,12,360), radialLength:pct('射线长度',116,5,200),
    radialCenters:integer('放射中心数量',1,1,5), radialHole:pct('中心半径',0,0,50), radialAngle:angle('放射起始角度',0),
    radialLengthNoise:pct('长度随机性',78), radialWidth:px('射线粗细',1.5), radialBend:pct('射线弯曲',0,-100,100),
    radialSpiral:pct('螺旋强度',0,-100,100), radialJitter:pct('角度扰动',66), radialCore:pct('核心亮度',94,0,170),
    radialHalo:pct('核心光晕半径',19,1,95), radialFadeIn:pct('内部渐隐',5), radialFadeOut:pct('外部渐隐',51),
    radialEllipse:pct('放射椭圆比例',100,25,260), radialPerspective:pct('空间透视',39), radialStroke:integer('射线样式',0,0,3),
  },
  ContourField:{
    contourType:integer('高度场类型',1,0,6), contourCount:integer('等高线数量',35,5,100), contourWidth:px('线条粗细',1.2),
    contourPeaks:integer('地形中心数量',5,1,8), contourX:axis('地形中心 X',55), contourY:axis('地形中心 Y',44),
    contourInterval:pct('等值间隔',100,20,180), contourSpacing:pct('线条间距',100,15,180),
    contourHeight:pct('山峰高度',100,15,170), contourRange:pct('山峰范围',39,8,100), contourAmp:pct('地形振幅',93,10,160),
    contourNoise:pct('噪声强度',38), contourNoiseScale:real('噪声尺度',3.4,.8,14), contourOctaves:integer('噪声层数',3,1,5),
    contourSmooth:pct('地形平滑度',67), contourStretch:pct('横纵拉伸',108,30,250), contourWarp:pct('曲线扭曲',43),
    contourDash:pct('等高线断续',0), contourMajor:integer('主等高线间隔',5,2,20), contourMajorWidth:px('主等高线粗细',2.2),
    contourHeightColor:pct('高度颜色映射',64), contourFill:integer('区域填充',0,0,1), contourEdge:pct('边缘渐隐',11),
  },
  LiquidField:{
    liquidMaterial:integer('材质模式',0,0,4), liquidCount:integer('液态形体数量',3,1,7), liquidSize:pct('液态形体大小',57,10,135),
    liquidFusion:pct('形体融合度',36), liquidWarp:pct('形变强度',69), liquidX:axis('液态中心 X',50),
    liquidY:axis('液态中心 Y',53), liquidTension:pct('表面张力感',52), liquidViscosity:pct('黏度感',65),
    liquidFrequency:real('形变频率',2.0,.4,7), liquidDirection:angle('流场方向',-21), liquidComplexity:pct('流场复杂度',50),
    liquidSmooth:pct('表面平滑度',68), liquidRough:pct('材质粗糙度',21), liquidSpecular:pct('高光强度',104,0,180),
    liquidHighlight:pct('高光尺寸',36), liquidFresnel:pct('边缘高光',80), liquidTransparency:pct('表面透明度',61),
    liquidRefraction:pct('折射强度',65), liquidDispersion:pct('色散强度',44), liquidEmission:pct('内部发光',26),
    liquidThickness:pct('材质厚度感',64), liquidLightAngle:angle('光源方向',-35), liquidEdge:pct('边缘柔化',22),
  },
} as const
export const advancedControls = {...advancedSpecs.ParticleSurface,...advancedSpecs.FiberFlow,...advancedSpecs.RadialField,
  ...advancedSpecs.ContourField,...advancedSpecs.LiquidField,
  previewQuality:integer('预览质量',1,0,2), exportQuality:integer('导出质量',2,0,2),
}
export type AdvancedKey = keyof typeof advancedControls
export const advancedKeys = Object.fromEntries(Object.entries(advancedSpecs).map(([mode,specs])=>[
  mode,[...Object.keys(specs),'previewQuality','exportQuality'],
])) as Record<AdvancedMode,AdvancedKey[]>
export const advancedSwitches = ['surfaceGrid','contourFill'] as const
export const advancedChoices:Partial<Record<AdvancedKey,readonly string[]>> = {
  surfaceType:['平面网格','连续海浪','多重山峰','中心涟漪','环形波动','噪声地形','自定义高度场'],
  surfaceShape:['圆点','方点','菱形','短线'],
  fiberPath:['S 形流线','弧形光束','波浪形光纤','螺旋扭转','双螺旋','交叉光束','自定义贝塞尔路径'],
  radialType:['360° 环形放射','扇形光场','单侧放射','螺旋旋涡','多中心放射','空间隧道'],
  radialStroke:['连续射线','圆弧光线','分段光线','能量拖尾'],
  contourType:['单中心山峰','多中心地形','连续山脉','水波涟漪','流体磁场','有机噪声地形','自定义控制点高度场'],
  liquidMaterial:['液态玻璃','发光凝胶','液态金属','虹彩流体','柔和液态渐变'],
  previewQuality:['快速','标准','精细'], exportQuality:['快速','标准','精细'],
}
export const advancedCurves:Record<AdvancedMode,Partial<Record<CurveId,string>>> = {
  ParticleSurface:{amplitude:'曲面高度',density:'粒子密度',center:'空间深度',brightness:'颜色分布'},
  FiberFlow:{center:'主路径',amplitude:'光束宽度',density:'聚拢程度',brightness:'亮度分布',upper:'扭转程度'},
  RadialField:{brightness:'径向亮度',amplitude:'射线长度',density:'角度分布',upper:'扭曲程度'},
  ContourField:{amplitude:'高度场',density:'层级间距',brightness:'局部能量强度'},
  LiquidField:{amplitude:'形体变化',brightness:'内部亮度',density:'颜色分布',upper:'形变强度'},
}
type Motion = Params['animation']
export const advancedMotionLabels:Record<AdvancedMode,Partial<Record<Motion,string>>> = {
  ParticleSurface:{Flow:'波浪传播',Breathing:'曲面呼吸','Organic motion':'地形流动',Converge:'粒子聚合',Dissolve:'粒子消散','Traveling wave':'径向涟漪',Reveal:'摄像机旋转'},
  FiberFlow:{Flow:'沿路径流动',Breathing:'光纤呼吸','Organic motion':'整体飘动',Pulse:'能量传输',Converge:'光束聚合',Reveal:'光束展开','Traveling wave':'连续扭转'},
  RadialField:{Pulse:'能量爆发',Flow:'向外扩散',Converge:'向内吸附','Organic motion':'持续旋转',Breathing:'脉冲呼吸','Traveling wave':'空间穿梭'},
  ContourField:{Flow:'地形流动','Organic motion':'中心移动',Breathing:'等高线扩散',Dissolve:'噪声演化','Traveling wave':'波纹传播',Converge:'多中心融合'},
  LiquidField:{Converge:'流体融合',Breathing:'缓慢形变',Flow:'内部光线流动',Reveal:'液滴聚合',Dissolve:'液滴分离','Organic motion':'表面涌动','Traveling wave':'颜色流动'},
}
export const fieldMotionLabel=(mode:string|undefined,value:Motion)=>
  (mode&&isAdvanced(mode)?advancedMotionLabels[mode][value]:undefined)??optionLabel(value)
