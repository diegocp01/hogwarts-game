"""Blender 5.2. Model in saddle space, author editable vertex colours and
feather UVs, then pack the triangulated Blender meshes for the flight rig.
blender -b -t 6 -noaudio --factory-startup -P tools/build_hippogriff.py -- /output
"""
import bpy, math, random, struct, gzip, sys
from pathlib import Path
from math import pi, sin, cos, sqrt, exp, tau
from mathutils import Vector
import numpy as np

dest=Path(sys.argv[sys.argv.index('--')+1])
dest.mkdir(exist_ok=True,parents=True)
rng=random.Random(2247)
R=rng.uniform
pick=rng.choice
V=Vector
coat,flight,leather,silk,horn,hair,eye,down,skin,iris=range(10)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.render.resolution_x=1800
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
palette={}
def dye(h):
    if isinstance(h,Vector):return h
    if h not in palette:palette[h]=V([(h>>shift&255)/255 for shift in (16,8,0)])
    return palette[h]
def blend(a,b,t):return dye(a).lerp(dye(b),max(0,min(1,t)))
def hermite(path,steps):
    points=[]
    for i in range(len(path)-1):
        a,b,c,d=[np.array(path[min(len(path)-1,max(0,j))],float) for j in range(i-1,i+3)]
        for j in range(steps):
            u=j/steps
            points.append(b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*b-3*c+d-a))))
    return points+[path[-1]]

# Local axes in the game are X across, Y up, -Z forward. A proper rotation
# brings them into the Z-up Blender scene without mirroring the winding.
def xyz(p):return (p[0],-p[2],p[1])
pos=[]; faces=[]; rgb=[]; st=[]; kind=[]
objects=[]
mat=bpy.data.materials.new('Silver dapple · mantle and remiges')
mat.use_nodes=True
nodes=mat.node_tree.nodes
bsdf=nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value=.64
bsdf.inputs['Sheen Weight'].default_value=.12
attr=nodes.new('ShaderNodeVertexColor')
attr.layer_name='Pigment'
attr.location=(-790,190)
# Object-space pigment variation travels with every piece. The realtime
# version of this material uses bind coordinates in src/hippogriff.js.
def link(a,out,b,inp):mat.node_tree.links.new(a.outputs[out],b.inputs[inp])
def node(kind,name,x,y):
    n=nodes.new('ShaderNode'+kind)
    n.location=(x,y);n.label=name
    return n
coords=node('TexCoord','Bind coordinates',-1250,-90)
speckles=node('TexNoise','Dappled grey',-960,-39)
speckles.inputs['Scale'].default_value=8.7
speckles.inputs['Detail'].default_value=4.2
link(coords,'Object',speckles,'Vector')
fleck=node('ValToRGB','Smoke to pearl',-669,-77)
fleck.color_ramp.elements[0].position=.291
fleck.color_ramp.elements[0].color=(.17,.197,.205,1)
fleck.color_ramp.elements[1].position=.649
link(speckles,'Fac',fleck,0)
wash=node('MixRGB','Melanin wash',-315,237)
wash.blend_type='MULTIPLY';wash.inputs[0].default_value=.61
link(attr,0,wash,1);link(fleck,0,wash,2)
link(wash,0,bsdf,'Base Color')
filaments=node('TexNoise','Barbules',-904,-431)
filaments.inputs['Scale'].default_value=91
filaments.inputs['Detail'].default_value=2.5
link(coords,'Object',filaments,'Vector')
grain=node('Bump','Keratin grain',-323,-296)
grain.inputs['Distance'].default_value=.009
grain.inputs['Strength'].default_value=.32
link(filaments,'Fac',grain,'Height')
link(grain,0,bsdf,'Normal')
def flush(name,part):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pos,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj['flight_joint']=part
    obj.data.materials.append(mat)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
    col=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    colors=np.minimum(np.maximum(np.array(rgb),0),1)
    col.data.foreach_set('color',np.column_stack([colors**2.2,np.ones(len(pos))]).astype('f').ravel())
    uv=mesh.uv_layers.new(name='Barbs')
    loops=np.empty(len(mesh.loops),'i')
    mesh.loops.foreach_get('vertex_index',loops)
    uv.data.foreach_set('uv',np.array(st,'f')[loops].ravel())
    mesh.attributes.new(name='Material ID',type='INT',domain='POINT').data.foreach_set('value',np.array(kind,'i'))
    objects.append(obj)
    pos.clear();faces.clear();rgb.clear();st.clear();kind.clear()
