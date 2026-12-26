"""First Signal: build the original First Room cutaway with Blender 4.x.

Run from the game directory:
  blender -b -t 4 -P Art/first_room.py -- --output ./art-output

The layout mirrors FirstRoom.Create() in Engine/World.cs. Decorative fixtures
are not collision meshes; game state remains owned by the C# simulation.
"""
from pathlib import Path
import argparse
import math
import sys

import bpy
from mathutils import Vector

ROWS = (
    "###########",
    "#S.......X#",
    "#..#..#...#",
    "#..#..#...#",
    "#..r..#...#",
    "#..d.c#...#",
    "###########",
)
GATE = (6, 1)
RELAY = (4, 1)
SCALE = 1.38


def args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path("art-output"))
    parser.add_argument("--no-render", action="store_true")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def point(x, y, z=0):
    # X=east, Y=north, Z=up; origin is the room center.
    return ((x - (len(ROWS[0])-1)/2)*SCALE, ((len(ROWS)-1)/2-y)*SCALE, z)


def material(name, color, metal=0.0, roughness=.45, glow=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    return mat


def finish(obj, name, mat, bevel=.0):
    obj.name = name
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Edge radius", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


def cube(name, loc, size, mat, bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, bevel)


def cyl(name, loc, radius, depth, mat, rotation=(0, 0, 0), vertices=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rotation)
    return finish(bpy.context.object, name, mat, min(.018, depth/4))


def ring(name, loc, radius, tube, mat, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=40, minor_segments=8, major_radius=radius,
        minor_radius=tube, location=loc, rotation=rotation)
    return finish(bpy.context.object, name, mat)


def sphere(name, loc, radius, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=radius, location=loc)
    obj = bpy.context.object
    obj.scale = scale
    return finish(obj, name, mat)


def light(name, kind, loc, color, power, target=(0,0,0), size=5):
    data = bpy.data.lights.new(name, kind)
    data.color, data.energy = color, power
    if kind == "AREA":
        data.shape = "DISK"
        data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z", "Y").to_euler()


def build():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    dark = material("Carbon ceramic", (.025,.043,.045), .55, .36)
    plate = material("Slate anodized alloy", (.075,.11,.12), .65, .42)
    edge = material("Machined graphite", (.15,.20,.20), .72, .38)
    gold = material("Ochre gold chassis", (.68,.27,.028), .65, .28)
    black = material("Elastomer", (.018,.022,.025), .12, .72)
    teal = material("Spectral aqua", (.04,.80,.76), .25, .32, 3.0)
    lime = material("Relay chartreuse", (.44,.92,.04), .15, .32, 3.2)
    amber = material("Warning amber", (1.0,.30,.034), .2, .4, 2.5)
    white = material("Pale diagnostic light", (.80,.91,1.0), .1, .5, 2.0)
    stone = material("Fractured composite", (.14,.19,.20), .12, .72)

    w,h=len(ROWS[0]),len(ROWS)
    cube("Structural plinth", (0,0,-.28), (w*SCALE+.32,h*SCALE+.32,.43), dark,.09)
    # Coordinate-aligned panels and wall volumes. The near walls are cutaway
    # for the presentation, but each wall still occupies the original grid cell.
    for y,row in enumerate(ROWS):
        for x,tile in enumerate(row):
            px,py,_=point(x,y)
            if tile == "#":
                height = .24 if y == h-1 or x == 0 else .84
                cube(f"Wall {x},{y}", (px,py,height/2), (SCALE-.07,SCALE-.07,height), dark,.055)
                cube(f"Wall cap {x},{y}", (px,py,height+.03),(SCALE-.15,SCALE-.15,.07),edge,.018)
                if y == 0 or x == 6:
                    cube(f"Wall light {x},{y}", (px,py-.59,height*.66),(.55,.045,.035),teal,.012)
                continue
            cube(f"Floor {x},{y}", (px,py,.025),(SCALE-.035,SCALE-.035,.13),plate,.035)
            # Fine inlaid markings across the floor, not physical obstructions.
            cube(f"Panel seam {x},{y}", (px-.50,py-.50,.098),(.22,.035,.012),edge,.003)
            if tile == 'r':
                for i in range(5):
                    dx=((i*37)%9-4)*.10; dy=((i*13)%9-4)*.10
                    rock=cube(f"Rough obstacle {i}",(px+dx,py+dy,.19+i*.025),(.27,.19,.20+i*.03),stone,.045)
                    rock.rotation_euler.z=i*.81
            elif tile == 'd':
                cube("Duct left rail",(px-.48,py,.27),(.16,1.22,.42),edge)
                cube("Duct right rail",(px+.48,py,.27),(.16,1.22,.42),edge)
                cube("Duct low overhead frame",(px,py,.49),(1.12,.24,.14),dark)
                cube("Duct marking",(px,py,.105),(.5,.06,.018),teal,.005)
            elif tile == 'c':
                cyl("Charging pad",(px,py,.12),.50,.08,dark,vertices=8)
                ring("Charger rim",(px,py,.19),.38,.025,lime)
                for off in (-.20,0,.20):
                    cube("Charge strip",(px+off,py,.18),(.07,.44,.025),teal,.007)
            elif tile == 'S':
                ring("Awakening pad",(px,py,.12),.52,.025,teal)
                ring("Awakening pad inner",(px,py,.12),.39,.015,edge)
            elif tile == 'X':
                cyl("Exit docking pad",(px,py,.13),.54,.09,dark,vertices=8)
                ring("Exit docking halo",(px,py,.20),.42,.035,white)
                for sign in (-1,1):
                    cube("Exit uplink pillar",(px+sign*.48,py,.53),(.13,.20,.85),edge)
                    cube("Exit beacon",(px+sign*.48,py,.97),(.12,.22,.09),teal,.015)

    # Relay is the visual embodiment of the low-frequency game fixture.
    px,py,_=point(*RELAY)
    cyl("Low relay plinth",(px,py,.18),.51,.25,dark,vertices=8)
    cyl("Relay housing",(px,py,.47),.34,.40,edge,vertices=12)
    ring("Relay frequency collar",(px,py,.61),.32,.045,lime)
    sphere("Low frequency core",(px,py,.78),.24,lime,scale=(1,1,.75))
    for sign in (-1,1):
        cube("Relay bracket",(px+sign*.30,py,.60),(.12,.30,.52),gold,.035)
    for r in (.44,.56):
        ring("Relay floor trace",(px,py,.11),r,.012,lime)

    # Gate is intentionally closed. Frame orientation is across east-west travel.
    px,py,_=point(*GATE)
    for sign in (-1,1):
        cube("Closed gate stanchion",(px,py+sign*.56,.84),(.34,.19,1.54),edge,.04)
        cube("Gate live status",(px-.185,py+sign*.56,.84),(.035,.10,.73),amber,.013)
    cube("Gate header",(px,py,1.61),(.38,1.30,.16),dark,.045)
    for i in range(5):
        cube(f"Closed shutter rib {i}",(px,py+(i-2)*.18,.76),(.13,.12,1.23),plate,.022)
    cube("Gate crossbrace",(px-.085,py,.76),(.07,.98,.08),gold,.017)

    # Original sensor rover. Bright alloy shell and a circular lens, not an
    # existing automotive or character design.
    px,py,_=point(1,1)
    pivot_z=.36
    cube("Rover pressure hull",(px,py,pivot_z),(.72,.54,.35),gold,.10)
    cube("Rover upper spine",(px-.09,py,pivot_z+.22),(.43,.36,.19),edge,.07)
    for sx in (-1,1):
        for sy in (-1,1):
            loc=(px+sx*.28,py+sy*.34,.27)
            cyl("Rover traction wheel",loc,.17,.13,black,rotation=(math.pi/2,0,0),vertices=24)
            cyl("Rover hub",(loc[0],loc[1]+sy*.075,loc[2]),.083,.035,gold,rotation=(math.pi/2,0,0))
    sphere("Rover sensor gimbal",(px+.30,py,.58),.14,dark)
    sphere("Rover main optical sensor",(px+.41,py,.58),.092,teal,scale=(.55,1,1))
    for sy in (-1,1):
        cube("Rover signal fin",(px-.22,py+sy*.24,.59),(.26,.09,.22),gold,.02)
        cube("Rover diagnostics",(px-.10,py+sy*.28,.42),(.18,.026,.042),teal,.009)

    # Ground is only for presentation, not part of the exported game asset.
    ground=cube("Preview ground",(0,0,-.57),(200,200,.08),material("Background",(.009,.016,.020),.15,.69),0)
    ground["preview_only"] = True
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    scene.cycles.samples=48
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1280
    scene.render.resolution_y=900
    scene.render.resolution_percentage=100
    scene.world.use_nodes=True
    background=scene.world.node_tree.nodes.get("Background")
    background.inputs[0].default_value=(.09,.15,.20,1)
    background.inputs[1].default_value=.26
    light("Soft key","AREA",(-5,-6,10),(0.86,.94,1.0),2000,size=7)
    light("Cool rim","AREA",(6,7,8),(.21,.65,1),1500,size=6)
    light("Warm fill","AREA",(7,-4,5),(1,.59,.25),700,size=5)
    camera_data=bpy.data.cameras.new("Isometric camera")
    cam=bpy.data.objects.new("Isometric camera",camera_data)
    scene.collection.objects.link(cam)
    cam.location=(9,-13,13)
    cam.rotation_euler=(Vector((0,0,.0))-cam.location).to_track_quat("-Z","Y").to_euler()
    camera_data.type="ORTHO"
    camera_data.ortho_scale=19.7
    scene.camera=cam
    scene.view_settings.view_transform="AgX"
    return ground


def main():
    config=args()
    config.output.mkdir(parents=True,exist_ok=True)
    ground=build()
    bpy.ops.wm.save_as_mainfile(filepath=str((config.output/"first_signal_chamber.blend").resolve()))
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type=="MESH" and obj != ground:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str((config.output/"first_signal_chamber.glb").resolve()),export_format="GLB",use_selection=True)
    if not config.no_render:
        bpy.context.scene.render.filepath=str((config.output/"first_signal_chamber.png").resolve())
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
