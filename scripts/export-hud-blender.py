"""Export the supplied Blender arrow without modifying its source project.

blender -b <project.blend> --python scripts/export-hud-blender.py -- <output-dir>
The GLB intentionally retains Blender coordinates; motion.json declares that basis.
"""
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils import Matrix

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes['01_箭头动画_透明输出']
bpy.context.window.scene = scene
arrows = sorted([o for o in scene.objects if o.type == 'MESH' and o.name.startswith('Arrow_')], key=lambda o: o.name)
assert len(arrows) == 5
def rounded(values):
    return [round(float(v), 7) for v in values]
frames = []
for frame in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(frame)
    items = []
    for arrow in arrows:
        p, q, s = arrow.matrix_world.decompose()
        items.append({'p': rounded(p), 'q': rounded((q.x, q.y, q.z, q.w)), 's': rounded(s)})
    frames.append(items)
camera = scene.camera
data = {
    'source': Path(bpy.data.filepath).name,
    'coordinates': 'Blender Z up, GLB export_yup=False',
    'fps': scene.render.fps, 'frameCount': len(frames),
    'width': scene.render.resolution_x, 'height': scene.render.resolution_y,
    'camera': {'position': rounded(camera.matrix_world.translation),
               'quaternion': rounded((camera.matrix_world.to_quaternion().x, camera.matrix_world.to_quaternion().y, camera.matrix_world.to_quaternion().z, camera.matrix_world.to_quaternion().w)),
               'horizontalFov': round(camera.data.angle_x, 9)},
    'frames': frames,
    'markers': [{'frame': m.frame, 'name': m.name} for m in scene.timeline_markers]
}
(out / 'motion.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf8')

# Bake the actual bevels and luminous curves from one shared arrow into meshes.
scene.frame_set(1)
original = arrows[0]
deps = bpy.context.evaluated_depsgraph_get()
parts = [original] + list(original.children)
exports = []
for index, part in enumerate(parts):
    evaluated = part.evaluated_get(deps)
    mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=deps)
    obj = bpy.data.objects.new('Arrow surface' if index == 0 else 'Arrow luminous edge ' + str(index), mesh)
    scene.collection.objects.link(obj)
    obj.matrix_world = original.matrix_world.inverted() @ part.matrix_world
    exports.append(obj)

# glTF supports Principled materials. Replace unsupported Cycles node composition
# with direct color attributes, preserving the source's actual corner colors.
for obj in exports:
    for slot in obj.material_slots:
        if not slot.material:
            continue
        old = slot.material
        mat = old.copy()
        slot.material = mat
        nodes = mat.node_tree.nodes
        principled = next((n for n in nodes if n.type == 'BSDF_PRINCIPLED'), None)
        emission = next((n for n in nodes if n.type == 'EMISSION'), None)
        if emission:
            color = tuple(emission.inputs['Color'].default_value)
            strength = emission.inputs['Strength'].default_value
            nodes.clear()
            principled = nodes.new('ShaderNodeBsdfPrincipled')
            principled.inputs['Base Color'].default_value = color
            principled.inputs['Emission Color'].default_value = color
            principled.inputs['Emission Strength'].default_value = strength
            output = nodes.new('ShaderNodeOutputMaterial')
            mat.node_tree.links.new(principled.outputs['BSDF'], output.inputs['Surface'])
        elif principled:
            attr = next((n for n in nodes if n.type == 'VERTEX_COLOR'), None)
            if attr:
                mat.node_tree.links.new(attr.outputs['Color'], principled.inputs['Base Color'])
                # Retain vertex colors for the faces and modest uniform emission.
                for link in list(principled.inputs['Emission Color'].links):
                    mat.node_tree.links.remove(link)
                principled.inputs['Emission Color'].default_value = (0.0, 0.13, 0.17, 1)
                principled.inputs['Emission Strength'].default_value = .45
        mat.use_backface_culling = False

export_scene = bpy.data.scenes.new('HUD web export')
for obj in exports:
    export_scene.collection.objects.link(obj)
bpy.context.window.scene = export_scene
bpy.ops.object.select_all(action='DESELECT')
for obj in exports:
    obj.select_set(True)
bpy.context.view_layer.objects.active = exports[0]
bpy.ops.export_scene.gltf(filepath=str(out / 'arrow.glb'), export_format='GLB', use_selection=True,
                          export_yup=False, export_animations=False, export_cameras=False,
                          export_lights=False, export_apply=False, use_active_scene=True)
print('HUD_EXPORT_COMPLETE', json.dumps({'frames': len(frames), 'arrows': len(arrows), 'parts': len(exports), 'output': str(out)}, ensure_ascii=False), flush=True)
