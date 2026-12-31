"""Bake a HUD swim from Medusa_Particles_Clear.blend without changing the source.

blender -b -Y Medusa_Particles_Clear.blend --python-exit-code 1 \
  --python scripts/render-hud-medusa-straight.py -- .qa/hud-medusa/straight [scene] [test frames...]
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Quaternion, Vector


FPS = 60
SWIM_CYCLE = 5
SOURCE_ENTRY = 2.5
ENTRY = 3.8
DURATIONS = {'straight': ENTRY + SWIM_CYCLE, 'signal': 10.3, 'left': 9.4, 'right': 9.4}
args = sys.argv[sys.argv.index('--') + 1:]
SCENE = args[1] if len(args) > 1 and args[1] in DURATIONS else 'straight'
test_frames = args[2:] if len(args) > 1 and args[1] == SCENE else args[1:]
DURATION = DURATIONS[SCENE]
FRAMES = round(FPS * DURATION)
STEPS = 4
HZ = FPS * STEPS
DT = 1 / HZ
WARMUP = 10 * HZ
FORWARD = Vector((0, 1, 0))
START_Y = -2.2
MANTLE_CENTER = .76
ORBIT_START = .18
ORBIT_END = 3.62
SIGNAL_STOP = 1.5
SIGNAL_GO = 7.5
TURN_START = 3.7
TURN_END = 7.0


def channels(data):
    return data.action.layers[0].strips[0].channelbag(data.action_slot).fcurves


def replace_keys(curve, frames, values):
    curve.keyframe_points.clear()
    curve.keyframe_points.add(len(frames))
    curve.keyframe_points.foreach_set('co', np.column_stack((frames, values)).ravel())
    for key in curve.keyframe_points:
        key.interpolation = 'LINEAR'
    curve.update()


def source_time(seconds):
    if SCENE != 'straight':
        return seconds
    # Ease out of the slowed entrance into the native stroke cadence. The
    # integrated rate reaches the same pose at the beginning of straight swim.
    transition = .8
    progress = np.clip((seconds - (ENTRY - transition)) / transition, 0, 1)
    integrated_rate = transition * progress ** 3 * (1 - .5 * progress) + np.maximum(seconds - ENTRY, 0)
    start_rate = (SOURCE_ENTRY - .5 * transition) / (ENTRY - .5 * transition)
    return start_rate * seconds + (1 - start_rate) * integrated_rate


def retime(curves):
    frames = np.arange(1, FRAMES + 2)
    source_frames = 1 + 24 * source_time((frames - 1) / FPS)
    for curve in curves:
        values = [curve.evaluate(frame) for frame in source_frames]
        for modifier in list(curve.modifiers):
            curve.modifiers.remove(modifier)
        replace_keys(curve, frames, values)


def smooth(value):
    t = np.clip(value, 0, 1)
    return t ** 3 * (10 + t * (6 * t - 15))


def eased_travel(value):
    """Integrate a cosine shoulder at each end of a steady middle pace."""
    shoulder = .25
    t = np.clip(value, 0, 1)
    half = np.minimum(t, 1 - t)
    ramp = np.minimum(half, shoulder)
    travel = (.5 * ramp - .5 * shoulder / math.pi * np.sin(math.pi * ramp / shoulder)
              + np.maximum(half - shoulder, 0)) / (1 - shoulder)
    return np.where(t <= .5, travel, 1 - travel)


def propulsion(pulse):
    """Integrate the steered jet, translational drag and body alignment at 240 Hz."""
    source_duration = SOURCE_ENTRY + SWIM_CYCLE if SCENE == 'straight' else DURATION
    times = np.arange(-WARMUP, round(source_duration * HZ) + 1) * DT
    # The funnel redirects the jet during the first squeeze. The mantle aligns
    # with the flow only after the body has started moving.
    jet_pitch = math.pi / 2 * (smooth((times - .12) / .57) if SCENE == 'straight' else np.ones_like(times))
    bell = np.array([pulse.evaluate(1 + t % SWIM_CYCLE * 24) for t in times])
    squeeze = np.maximum(0, np.gradient(bell, DT))
    startup = .74 + .26 * smooth((times - 1.75) / .65) if SCENE == 'straight' else 1.
    thrust = 5.6 * squeeze ** 2 * np.sin(jet_pitch) * startup
    velocity = np.zeros_like(thrust)
    distance = np.zeros_like(thrust)
    pitch = np.zeros_like(thrust)
    turn_speed = 0.
    for n, force in enumerate(thrust[:-1]):
        speed = velocity[n]
        velocity[n + 1] = max(0, speed + (force - .31 * speed - .36 * speed ** 2) * DT)
        distance[n + 1] = distance[n] + (speed + velocity[n + 1]) * .5 * DT
        align = min(1., (distance[n] + .29 * speed) / .68)
        target = math.pi / 2 * align
        turn_speed += (25 * (target - pitch[n]) - 10 * turn_speed) * DT
        pitch[n + 1] = pitch[n] + turn_speed * DT
    closure = np.clip(bell / .6, 0, 1) ** 1.35
    trim_delay = HZ // 3
    delayed_speed = np.pad(velocity[:-trim_delay], (trim_delay, 0))
    trim = .033 * (velocity - delayed_speed) * np.sin(pitch)
    target_times = source_time(np.arange(-WARMUP, FRAMES * STEPS + 1) * DT)
    source_samples = (distance, squeeze, closure, pitch + trim, jet_pitch)
    travel, squeeze, closure, pitch, jet_pitch = (np.interp(target_times, times, values) for values in source_samples)
    return travel, np.gradient(travel, DT), squeeze, closure, pitch, jet_pitch


def ambient_flow(points, seconds):
    x, y, z = np.moveaxis(points, -1, 0)
    return np.stack((.14 * np.sin(.68 * seconds + .34 * y + .26 * z),
                     -.08 + .09 * np.cos(.54 * seconds - .38 * x),
                     .11 * np.sin(.59 * seconds + .42 * x - .33 * y)), axis=-1)


def elastic_response(drive, rate, damping):
    response = np.empty_like(drive)
    response[0] = drive[0]
    speed = 0.
    for index, target in enumerate(drive[:-1]):
        speed += (rate ** 2 * (target - response[index]) - 2 * damping * rate * speed) * DT
        response[index + 1] = response[index] + speed * DT
    return response


def soften_bell(rig, closure, flow, pitch, yaw, bank):
    bell, rim = rig.pose.bones['Bell'], rig.pose.bones['Rim']
    for bone in (bell, rim):
        driven = bone.path_from_id()
        for curve in list(rig.animation_data.drivers):
            if curve.data_path.startswith(driven + '.'):
                rig.animation_data.drivers.remove(curve)
        bone.rotation_mode = 'XYZ'

    crown = elastic_response(closure, 20, .82)
    margin = elastic_response(closure, 8.8, .67)
    margin /= np.max(margin[WARMUP:])
    side = elastic_response(np.tanh(flow[:, 0] / 3.25), 9.3, .79)
    fore = elastic_response(np.tanh(np.gradient(flow[:, 1], DT) / 11), 9.8, .82)
    bell.bone.bbone_segments = 6
    edge_shapes = []
    shell = next(collection for collection in bpy.data.collections if 'Bell' in collection.name)
    for surface in shell.objects:
        rest = np.empty(len(surface.data.vertices) * 3, dtype=np.float32)
        surface.data.vertices.foreach_get('co', rest)
        points = rest.reshape(-1, 3)
        radius = np.linalg.norm(points[:, :2], axis=1)
        # Keep the inner attachment ring steady as the free outer lip rolls.
        edge = smooth((radius - 1.79) / .35) * (1 - smooth((points[:, 2] - .04) / .66))
        if not np.any(edge):
            continue
        surface.shape_key_add(name='Basis', from_mix=False)
        shape = surface.shape_key_add(name='HUD · Soft bell margin', from_mix=False)
        shape.slider_min = -1
        points[:, :2] *= (1 - .18 * edge[:, None])
        points[:, 2] -= .39 * edge
        shape.data.foreach_set('co', rest)
        edge_shapes.append(shape)
    for index in range(FRAMES + 1):
        sample = WARMUP + index * STEPS
        frame = index + 1
        crown_pulse, rim_pulse = crown[sample], margin[sample]
        lateral, pressure = side[sample], fore[sample]
        curl = .9 * np.tanh((2.8 * (crown_pulse - rim_pulse) + .17 * rim_pulse) / .9)
        for shape in edge_shapes:
            shape.value = curl
            shape.keyframe_insert(data_path='value', frame=frame)
        heading = Quaternion((0, 0, 1), yaw[sample]) @ Quaternion((1, 0, 0), -pitch[sample])
        heading @= Quaternion((0, 0, 1), bank[sample])
        lateral_load = heading.inverted() @ Vector((lateral, 0, 0))
        for bone, pulse, width, height, travel, compliance in (
            (bell, crown_pulse, .20, .30, .15, .17),
            (rim, rim_pulse, .55, -.035, -.27, .10),
        ):
            to_local = bone.bone.matrix_local.to_3x3().transposed()
            offset = to_local @ (Vector((0, 0, travel * pulse)) - compliance * lateral_load)
            tilt = to_local @ (Vector((0, 0, 1)).cross(-lateral_load)) * compliance
            oval = .027 * abs(lateral) * (1 - .7 * pulse)
            bone.location = offset
            bone.rotation_euler = tilt
            bone.scale = (1 - width * pulse - oval,
                          1 + height * pulse + compliance * .19 * pressure,
                          1 - width * pulse + oval)
            if bone == bell:
                bone.bbone_curveoutx = -.30 * lateral_load.x
                bone.bbone_curveoutz = .23 * lateral_load.y
                for field in ('bbone_curveoutx', 'bbone_curveoutz'):
                    bone.keyframe_insert(data_path=field, frame=frame, group='HUD · Bell elasticity')
            for field in ('location', 'rotation_euler', 'scale'):
                bone.keyframe_insert(data_path=field, frame=frame, group='HUD · Bell elasticity')
    return np.clip(margin, 0, 1)


def swim_path(distance, pitch, jet_pitch):
    seconds = (np.arange(len(distance)) - WARMUP) * DT
    orbit = eased_travel((seconds - ORBIT_START) / (ORBIT_END - ORBIT_START))
    angle = math.tau * orbit
    opening = .35 + .65 * smooth((seconds - .53) / 1.05)
    side = 2.50 * np.sin(angle) * opening
    lift = 1.10 * (1 - np.cos(angle))
    turn_in = smooth((seconds - .45) / (ORBIT_END - .45))
    pitch = pitch * (.34 + .66 * turn_in)
    flow = np.gradient(np.column_stack((side, distance, lift)), DT, axis=0)
    steering = -.60 * np.arctan2(flow[:, 0], flow[:, 1] + 1.9)
    yaw = np.zeros_like(pitch)
    yaw_rate = 0.
    for index, target in enumerate(steering[:-1]):
        yaw_rate += (81 * (target - yaw[index]) - 18 * yaw_rate) * DT
        yaw[index + 1] = yaw[index] + yaw_rate * DT
    yaw *= 1 - smooth((seconds - ORBIT_END) / .63)
    bank = .16 * np.sin(angle)
    mantle = np.column_stack((-np.sin(yaw) * np.sin(pitch), np.cos(yaw) * np.sin(pitch), np.cos(pitch)))
    center = np.column_stack((side, START_Y + distance + MANTLE_CENTER * np.sin(pitch), MANTLE_CENTER + lift))
    root = center - MANTLE_CENTER * mantle
    jet = np.column_stack((.40 * flow[:, 0], np.sin(jet_pitch), np.cos(jet_pitch) + .13 * flow[:, 2]))
    jet /= np.linalg.norm(jet, axis=1)[:, None]
    return root, mantle, np.gradient(root, DT, axis=0), jet, pitch, yaw, bank


def integrated(velocity):
    offsets = np.zeros_like(velocity)
    offsets[1:] = np.cumsum(.5 * (velocity[:-1] + velocity[1:]) * DT, axis=0)
    return offsets - offsets[WARMUP]


def heading_axis(pitch, yaw):
    pitch, yaw = np.broadcast_arrays(pitch, yaw)
    return np.stack((-np.sin(yaw) * np.sin(pitch), np.cos(yaw) * np.sin(pitch), np.cos(pitch)), axis=-1)


def route_pose(center, pitch, yaw, bank, jet):
    mantle = heading_axis(pitch, yaw)
    root = center - MANTLE_CENTER * mantle
    return root, mantle, np.gradient(root, DT, axis=0), jet, pitch, yaw, bank


def turn_path(distance, speed, direction):
    """Use zero curvature at both ends of a rounded, real three-dimensional turn."""
    seconds = (np.arange(len(distance)) - WARMUP) * DT
    entry, exit = np.interp((TURN_START, TURN_END), seconds, distance)
    turn = smooth((distance - entry) / (exit - entry))
    yaw = -direction * math.pi / 2 * turn
    tangent = heading_axis(math.pi / 2, yaw)
    center = integrated(tangent * speed[:, None])
    center[:, 1] += START_Y + MANTLE_CENTER
    center[:, 2] += MANTLE_CENTER + .070 * np.sin(seconds * math.tau / 2.5)
    turn_speed = np.gradient(turn, DT)
    bank = -direction * .21 * np.tanh(turn_speed / .30)
    pulse_trim = .024 * np.tanh(np.gradient(speed, DT) / 2.2)
    pitch = math.pi / 2 - .058 - pulse_trim
    jet_yaw = np.interp(seconds + .16, seconds, yaw)
    return route_pose(center, pitch, yaw, bank, heading_axis(pitch, jet_yaw))


def signal_path(speed, closure):
    """Brake into a small station-keeping swim, then propel out on green."""
    seconds = (np.arange(len(speed)) - WARMUP) * DT
    brake = smooth((seconds - .28) / (SIGNAL_STOP - .28))
    drive = smooth((seconds - SIGNAL_GO) / .88)
    progress = integrated(speed * (1 - brake + drive))
    hold = smooth((seconds - SIGNAL_STOP + .48) / 1.12) * (1 - smooth((seconds - SIGNAL_GO) / .72))
    phase = (seconds - SIGNAL_STOP) * math.tau / 3.6
    x = elastic_response(hold * .49 * np.sin(phase), 8.9, .86)
    y = elastic_response(hold * (.24 * np.cos(phase) + .18 * closure), 7.8, .89)
    z = elastic_response(hold * (.23 * np.sin(phase + .5) + .23 * closure), 9.2, .78)
    center = np.column_stack((x, START_Y + MANTLE_CENTER + progress + y, MANTLE_CENTER + z))
    steer = heading_axis(1.12 - .58 * hold, -.29 * np.cos(phase) * hold)
    yaw = -.24 * np.cos(phase - .27) * hold
    pitch = math.pi / 2 - .62 * hold - .08 * closure * hold
    bank = .085 * np.sin(phase - .42) * hold
    # The funnel points further downward while hovering, then aims aft on green.
    jet = steer * hold[:, None] + heading_axis(pitch, yaw) * (1 - hold[:, None])
    jet /= np.linalg.norm(jet, axis=1)[:, None]
    return route_pose(center, pitch, yaw, bank, jet)


def animate_body(scene, rig, root, velocity, closure, pitch, yaw, bank):
    rig.rotation_mode = 'QUATERNION'
    for index in range(FRAMES + 1):
        step = WARMUP + index * STEPS
        rig.location = Vector(root[step])
        heading = Quaternion((0, 0, 1), yaw[step]) @ Quaternion((1, 0, 0), -pitch[step])
        rig.rotation_quaternion = heading @ Quaternion((0, 0, 1), bank[step])
        rig.keyframe_insert(data_path='location', frame=index + 1, group='HUD · Swim trajectory')
        rig.keyframe_insert(data_path='rotation_quaternion', frame=index + 1, group='HUD · Swim trajectory')
    for curve in channels(rig.animation_data):
        if curve.data_path in ('location', 'rotation_quaternion'):
            for key in curve.keyframe_points:
                key.interpolation = 'LINEAR'

    # Give each chain a small active stroke. Hydrodynamic deflection is baked
    # separately from the actual animated joint positions below.
    curves = channels(rig.animation_data)
    frames = np.arange(1, FRAMES + 2)
    ticks = WARMUP + (frames - 1) * STEPS
    seconds = (frames - 1) / FPS
    stroke_time = source_time(seconds)
    prepare = smooth((stroke_time - .04) / .43) * (1 - smooth((stroke_time - .62) / .65))
    wave_gate = smooth((stroke_time - .06) / .42)
    swim_speed = np.linalg.norm(np.gradient(root, DT, axis=0)[ticks], axis=1)
    wave_gate *= .78 + .30 * swim_speed / (1.45 + swim_speed)
    chains = {}
    for bone in rig.pose.bones:
        if not bone.name.startswith(('Arm.', 'Thread.')):
            continue
        _, branch, joint = bone.name.split('.')
        branch, joint = int(branch), int(joint)
        chains.setdefault(bone.name.rsplit('.', 1)[0], []).append(bone)
        # Each control link deforms through a spline with four internal spans.
        # The connected neighboring bones supply the tangents at each joint.
        bone.bone.bbone_segments = 4
        resting = (bone.bone.tail_local - bone.bone.head_local).normalized()
        thread = bone.name.startswith('Thread.')
        radial = Vector((bone.bone.head_local.x, bone.bone.head_local.y, 0)).normalized()
        if thread:
            target = (resting - .16 * radial).normalized()
        else:
            target = Vector((.32 * resting.x, .32 * resting.y, resting.z)).normalized()
        aim = resting.rotation_difference(target)
        to_local = bone.bone.matrix_local.to_3x3().transposed()
        local_bend = to_local @ aim.axis if aim.angle > 1e-6 else Vector()
        phase = math.pi * (3 - math.sqrt(5)) * (branch - 1)
        fraction = joint / (5 if thread else 8)
        frequency = (.86 if thread else .67) + .13 * math.sin(phase)
        wave = math.tau * frequency * stroke_time - 4.2 * fraction + phase + (.55 if thread else 0.)
        amplitude = (.178 if thread else .212) * (.19 + .81 * fraction ** 1.25) * wave_gate
        weave = amplitude * np.sin(wave)
        sweep = .58 * amplitude * np.cos(wave + .31)
        local_weave = to_local @ radial
        local_sweep = to_local @ Vector((-radial.y, radial.x, 0))
        tuck = np.zeros_like(seconds)
        if joint <= 2:
            samples = ticks - round((.07 + .10 * joint + .038 * math.cos(phase)) * HZ)
            thrust = velocity[samples] ** 2 / (3.8 + velocity[samples] ** 2)
            tuck = 1 - (1 - .38 * prepare) * (1 - .74 * closure[samples] - .23 * thrust)
        bend = aim.angle * tuck
        path = bone.path_from_id('rotation_euler')
        for axis in range(3):
            curve = curves.find(path, index=axis)
            values = np.array([curve.evaluate(frame) for frame in frames])
            angles = (values * (1 - .38 * tuck) + bend * local_bend[axis]
                      + weave * local_weave[axis] + sweep * local_sweep[axis])
            replace_keys(curve, frames, angles)
    bake_arm_response(scene, rig, chains, frames)


def swim_chains(guide):
    """Integrate elastic centerlines against water in world space at 240 Hz."""
    count = guide.shape[2] - 1
    normalized = np.linspace(0, 1, count + 1)
    spring = (91 - 69 * normalized)[None, :, None]
    if count == 5:
        spring *= .85
    muscle_damping = .79 * np.sqrt(spring)
    inverse_mass = (.48 + .52 * normalized)[None, :, None]
    inverse_mass[:, 0] = 0
    length = np.mean(np.linalg.norm(np.diff(guide, axis=2), axis=-1), axis=0)[..., None]
    point = guide[0].copy()
    speed = (guide[1] - guide[0]) * FPS if SCENE != 'straight' else np.zeros_like(point)
    result = np.empty_like(guide)
    result[0] = point
    pairs = [np.arange(start, count, 2) for start in (0, 1)]

    for frame, (start, finish) in enumerate(zip(guide[:-1], guide[1:]), 1):
        guide_speed = (finish - start) * FPS
        for step in range(1, STEPS + 1):
            goal = start + (finish - start) * (step / STEPS)
            flow = ambient_flow(point, ((frame - 1) * STEPS + step) * DT)
            relative = speed - flow
            segment = np.diff(point, axis=1)
            tangent = np.concatenate((segment[:, :1], segment[:, :-1] + segment[:, 1:], segment[:, -1:]), axis=1)
            tangent /= np.maximum(np.linalg.norm(tangent, axis=2, keepdims=True), 1e-6)
            parallel = np.sum(relative * tangent, axis=2, keepdims=True) * tangent
            cross = relative - parallel
            water_drag = (2.85 + .46 * np.linalg.norm(cross, axis=2, keepdims=True)) * cross + .78 * parallel
            force = spring * (goal - point) + muscle_damping * (guide_speed - speed) - water_drag
            next_point = point + (speed + force * DT) * DT
            next_point[:, 0] = goal[:, 0]
            # Pin each root and constrain link length during the soft bend.
            for _ in range(5):
                for left in pairs:
                    right = left + 1
                    change = next_point[:, right] - next_point[:, left]
                    span = np.linalg.norm(change, axis=2, keepdims=True)
                    error = change * (1 - length[:, left] / np.maximum(span, 1e-6))
                    error /= inverse_mass[:, left] + inverse_mass[:, right]
                    next_point[:, left] += inverse_mass[:, left] * error
                    next_point[:, right] -= inverse_mass[:, right] * error
            speed = (next_point - point) / DT
            point = next_point
        result[frame] = point
    return result


def bake_arm_response(scene, rig, chains, frames):
    chains = [sorted(bones, key=lambda bone: bone.name) for bones in chains.values()]
    bones = [bone for chain in chains for bone in chain]
    head = np.empty((len(frames), len(bones), 3), dtype=np.float32)
    tail = np.empty_like(head)
    world_quaternion = np.empty((len(frames), len(bones), 4), dtype=np.float32)
    for index, frame in enumerate(frames):
        scene.frame_set(int(frame))
        world = rig.matrix_world
        for joint, bone in enumerate(bones):
            head[index, joint] = world @ bone.head
            tail[index, joint] = world @ bone.tail
            world_quaternion[index, joint] = (world @ bone.matrix).to_quaternion()

    curves = channels(rig.animation_data)
    targets = np.empty_like(tail)
    bone_indices = {bone.name: i for i, bone in enumerate(bones)}
    for length in (5, 8):
        indices = np.array([[bone_indices[bone.name] for bone in chain] for chain in chains if len(chain) == length])
        guide = np.concatenate((head[:, indices[:, :1]], tail[:, indices]), axis=2)
        targets[:, indices] = np.diff(swim_chains(guide), axis=2)

    parent_changes = {}
    for index, bone in enumerate(bones):
        path = bone.path_from_id('rotation_euler')
        axes = [curves.find(path, index=axis) for axis in range(3)]
        guides = [[curve.evaluate(frame) for curve in axes] for frame in frames]
        previous = Euler(guides[0], bone.rotation_mode)
        changes = []
        local_angles = []
        parent = parent_changes.get(bone.parent.name)
        for frame, guide in enumerate(guides):
            basis = Quaternion(world_quaternion[frame, index])
            direction = Vector(targets[frame, index]).normalized()
            change = (basis @ Vector((0, 1, 0))).rotation_difference(direction)
            change = Quaternion().slerp(change, min(.94, .48 / max(change.angle, 1e-6)))
            parent_rotation = parent[frame] if parent is not None else Quaternion()
            correction = basis.inverted() @ parent_rotation.inverted() @ change @ basis
            rotation = Euler(guide, bone.rotation_mode).to_quaternion() @ correction
            previous = rotation.to_euler(bone.rotation_mode, previous)
            local_angles.append(tuple(previous))
            changes.append(change)
        parent_changes[bone.name] = changes
        for curve, values in zip(axes, np.asarray(local_angles).T):
            replace_keys(curve, frames, values)


def preserve_particle_alpha(material):
    """Put emissive cores in the alpha channel for transparent HUD compositing."""
    tree = material.node_tree
    brightness = next(node for node in tree.nodes if node.label == '发光亮度')
    transparent = next(node for node in tree.nodes if node.type == 'BSDF_TRANSPARENT')
    light = next(node for node in tree.nodes if node.type == 'EMISSION')
    output = next(node for node in tree.nodes if node.type == 'OUTPUT_MATERIAL')
    tree.nodes.remove(next(node for node in tree.nodes if node.type == 'ADD_SHADER'))
    opacity = tree.nodes.new('ShaderNodeMath')
    opacity.operation = 'MULTIPLY'
    opacity.use_clamp = True
    opacity.inputs[1].default_value = 15
    opacity.location = (200, -215)
    mix = tree.nodes.new('ShaderNodeMixShader')
    mix.location = (640, 100)
    tree.links.new(brightness.inputs[0].links[0].from_socket, opacity.inputs[0])
    tree.links.new(opacity.outputs[0], mix.inputs[0])
    tree.links.new(transparent.outputs[0], mix.inputs[1])
    tree.links.new(light.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], output.inputs['Surface'])
    return brightness.inputs[1]


def particle_cache(scene, source, root, mantle, flow, jet_directions, squeeze, closure):
    """Emit into the scene, then let each particle drift independently of the rig."""
    rng = np.random.default_rng(308)
    axis = np.array(FORWARD)
    side = np.array((1., 0., 0.))
    up = np.cross(axis, side)
    count = 210
    p = np.zeros((count, 3))
    v = np.zeros_like(p)
    age = np.full(count, 4.)
    life = np.zeros(count)
    radii = np.zeros(count)
    offset = np.zeros(count)
    transport = np.zeros((FRAMES + 1, count, 2, 3), dtype=np.float32)
    birth = 0.

    # Only the final four seconds of pre-roll are needed for these lifetimes.
    for n in range(WARMUP - 4 * HZ, len(root)):
        live = age < life
        birth += (34 + 64 * min(1, squeeze[n])) * DT
        if birth >= 1:
            free = np.flatnonzero(~live)[:int(birth)]
            birth %= 1
            if len(free):
                phi = rng.uniform(0, math.tau, len(free))
                jet_axis = jet_directions[n]
                across = np.cross(jet_axis, side)
                across /= np.linalg.norm(across)
                radial = np.cos(phi)[:, None] * np.cross(across, jet_axis) + np.sin(phi)[:, None] * across
                aperture = 1 - .55 * closure[n]
                origin = root[n] - .67 * mantle[n]
                p[free] = origin + radial * (aperture * rng.uniform(.08, 1.05, (len(free), 1)))
                jet = rng.uniform(.86, 1.43, (len(free), 1)) + 2.55 * squeeze[n]
                v[free] = .23 * flow[n] - jet * jet_axis + radial * (aperture * rng.uniform(.05, .44, (len(free), 1)))
                life[free] = rng.uniform(1.70, 3.55, len(free))
                radii[free] = .025 + .045 * rng.random(len(free)) ** 1.8
                offset[free] = phi
                age[free] = 0
                live[free] = True

        if n >= WARMUP and n % STEPS == 0:
            frame = (n - WARMUP) // STEPS
            fade_in = np.clip(age / .14, 0, 1)
            fade_out = np.clip((life - age) / .65, 0, 1)
            radius = radii * fade_in * fade_out * live
            transport[frame, :, 0] = p - .5 * radius[:, None] * side
            transport[frame, :, 1] = p + .5 * radius[:, None] * side

        swirl = age[live] * 2.9 + offset[live]
        water = ambient_flow(p[live], (n - WARMUP) * DT)
        water += -.44 * axis + .22 * np.sin(swirl)[:, None] * side + .16 * np.cos(swirl)[:, None] * up
        water[:, 2] -= .21
        v[live] += (water - v[live]) * (1.73 * DT)
        p[live] += v[live] * DT
        age[live] += DT

    mesh = bpy.data.meshes.new('HUD · World-space wake cache')
    mesh.from_pydata(transport[0].reshape(-1, 3).tolist(), [(2 * i, 2 * i + 1) for i in range(count)], [])
    wake = bpy.data.objects.new('FX • 推进拖尾', mesh)
    scene.collection.objects.link(wake)
    mod = wake.modifiers.new('微光粒子', 'NODES')
    group = source.modifiers[0].node_group.copy()
    group.name = 'HUD · Swim wake'
    mod.node_group = group
    material_node = next(node for node in group.nodes if node.type == 'SET_MATERIAL')
    original_material = material_node.inputs['Material'].default_value
    material = original_material.copy()
    material_node.inputs['Material'].default_value = material
    brightness = preserve_particle_alpha(material)
    brightness.driver_remove('default_value')
    brightness.default_value = 5.5
    preserve_particle_alpha(original_material)
    instance = next(node for node in group.nodes if node.type == 'INSTANCE_ON_POINTS')
    stretch = group.nodes.new('GeometryNodeTransform')
    stretch.label = '尾迹随喷流拉伸'
    stretch.location = (370, -450)
    stretch.inputs['Scale'].default_value = (1, 1, 1.62)
    stretch.inputs['Rotation'].default_value = Vector((0, 0, 1)).rotation_difference(FORWARD).to_euler()
    group.links.new(material_node.outputs[0], stretch.inputs['Geometry'])
    group.links.new(stretch.outputs[0], instance.inputs['Instance'])
    wake.shape_key_add(name='Basis', from_mix=False)
    keys = mesh.shape_keys
    keys.use_relative = False
    for index, points in enumerate(transport[1:], 1):
        key = wake.shape_key_add(name=f'Wake {index + 1:03}', from_mix=False)
        key.interpolation = 'KEY_LINEAR'
        key.data.foreach_set('co', points.ravel())
    for frame, time in ((1, 0), (FRAMES + 1, FRAMES * 10)):
        keys.eval_time = time
        keys.keyframe_insert(data_path='eval_time', frame=frame)
    for key in channels(keys.animation_data)[0].keyframe_points:
        key.interpolation = 'LINEAR'
    source['发光亮度'] *= 1.45


def configure_render(scene):
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = FRAMES
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '8'
    scene.render.image_settings.compression = 15
    scene.render.use_persistent_data = True
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = .24
    scene.cycles.samples = 24
    compositor = next(group for group in bpy.data.node_groups if group.name.startswith('02   /   透明输出'))
    scene.compositor_effects[0].node_group = compositor
    for node in compositor.nodes:
        if node.type == 'BLUR':
            node.inputs['Size'].default_value = tuple(radius * 540 / 1554 for radius in node.inputs['Size'].default_value)
    prefs = bpy.context.preferences.addons['cycles'].preferences
    scene.cycles.device = 'CPU'
    try:
        prefs.compute_device_type = 'OPTIX'
    except TypeError:
        return
    prefs.refresh_devices()
    if any(device.type == 'OPTIX' for device in prefs.devices):
        for device in prefs.devices:
            device.use = device.type == 'OPTIX'
        scene.cycles.device = 'GPU'


output = Path(args[0]).resolve()
output.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
source = bpy.data.objects['FX • 微光粒子']
rig = source.parent
pulse = channels(rig.animation_data).find('pose.bones["Pulse"].location', index=1)
distance, velocity, squeeze, closure, pitch, jet_pitch = propulsion(pulse)
retime(channels(rig.animation_data))
retime(channels(source.data.shape_keys.animation_data))
if SCENE == 'straight':
    path = swim_path(distance, pitch, jet_pitch)
elif SCENE == 'signal':
    path = signal_path(velocity, closure)
else:
    path = turn_path(distance, velocity, -1 if SCENE == 'left' else 1)
root, mantle, flow, jet, pitch, yaw, bank = path
rim_closure = soften_bell(rig, closure, flow, pitch, yaw, bank)
limb_speed = velocity if SCENE == 'straight' else np.maximum(0., np.sum(flow * mantle, axis=1))
animate_body(scene, rig, root, limb_speed, closure, pitch, yaw, bank)
particle_cache(scene, source, root, mantle, flow, jet, squeeze, rim_closure)

camera = scene.camera
target = Vector((0, -2.65, -.35))
camera.location = target + Vector((0, -29, 14.5))
camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.type = 'PERSP'
camera.data.lens = 19.5
configure_render(scene)
scene.frame_set(1)
print(f'{SCENE}: {FRAMES} frames at {FPS} fps', flush=True)
if test_frames:
    for value in test_frames:
        scene.frame_set(int(value))
        scene.render.filepath = str(output / f'swim-{int(value):04}.png')
        bpy.ops.render.render(write_still=True)
else:
    scene.render.filepath = f'//{output.name}/swim-'
    scene.name = f'HUD · 章鱼箭头 · {SCENE}'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output.parent / f'Medusa_{SCENE.title()}.blend'), compress=True)
    scene.render.filepath = str(output / 'swim-')
    bpy.ops.render.render(animation=True)