def vertex(p,c,id,u,v):
    k=len(pos)
    pos.append(xyz(p));rgb.append(tuple(dye(c)));kind.append(id);st.append((u,v))
    return k
def grid(k,stride,reverse=False):
    q=(k-stride-1,k-stride,k,k-1)
    faces.append(q[::-1] if reverse else q)
def sweep(path,c,id=coat,n=16,steps=2):
    path=hermite([tuple(p[:4])+(p[4] if len(p)>4 else p[3],) for p in path],steps)
    first=len(pos)
    x=V((1,0,0))
    for i,p in enumerate(path):
        center=V(p[:3])
        axis=(V(path[min(i+1,len(path)-1)][:3])-V(path[max(0,i-1)][:3])).normalized()
        if abs(x.dot(axis))>.98:x=V((0,1,0))
        y=axis.cross(x).normalized()
        x=y.cross(axis)
        for j in range(n):
            a=tau*j/n;v=i/(len(path)-1)
            pt=center+x*(max(.001,p[3])*cos(a))+y*(max(.001,p[4])*sin(a))
            k=vertex(pt,c(pt,a,v) if callable(c) else c,id,j/n,v)
            if i:
                h=k+1 if j<n-1 else k+1-n
                faces.append((k-n,h-n,h,k))
    faces.append(tuple(range(first,first+n))[::-1])
    faces.append(tuple(range(len(pos)-n,len(pos))))
