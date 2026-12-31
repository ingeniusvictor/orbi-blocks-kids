# @license SPDX-License-Identifier: Apache-2.0
# Dibujo 3D del ícono: el nombre como en la portada, sobre maxi bloques. Necesita Blender como módulo (pip install bpy).
#   python3 scripts/icono/dibujar.py fuente.ttf capa.png [lado=1536] [muestras=140]
# `fuente.ttf` es Outfit con peso 900 (viene en @fontsource-variable/outfit como .woff2; fontTools la convierte).
# Después, scripts/icono/armar.py pone el fondo y escribe todas las medidas.
import bpy, sys, math
from mathutils import Vector
font_path, out = sys.argv[1], sys.argv[2]
side = int(sys.argv[3]) if len(sys.argv) > 3 else 1536
samples = int(sys.argv[4]) if len(sys.argv) > 4 else 140
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
mats={}
def mat(h, glow=0, rough=.32, coat=.45):
    k=(h,glow,rough)
    if k in mats: return mats[k]
    m=bpy.data.materials.new(h); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    if glow: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=glow
    mats[k]=m; return m
def fin(o,m,bev=0,smooth=True):
    o.data.materials.append(m)
    if bev:
        x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=6; x.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
root=None
def put(o):
    if root: o.parent=root
    return o
def brick(x,y,z,w,d,h,color,rot=0,tilt=0,face=False):
    """Maxi bloque: esquinas redondeadas y botones grandes. x,y,z = centro de la base."""
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e); e.location=(x,y,z); e.rotation_euler=(0,tilt,rot)
    if root: e.parent=root
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,h/2)); o=bpy.context.object
    for v in o.data.vertices: v.co=Vector((v.co.x*w,v.co.y*d,v.co.z*h))
    fin(o,mat(color),.17); o.parent=e
    for i in range(int(w)):
        for j in range(int(d)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.34,depth=.34,location=(-w/2+.5+i,-d/2+.5+j,h+.13))
            fin(bpy.context.object,mat(color),.1).parent=e
    return e
RED,BLUE,GREEN,ORANGE,VIOLET,CYAN,YELLOW,PINK='#ff0a2e','#0064ff','#05c23a','#ff7a00','#8a12ff','#00c8e8','#ffc400','#ff4fb0'
fuente=bpy.data.fonts.load(font_path)
def text(t,x,y,z,size,h,ext=.1,grow=0,bev=.03,sx=1,sp=1,**k):
    c=bpy.data.curves.new(t,'FONT'); c.body=t; c.font=fuente; c.size=size; c.align_x='CENTER'; c.align_y='BOTTOM_BASELINE'
    c.extrude=ext; c.offset=grow; c.bevel_depth=bev; c.bevel_resolution=4; c.space_character=sp
    o=bpy.data.objects.new(t,c); S.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0); o.scale=(sx,1,1)
    c.materials.append(mat(h,**k)); return o
def ficha(x,z,letra,color,borde,giro=0,w=1.34,h=1.42):
    '''Letra del logo sobre un maxi bloque de su color, con sus botones arriba.'''
    e=bpy.data.objects.new('f',None); S.collection.objects.link(e); e.location=(x,-.2,z); e.rotation_euler=(0,giro,0)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,h/2)); o=bpy.context.object
    for v in o.data.vertices: v.co=Vector((v.co.x*w,v.co.y*1.1,v.co.z*h))
    fin(o,mat(color),.2).parent=e
    for i in (-1,1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.25,depth=.3,location=(i*.33,0,h+.1)); fin(bpy.context.object,mat(color),.08).parent=e
    base=(h-1.62*.7)/2
    text(letra,0,-.57,base-.06,1.62,borde,ext=.03,grow=.03,bev=.02).parent=e
    text(letra,0,-.66,base,1.62,'#ffffff',ext=.05,bev=.03,glow=.12).parent=e
ORBI=(('O','#ff1c48','#a00f30'),('R','#ffb000','#a86200'),('B','#0d7dff','#0848a0'),('I','#12bf4c','#0b6b30'))
z0=.3
for i,(l,c,b) in enumerate(ORBI): ficha((i-1.5)*1.43,z0+(.1 if i%2 else 0),l,c,b,math.radians((-4,3,-3,4)[i]),w=1.38,h=1.55)
for t,z,size in (('BLOCKS',-1.08,1.5),('KIDS',-2.42,1.72)):
    text(t,0,-.55,z-.13,size,'#34149a',ext=.22,grow=.07,bev=.05,sp=1.07); text(t,0,-.92,z,size,'#ffffff',ext=.09,bev=.035,sp=1.07,glow=.12)
[setattr(brick(x,.9,z,w,2,1.05,c,tilt=math.radians(t)),'scale',(.68,)*3) for x,z,w,c,t in ((-1.2,2.22,3,CYAN,-9),(1.32,2.3,2,PINK,11))]
# Los maxi bloques asoman por los bordes, sin pasar por detrás de las letras chicas
for x,y,z,w,c,t in ((-3.05,.9,-3.35,2,GREEN,-10),(3.05,.9,-3.35,2,ORANGE,10),(0,1.2,-4.35,3,BLUE,0),(-3.6,1.6,-4.7,2,RED,0),(3.6,1.6,-4.7,2,VIOLET,0),
    (-5.3,1.4,-.6,2,VIOLET,10),(5.3,1.4,-.6,2,RED,-10),(-4.6,1.6,4.2,2,YELLOW,8),(4.6,1.6,4.2,2,GREEN,-8)): brick(x,y,z,w,2,1.25,c,tilt=math.radians(t))
cam,look,lens=(0,-15,2.6),(0,0,.05),82/1.5
# Luz: caja de luz grande, contraluz de color y relleno
def area(p,to,size,power,color='#ffffff'):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=lin(color)[:3]
    o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=p
    o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler()
area((-6,-9,10),look,5,1550,'#fff6e6'); area((8,-7,5),look,5,420,'#dfeaff'); area((0,7,8),look,7,1500,'#ffd9f4'); area((0,-9,-4),look,8,60,'#8fd0ff')
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=lin('#bfe0ff'); W.node_tree.nodes['Background'].inputs[1].default_value=.38
c=bpy.data.cameras.new('c'); c.lens=lens; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); co.location=cam
co.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); S.camera=co
S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.max_bounces=6
S.render.resolution_x=S.render.resolution_y=side; S.render.film_transparent=True
S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
S.render.filepath=__import__('os').path.abspath(out); bpy.ops.render.render(write_still=True)