def ball(p,r,c,id=coat,n=16):
    x,y,z=p;rx,ry,rz=r
    sweep([(x,y,z+rz*sin(a),rx*cos(a),ry*cos(a)) for a in np.linspace(-1.569,1.569,n//2+2)],c,id,n,1)
def feather(start,end,width,normal,c,tip=None,arc=.03,rows=5,cols=4,large=False,fray=0):
    # Thin, cambered vanes. The rachis follows the bend and the two flags
    # have different widths. A few slots open near worn trailing edges.
    a,b=V(start),V(end);d=b-a
    w=V(normal).cross(d).normalized()
    up=d.cross(w).normalized()
    tint=R(.93,1.045);swing=R(-.24,.24);bias=R(-.11,.11)
    split=rng.randrange(rows//2,rows) if fray else -1
    for j in range(rows+1):
        v=j/rows
        envelope=max(.006,sin(pi*(v**1.18)))**(.36 if large else .52)
        if large:envelope*=1-.46*max(0,(v-.61)/.39)
        center=a+d*v+up*(arc*sin(v*pi))+w*(width*swing*v*v)
        for i in range(cols+1):
            u=2*i/cols-1
            notch=1-(fray if j==split and i==0 else 0)
            p=center+w*(width*envelope*u*(1+bias*u)*notch)+up*((1-u*u)*width*.21*envelope)
            col=blend(c,tip if tip is not None else c,v**1.8)
            col*=tint*(.78+.22*min(1,v*2.5))*(1-.09*u*u)
            k=vertex(p,col,flight if large else down,u,v)
            if i and j:grid(k,cols+1,True)

# Barrel and keel. Cross sections narrow at the girth, then flare to the
# haunches. The lighter breast slopes up into the neck.
def body(p,a,t):
    c=blend(0xdedede,0x8894a1,(p.z+1.6)*.28)
    return c*(.86+.12*cos(2.4*p.x)+.055*sin(2.6*p.z)+.043*sin(2*a))
sweep([(0,-1.2,-2.811,.04,.05),(0,-1.32,-2.616,.635,.803),
       (0,-1.26,-2.245,1.014,1.135),(0,-1.26,-1.77,1.085,1.273),
       (0,-1.25,-1.14,.991,1.15),(0,-1.27,-.35,.949,1.018),
       (0,-1.29,.43,.954,1.066),(0,-1.14,1.07,.893,.988),
       (0,-1.094,1.82,1.09,1.084),(0,-1.165,2.375,.996,.979),
       (0,-1.227,2.796,.635,.689),(0,-1.223,2.944,.043,.067)],body,n=40,steps=4)
sweep([(0,-1.58,-1.87,1.066,.926),(0,-1.05,-2.18,1.038,.92),
       (0,-.525,-2.45,.843,.82),(0,.012,-2.748,.653,.703),
       (0,.566,-3.039,.527,.567),(0,.836,-3.295,.454,.484)],
       lambda p,a,t:blend(0xe6e4df,0x98a4b2,t*.8+.28*sin(a)),n=36,steps=4)
# Scapular mantle, V-shaped grey bib and fine pale lower breast feathers.
for row in range(14):
    t=row/13
    y=.83-2.24*t; z=-3.146+1.17*t
    r=.475+.575*t+.074*sin(t*3.36)
    count=38+int(t*18)
    for j in range(count):
        a=tau*(j+row*.47+R(-.13,.13))/count
        x,f=sin(a),cos(a)
        outward=V((x,-.47*f,-.9*f))
        start=V((0,y,z))+outward*(r*.99)
        length=R(.28,.46)+.114*t+.09*max(0,-f)
        rr=length*.285+R(.016,.063)
        b=start+V((0,-length,.525*length))+outward*rr
        frost=t+.16*max(0,f)+R(-.19,.135)
        base=blend(0x637282,0xe4e3dd,frost*1.24)
        tip=blend(pick([0x37404f,0x758590,0x87939f,0xa5b0bd]),0xf6f3e9,(frost-.25)*2.15)
        if row<6 and R(0,1)<.24:tip=dye(0x4c5660)
        feather(start,b,R(.059,.089)+.017*t,outward,base,tip,.036,5)
# Split white breast down, interspersed with darker lance-shaped
# hackles on the throat. Draw these out along the wind instead of
# leaving a hard boundary at the edge of the mantle.
for k in range(655):
    t=R(.02,1.);a=R(-2.35,2.35)
    x,f=sin(a),cos(a)
    r=.475+.575*t+.074*sin(t*3.36)
    outward=V((x,-.47*f,-.9*f))
    p=V((0,.83-2.24*t,-3.146+1.17*t))+outward*(r+.084+.04*t)
    L=R(.145,.363)+.155*t
    tip=blend(pick([0x394147,0x525556,0x656869,0xa0a6a7]),0xe4e1d6,2.37*(t-.173)+R(-.45,.12))
    col=blend(0x8f969a,0xe2e2dc,t+.3)
    feather(p,p+V((R(-.06,.06),-L,.51*L))+outward*(.074-.03*t),R(.017,.064),
            outward,col,tip,.029,4,2)
# Low charcoal saddle and narrow leather reins held at Harry's grip.
sweep([(0,-.229,-.88,.49,.105),(0,-.197,-.55,.661,.156),
       (0,-.179,.17,.71,.176),(0,-.09,.691,.687,.195),(0,-.069,.939,.49,.119)],0x493530,leather,22,3)
for side in (-1,1):
    s=side
    sweep([(.265*s,.35,-.976,.028),(.559*s,.176,-1.52,.028),(.912*s,.145,-2.26,.031),
           (.798*s,.321,-2.92,.029),(.489*s,.651,-3.392,.032)],0x433331,leather,8,4)
    sweep([(.39*s,-.15,-.51,.056),(.89*s,-.77,-.62,.057),(.96*s,-1.48,-.68,.067),
           (.669*s,-2.074,-.68,.063),(0,-2.324,-.68,.054)],0x392d28,leather,8,3)
# The keel continues down between the feathered forelegs.
resume=rng.getstate()
for row in range(4):
    for j in range(15):
        x=(j-7+.46*(row%2))*.079; t=row/3
        y=-1.228-.207*row
        z=-3.101+.205*t+.339*x*x
        feather((x,y,z),(x*1.09,y-R(.365,.537),z+.129+.221*t),R(.075,.102),
                (x,-.43,-1),0xd8d6cf,pick([0xc4c7c6,0xeae9e0,0xdadbd7]),.024,5)
rng.setstate(resume)
flush('Withers, keel and silver mantle',0)

# Peregrine skull under the crest, deep-set eyes looking out under the brow.
sweep([(0,.827,-4.052,.19,.186),(0,.86,-3.916,.381,.348),
       (0,.881,-3.69,.537,.452),(0,.911,-3.426,.576,.552),
       (0,.894,-3.19,.533,.56),(0,.81,-2.948,.436,.44),(0,.762,-2.761,.138,.162)],
       lambda p,a,t:blend(0xe6e7e3,0xb5bec8,.24+.6*t),n=36,steps=4)
# Swept crown. Keep the forehead uninterrupted above the pale cere.
for row in range(6):
    for j in range(22):
        a=(j-10.5+R(-.32,.32))*.167
        x,y=sin(a),cos(a)
        z=-3.902+.159*row+.038*R(-1,1)
        r=.437+.14*sin((.072+.136*row)*pi)
        h=.943
        b=V((x*r,h+y*r,z))
        normal=(x,y,.1)
        top=max(0,y)
        c=blend(0x8996a3,0xe5e5df,top+.17+R(-.13,.1))
        feather(b,b+V((.065*x,.056*y+.084*top-.065*abs(x),R(.45,.64)+row*.033)),R(.084,.122),
                normal,c,blend(c,0xf5f4ef,R(.05,.49)),.058,6)
for j in range(52):
    a=R(-1.23,1.23);x,y=sin(a),cos(a)
    p=V((x*.493,.941+y*.475,R(-3.72,-3.24)))
    feather(p,p+V((x*.105,y*R(.101,.223),R(.49,.789))),R(.032,.067),(x,y,0),
            0xbcc5ca,pick([0xf1efeb,0xddddda,0xc7d0d5]),.052,5,2)

# Fine filaments break up the forehead and exposed bib edges.
for i in range(146):
    x=R(-.36,.36);h=sqrt(1-(x/.48)**2)
    y=1.07+.097*h+R(-.048,.033)
    p=V((x,y,-4.003+.302*x*x))
    feather(p,p+V((x*.337,.248*h+R(.01,.22),R(.364,.571))),R(.019,.052),
            (x,.7,-.8),0xbdc5ca,pick([0xe4e8eb,0xffffff,0xd5d7db]),R(.035,.084),4,2)
def bill(p,a,t):return blend(0xd3cfc0,0x222630,.044+1.025*t)
sweep([(0,.758,-3.891,.289,.162),(0,.718,-4.126,.241,.113),(0,.693,-4.397,.139,.074),
       (0,.641,-4.524,.036,.023)],0x55585a,horn,24,4)
sweep([(0,.918,-3.836,.305,.198),(0,.915,-4.041,.311,.176),
       (0,.874,-4.253,.237,.153),(0,.799,-4.438,.171,.116),
       (0,.688,-4.548,.119,.087),(0,.555,-4.555,.058,.052),
       (0,.461,-4.493,.005,.006)],bill,horn,28,5)
for s in (-1,1):
    sweep([(s*.29,.822,-3.96,.022),(s*.28,.773,-4.096,.018),
           (s*.172,.743,-4.331,.015),(s*.115,.682,-4.457,.007)],0x232227,horn,9,3)
    ball((s*.286,.963,-4.092),(.037,.047,.086),0xbfc2b7,horn)
    ball((s*.307,.962,-4.105),(.021,.024,.055),0x373a3a,horn)
    # Recess, eyelid rim, golden iris, pupil, tear corner and corneal catchlight.
    center=V((s*.416,.98,-3.816)); gaze=V((s*.719,.02,-.695))
    ball(center,(.122,.108,.136),0x37383a,skin,24)
    ball(center+gaze*.059,(.081,.08,.091),0xa6742c,iris,22)
    ball(center+gaze*.103,(.048,.049,.051),0x120f0a,eye,22)
    ball(center+gaze*.146+V((-.014,.034,-.002)),(.011,.011,.011),0xffffff,eye,10)
    sweep([(s*.309,1.041,-3.969,.046),(s*.438,1.078,-3.885,.052),
           (s*.54,1.125,-3.748,.051),(s*.561,1.168,-3.514,.04)],0xc1c2bd,coat,14,4)
    sweep([(s*.381,.926,-3.956,.013),(s*.49,.884,-3.874,.021),
           (s*.553,.901,-3.744,.025),(s*.562,.984,-3.672,.018)],0x888575,skin,10,4)
    resume=rng.getstate()
    for k in range(81):
        a=R(-1,1)
        y=1.067+.248*a
        z=R(-3.619,-2.96)
        x=.563-.071*a*a-.22*(z+3.393)**2
        p=(s*x,y,z)
        feather(p,(s*(x+.075),y+.106*a-.063,z+R(.309,.57)),R(.025,.069),
                (s,a*.6,.1),0xaab0b2,pick([0xf1ede7,0xb3b5b3,0xe9e7dd,0x91999b]),.062,4,2)
    rng.setstate(resume)
    for j in range(12):
        for i in range(6):
            v=j/11;u=i/5
            x=.458+.094*sin(pi*(u*.73+.11))-.18*v*v
            p=(s*x,.89-.437*v+.102*u,-3.887+.183*v+.364*u)
            end=(s*(x+.062),p[1]-.069-.251*v,p[2]+R(.303,.476))
            col=blend(0x626e7b,0xe8e6dc,.44+.419*v+R(-.15,.11))
            feather(p,end,R(.031,.084),(s,-.33*v,-.31),col,blend(col,0x5b6065,R(.03,.58)),.031,4)
    for i in range(13):
        p=(s*(.395+R(0,.05)),1.103+R(-.025,.095),-3.844)
        feather(p,(s*.58,p[1]+.126,-3.26+R(-.16,.12)),.048,(s,.53,0),
                0xb3bbc2,0xf0ebe2,.052,4)
# Short, high cere and a sharply recurved tip.
for i,pt in enumerate(pos):
    x,y,z=pt
    if y>3.88:pos[i]=(x,3.88+.812*(y-3.88),z+.069*max(0,y-4.27))
flush('Head · crest, cere, eyes and tomia',1)

for i,s in enumerate((-1,1)):
    # The stifle folds ahead of the hock. The lower leg trails in flight.
    def dapple(p,a,t):
        return blend(0x9ca6b0,0x535d69,.15+.83*t-.2*abs(cos(a)))
    sweep([(s*.499,-.11,1.71,.12,.298),(s*.53,-.356,1.818,.463,.718),
           (s*.548,-.896,1.884,.611,.986),(s*.55,-1.393,1.797,.641,.988),
           (s*.542,-1.926,1.531,.492,.774),(s*.568,-2.35,1.351,.337,.52),
           (s*.6,-2.556,1.539,.339,.461),(s*.625,-2.797,2.167,.266,.365),
           (s*.635,-2.984,2.768,.196,.206),(s*.636,-3.102,3.032,.181,.17),
           (s*.66,-3.35,3.364,.142,.133),(s*.669,-3.601,3.653,.141,.156),
           (s*.698,-3.743,3.752,.194,.191),(s*.706,-3.88,3.728,.147,.161)],dapple,n=24,steps=4)
    sweep([(s*.675,-3.657,3.718,.161),(s*.682,-3.776,3.744,.191),
           (s*.7,-3.94,3.697,.179)],0xc1c2bc,n=19)
    sweep([(s*.692,-3.879,3.708,.17,.18),(s*.70,-4.022,3.654,.206,.22),
           (s*.708,-4.148,3.541,.231,.244),(s*.711,-4.179,3.51,.207,.218)],0x343840,horn,23,3)
    flush(('Off' if i else 'Near')+' hindquarter, hock and hoof',2+i)
for i,s in enumerate((-1,1)):
    sweep([(s*.603,-.978,-1.879,.372,.565),(s*.692,-1.426,-1.931,.501,.642),
           (s*.646,-2.065,-1.838,.451,.55),(s*.577,-2.498,-1.527,.319,.368),
           (s*.55,-2.719,-1.294,.219,.237)],
           lambda p,a,t:blend(0xe6e3db,0x7e8794,t**2),n=24,steps=4)
    for j in range(4):
        for k in range(16):
            a=(k+j*.5)*tau/16;c=cos(a);f=sin(a)
            y=-1.572-.232*j;z=-1.894+.139*j;r=.481-.043*j
            feather((s*.641+r*f,y,z+r*c),(s*.564+(r-.024)*f,y-.51-.13*R(0,1),z+.316+r*c),
                    .124,(f,0,c),0xc3c8ca,blend(0xb1bbc5,0x676e76,.19*j),.065,4)
    # Raptor tarsus and four independent toes, ending in keratin hooks.
    sweep([(s*.561,-2.589,-1.464,.195),(s*.543,-2.751,-1.345,.188),
           (s*.505,-2.969,-1.372,.139),(s*.514,-3.237,-1.517,.124),
           (s*.524,-3.443,-1.62,.158),(s*.517,-3.521,-1.674,.196)],
           0x666861,skin,16,4)
    for j in range(9):
        t=j/8
        ball((s*(.526-.012*t),-2.806-.596*t,-1.474-.21*t*t),(.115,.056,.041),0x989583,skin,10)
    for j in range(-1,3):
        d=-.871 if j==2 else 1
        f=0 if j==2 else j*.272
        x=s*.52;z=-1.699
        sweep([(x+.29*f,-3.454,z,.092),(x+.576*f,-3.558,z-.194*d,.105),
               (x+.93*f,-3.693,z-.301*d,.084),(x+f,-3.825,z-.357*d,.073)],
               0x77756a,skin,11,3)
        for k in range(3):
            u=k/2
            ball((x+(.59+.41*u)*f,-3.57-.208*u,z-d*(.207+.139*u)),(.096-.014*u,)*3,0x828171,skin,10)
        sweep([(x+f,-3.76,z-.342*d,.076),(x+1.036*f,-3.865,z-.391*d,.078),
               (x+1.014*f,-3.992,z-.37*d,.049),(x+.95*f,-4.089,z-.288*d,.029),
               (x+.847*f,-4.122,z-.161*d,.002)],0x242526,horn,11,3)
    flush(('Off' if i else 'Near')+' foreleg · scales and talons',4+i)

# Light guard hairs spill over the darker core of the tail.
for j in range(186):
    a=j*2.39996;r=.217*sqrt(rng.random());x=r*cos(a);y=r*sin(a)
    length=R(4.67,6.24)-max(0,y)*1.97
    base=pick([0x717883,0x858b8f,0xbabbb8,0xcacbc5,0xc3c7cb]) if y>-.04 else 0x434956
    def strand(p,a,t):return blend(base,0x262933,(t-.33-y)*1.85)
    sweep([(x*(1+u*.658)+.064*u*sin(6.2*u+a)+.12*sin(4.3*u),-.353+y-2.272*u+.313*sin(5.872*u)+.127*sin(6*u+a)*u,
            2.35+(length-2.35)*u,(.055-.024*r)*(1.052-u**1.47)) for u in np.linspace(0,1,12)],strand,hair,5,1)
flush('Tail · silver guard hairs',6)

# Birds have a thick leading edge, a broad secondary fan and tapered fingers.
# Both faces get their own coverts. The long remiges are shared by both sides.
for s in (-1,1):
    def edge(x):
        t=(x-.77)/7.59
        return -1.89+.287*sin(6.09*t)-.288*t
    def level(x):
        return -.709+.329*sin(pi*(x-.78)/8.197)
    def chord(x):
        return 1.461+1.826*min(1,max(0,(x-.75)/5.7))
    def wingpt(x,v,y=0):
        return (s*x,level(x)+y,edge(x)+chord(x)*v)
    # Keep the spar aligned to the chord as it sweeps forward at the wrist.
    # A transported tube frame would rotate the thin section on a tight bend.
    for j in range(45):
        t=j/44;x=.665+7.236*t
        for i in range(21):
            a=i*tau/20
            p=wingpt(x,.337+.481*cos(a),(.13+.193*(1-t))*sin(a))
            k=vertex(p,0x9ca6af,coat,i/20,t)
            if j and i:grid(k,21,s<0)
    # Long, separated primaries. The leading pair are deliberately shorter.
    fingers=[(6.39,3.31),(6.99,3.44),(7.63,3.552),(8.26,3.546),(8.84,3.49),(9.46,3.331),
             (10.11,3.165),(10.736,2.864),(11.29,2.395),(11.742,1.83),
             (12.049,1.069),(12.058,.241),(11.816,-.594),(11.482,-1.391),
             (10.781,-1.96),(10.117,-2.272),(9.418,-2.37)]
    for j,(x,z) in enumerate(fingers):
        u=j/(len(fingers)-1)
        a=wingpt(5.421+1.844*u,.76-.676*u,.025)
        end=(s*x,level(7)-.115+.115*sin(j*.68),z)
        feather(a,end,.455-.117*u,(0,1,0),pick([0x646668,0x555757,0x606365]),0x14171c,
                .075,17,6,True,.26)
    for j in range(20):
        t=j/19;x=.854+t*4.881
        feather(wingpt(x,.34),(s*(1.268+t*5.054),-.608,1.867+1.57*t-.354*cos(5.39*t)),
                .339+.06*t,(0,1,0),0x666b71,0x323843,.136,12,6,True,.21)
    for f in (-1,1):
        # Lesser and median coverts overlap greater ones like shingles.
        # Pale shoulders transition through speckled ash to dark tips.
        for row in range(5):
            n=[24,27,31,35,39][row]
            for i in range(n):
                t=(i+R(-.218,.218))/(n-1)
                x=.799+7.011*t
                front=[.527,.366,.194,.036,-.134][row]
                back=[1.449,1.087,.838,.538,.329][row]+R(-.049,.058)
                push=(.292+.777*t)*(1.13-.158*row)
                y=.133+.186*(1-t)+.013*row
                a=wingpt(x,front,f*(y*.88))
                b=wingpt(x+push,back,f*(y+.021*row-.037))
                if f<0:
                    mantle=[0x33383f,0x222a31,0xb6b2a5,0xe1ded4,0xe9e9e1]
                else:
                    mantle=[0x454b51,0x737a7c,0x9b9e9f,0xb3babe,0xced0cf]
                c=dye(mantle[row])*R(.81,1.079)
                tc=blend(c,0xf3f2ec,.06+.07*row) if row>0 else blend(c,0x303742,.65)
                feather(a,b,(.357-.038*row)*(1-.073*t),(0,f,0),c,tc,.11,8,4,True,.178)
        # Scalloped leading edge wraps around the airfoil.
        for j in range(38):
            t=j/37;x=.76+7.08*t
            p=wingpt(x,-.167+R(-.025,.027),.023*f)
            b=wingpt(x+R(.257,.538)+.216*t,.269,(.238+.207*(1-t))*f)
            feather(p,b,.218,(0,f,-.57),0xb8bbb9,pick([0xd3d4d2,0xc4c7c6,0xe4e5df]),.126,5)
        for j in range(114):
            t=j/113;x=.784+7.01*t
            p=wingpt(x,-.149+R(-.045,.073),.046*f)
            b=wingpt(x+R(.32,.694)+.26*t,R(.086,.327),(.263+.239*(1-t))*f)
            feather(p,b,R(.029,.097),(0,f,-.68),0xb8b9b4,pick([0xd2d0ca,0xa7adae,0xeeece6]),.097,5,2)
    flush(('Port' if s<0 else 'Starboard')+' wing · mantle to primary fan',7)

# The rig uses a single indexed draw. Keep attributes in separate typed
# arrays, with a signed 16-bit position grid over a 32 unit cube.
def pack(output,meshes):
    chunks=[]; indices=[]; count=0
    for obj in meshes:
        m=obj.data
        m.calc_loop_triangles()
        n=len(m.vertices)
        def read(items,field,columns,dtype='f'):
            a=np.empty(len(items)*columns,dtype=dtype)
            items.foreach_get(field,a)
            return a.reshape(-1,columns)
        p=read(m.vertices,'co',3);normal=read(m.vertices,'normal',3)
        loopvert=read(m.loops,'vertex_index',1,'i').ravel()
        uv=np.zeros((n,2),'f');uv[loopvert]=read(m.uv_layers['Barbs'].data,'uv',2)
        color=read(m.color_attributes['Pigment'].data,'color',4)[:,:3]**(1/2.2)
        parts=read(m.attributes['Material ID'].data,'value',1,'i')
        def axis(a):return a[:,[0,2,1]]*np.array([1,1,-1])
        chunks.append((np.rint(axis(p)*2048).astype('<i2'),np.rint(axis(normal)*127).astype('i1'),
                       np.rint(uv*127).astype('i1'),np.rint(color*255).astype('u1'),
                       np.column_stack((np.full(n,obj['flight_joint']),parts)).astype('u1')))
        indices.append(read(m.loop_triangles,'vertices',3,'i')+count)
        count+=n
    tris=np.concatenate(indices)
    with gzip.GzipFile(str(output),mode='wb',compresslevel=7,mtime=0) as f:
        f.write(struct.pack('<4sII',b'GRF1',count,len(tris)))
        # Adjacent triangles usually share an edge. Store indices as
        # small signed steps so repeated fan patterns compress well.
        deltas=np.diff(tris.ravel(),prepend=0)
        assert np.max(np.abs(deltas))<32768
        f.write(deltas.astype('<i2').tobytes())
        for attr in zip(*chunks):
            a=np.concatenate(attr)
            if a.dtype.itemsize==2:
                a=np.diff(a,axis=0,prepend=[[0,0,0]]).astype('<i2')
            f.write(a.T.tobytes())
    print('Silverwing:',count,'vertices',len(tris),'triangles',output.stat().st_size,'bytes')
pack(dest/'hippogriff.bin',objects)
world=bpy.data.worlds.new('Overcast sky');scene.world=world
world.color=(.33,.391,.474)
def point(obj,at):
    obj.rotation_euler=(Vector(xyz(at))-obj.location).to_track_quat('-Z','Y').to_euler()
for name,power,size,loc in [('Window light',1860,8,(-5,7,-9)),('Edge',2070,7,(3,5,6)),('Fill',530,7,(6,-1,-7))]:
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size
    light=bpy.data.objects.new(name,data);scene.collection.objects.link(light);light.location=xyz(loc)
    point(light,(0,0,0))
cam=bpy.data.objects.new('Portrait',bpy.data.cameras.new('Flight camera'))
scene.collection.objects.link(cam);scene.camera=cam
cam.location=xyz((11,4.5,-16));point(cam,(0,-.79,-1.5));cam.data.lens=49
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.shading.color_type='VERTEX'
        view.overlay.show_overlays=False
        view.region_3d.view_distance=16
        view.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Hippogriff.blend'),compress=True)
