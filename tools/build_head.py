"""Build the editable flight portrait with Blender 5.2. See art/README.md."""
import json
import sys, gzip, struct, random
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import pi
from numpy import sin, cos, exp, sqrt, abs, maximum, minimum, stack
if not bpy.app.background:
    raise RuntimeError('This generator needs a dedicated background process')
ROOT = Path(__file__).resolve().parents[1]
ph,data,source=map(Path,sys.argv[sys.argv.index('--')+1:])
model=ph/"assets"
meta=json.loads((model/"human.json").read_text())
fit=json.loads((data/"fit.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name='Harry • Quidditch portrait'
rng = random.Random(27)
rand = rng.uniform
def clip(x): return np.clip(x,0.,1.)
def ramp(a,b,x):
    t = clip((x-a)/(b-a))
    return t*t*(3.-2.*t)
def unit(v): return v/maximum(1e-10,np.linalg.norm(v,axis=-1,keepdims=True))
def xyz(*xyz): return stack(np.broadcast_arrays(*xyz),axis=-1)
def mix(a,b,k): return a+(b-a)*k
def g(x,y,w,h): return exp(-((x/w)**2+(y/h)**2))
def color(rgb): return np.array(rgb,dtype=float)
def blend(a,b,t): return mix(a,b,np.asarray(t)[...,None])
def knots(x,table):
    # Tangent-continuous contours with unequal spacing.
    a=np.asarray(table,dtype=float)
    v=a[:,0]
    x=np.clip(x,v[0],v[-1])
    i=np.clip(np.searchsorted(v,x)-1,0,len(a)-2)
    h=v[i+1]-v[i]
    t=(x-v[i])/h
    j=maximum(0,i-1)
    k=minimum(len(v)-1,i+2)
    out=[]
    for y in a[:,1:].T:
        out.append(mix(y[i],y[i+1],t*t*(3-2*t))+h*t*(1-t)*(
            (1-t)*(y[i+1]-y[j])/(v[i+1]-v[j])-t*(y[k]-y[i])/(v[k]-v[i])))
    return out
def curve(points,t):
    return xyz(*knots(t,[[i/(len(points)-1),*p] for i,p in enumerate(points)]))
def sample(src,u,v):
    u,v=np.clip(u,0,src.shape[1]-1.01),np.clip(v,0,src.shape[0]-1.01)
    x,y=u.astype(int),v.astype(int)
    return blend(blend(src[y,x],src[y,x+1],u-x),blend(src[y+1,x],src[y+1,x+1],u-x),v-y)

# Units are 1/1000 of the local rider unit. +X is portrait right, +Y up,
# +D forward. Rotate to Z-up for Blender, then to local -Z for Three.
def to_blender(p): return (p[..., [0,2,1]] * np.array([.001,-.001,.001])).astype('f')
def to_game(p): return p[..., [0,2,1]]*np.array([-1,1,1])
groups={}
assets=[]
mirror_faces={}
def grid(name,p,col,kind,uv=None,shut=None,loop=False,flip=False):
    n,m=p.shape[:2]
    a=np.arange((n-1)*m).reshape(n-1,m)
    b=np.roll(a,-1,1)
    if not loop: a,b=a[:,:-1],b[:,:-1]
    f=stack((a,b,b+m,a+m),axis=-1).reshape(-1,4)
    if flip: f=f[:,::-1]
    if uv is None: uv=p[...,:2]/1000.
    pack=groups.setdefault((name,kind),[[],[],[],[],[],0])
    pack[0].append(p.reshape(-1,3))
    pack[1].append(f+pack[5])
    pack[2].append(np.broadcast_to(col,p.shape).reshape(-1,3).astype(float))
    pack[3].append(uv.reshape(-1,2))
    pack[4].append((shut-p if shut is not None else np.zeros_like(p)).reshape(-1,3))
    pack[5]+=n*m
def tube(name,line,radius,col,kind=3,sections=9,flat=1,axis=(0,0,1),shut=None):
    t=np.linspace(0.,1.,len(line))
    tangent=unit(np.gradient(line,axis=0))
    side=unit(np.cross(tangent,axis))
    up=unit(np.cross(side,tangent))
    a=np.linspace(0,2*pi,sections,endpoint=False)[None,:]
    offsets=(side[:,None]*cos(a)[...,None]+up[:,None]*flat*sin(a)[...,None])*np.broadcast_to(radius,t.shape)[:,None,None]
    p=line[:,None]+offsets
    uv=xyz(a/(2*pi),t[:,None])[...,:2]
    col=np.asarray(col)
    grid(name,p,col if col.ndim==1 else col[:,None],kind,uv,None if shut is None else shut[:,None]+offsets,True,True)
def bead(name,centre,size,col,kind=3,rows=16,cols=24):
    a=np.linspace(-pi/2+.001,pi/2-.001,rows)[:,None]
    t=np.linspace(-pi,pi,cols,endpoint=False)[None,:]
    grid(name,centre+xyz(sin(t)*cos(a),sin(a),cos(t)*cos(a))*size,col,kind,loop=True)
# The face is derived from Google GNM v4 (Apache 2.0), as fitted by
# Photohuman. Only the fitted head is kept. See art/README.md for sources.
def read(name):
    spec=meta['arrays'][name]
    values=np.fromfile(model/'human.bin',spec['dtype'],count=int(np.prod(spec['shape'])),offset=spec['off'])
    return values.reshape(spec['shape'])*spec.get('scale',1)

def refine(tri,data):
    # Two Loop subdivision steps on the shared vertices, including morph
    # displacements. Use common vertex indices for smooth normals at UV boundaries.
    edges=np.stack([tri,tri[:,[1,2,0]]],axis=-1).reshape(-1,2)
    pairs,back,n=np.unique(np.sort(edges,axis=1),axis=0,return_inverse=True,return_counts=True)
    back=back.flatten()
    opp=tri[:,[2,0,1]].reshape(-1)
    edgeData=(data[pairs[:,0]]+data[pairs[:,1]])*.5
    other=np.zeros_like(edgeData)
    np.add.at(other,back,data[opp])
    edgeData[n==2]=.75*edgeData[n==2]+.125*other[n==2]
    a,b=np.concatenate([pairs,pairs[:,::-1]]).T
    val=np.bincount(a,minlength=len(data))[:,None]
    smoothed=np.zeros_like(data)
    np.add.at(smoothed,a,data[b])
    updated=data+np.where(val==3,.1875,.375/maximum(1,val))*(smoothed-val*data)
    updated[np.unique(pairs[n==1])]=data[np.unique(pairs[n==1])]
    x,y,z=tri.T
    xy,yz,zx=back.reshape(-1,3).T+len(data)
    new=np.concatenate([xyz(x,xy,zx),xyz(y,yz,xy),xyz(z,zx,yz),xyz(xy,yz,zx)])
    return new,np.r_[updated,edgeData]

def indexed(name,kind,tri,p,col,pattern,shut=None):
    groups[name,kind]=[[p],[tri],[col],[pattern],[np.zeros_like(p) if shut is None else shut],len(p)]

def cavities(points,triangles):
    # Occlusion from the fitted surface itself. In particular, the nostrils,
    # mouth seam, ear folds and upper eye creases need local contact shading.
    normals=np.zeros_like(points)
    a,b,c=triangles.T
    cross=np.cross(points[b]-points[a],points[c]-points[a])
    for j in (a,b,c):np.add.at(normals,j,cross)
    normals=unit(normals)
    if normals[points[:,2].argmax(),2]<0:normals*=-1
    tree=BVHTree.FromPolygons(points.tolist(),triangles.tolist(),all_triangles=True)
    axis=np.array([0.,1.,0.])
    tangent=unit(np.cross(normals,axis))
    vertical=np.cross(tangent,normals)
    occ=np.zeros(len(normals))
    start=points+normals*.39
    count=24
    for i in range(count):
        r=sqrt((i+.5)/count)
        vector=normals*sqrt(1-r*r)+r*(cos(i*2.4)*tangent+sin(i*2.4)*vertical)
        hits=np.fromiter((tree.ray_cast(o,v,47.)[3] or 47. for o,v in zip(start,vector)),dtype=float)
        occ+=ramp(47.,4.,hits)/count
    return occ

def details(c,px,py,x,y,d,lip,inside,orbit,frame,ao):
    # Project the uploaded image using the fitted camera, with a gradual
    # fall-off across the occluded temples. Reject wire, hair and rim shadows.
    photo=bpy.data.images.load(str(source))
    photo.colorspace_settings.name='Non-Color'
    w,h=photo.size
    pixels=np.empty(w*h*4,'f')
    photo.pixels.foreach_get(pixels)
    rgb=sample(pixels.reshape(h,w,4)[::-1,:,:3]*255.,px,py)
    bpy.data.images.remove(photo)
    coverage=ramp(130,232,d)*ramp(559,454,y)*ramp(68,129,y)
    a=abs(x)
    line=ramp(298,162,abs(px-582))
    coverage*=1-.99*frame
    coverage*=ramp(21,77,rgb[:,0])*(1-.8*orbit)*(1-.8*inside)
    coverage*=1-ramp(376,438,y)*ramp(147,203,a)
    # Bring back the chroma and local contrast lost when the photo light
    # was removed, with most weight near the actual eyelids, nose and lips.
    ref=rgb*[1.035,1.09,1.12]
    ref=np.clip(ref,[60,32,26],[244,193,170])
    eye=g(a-94,y-408,72,52)
    lower=g(x,y-235,95,88)
    c=blend(c,ref,coverage*(.265+.28*eye+.48*lower)*(.42+.58*line))
    # Under-eye colour remains soft even when the brow turns out of the sun.
    c=blend(c,[207.,150.,120.],.58*g(a-89,y-365,59,24)*ramp(144,210,d))
    c=blend(c,[198.,123.,101.],.43*g(x,y-255,37,13)*ramp(211,279,d))
    # Lower lashes and the shadow cast by the moving upper eyelid.
    u=(a-92)/42.
    arc=sqrt(clip(1-u*u))
    top=398.5+1.6*u+22*(1-.13*u)*arc
    lash=exp(-((top+.8-y)/4.)**2)*ramp(1.14,.90,abs(u))*ramp(167,225,d)
    crease=exp(-((top+13-y)/4.8)**2)*ramp(1.07,.53,abs(u))*ramp(170,224,d)
    c=blend(c,[51.,26.,20.],.85*lash)
    c*=1-(.18*crease+.094*eye)[:,None]
    line=398.5+u*1.6-10.*arc
    c=blend(c,[141.,71.,55.],g(y-line,u,3.5,1.03)*ramp(171,225,d)*.69)
    # A gentle asymmetry from the photographed smile without its hard shadow.
    edge=627.7-.066*(px-593)-.00132*(px-593)**2
    seam=g(py-edge,px-593,5.,109.)*ramp(224,260,d)
    c=blend(c,[189,93,78],.47*lip*ramp(205,266,d))
    c=blend(c,[83,33,29],seam*.92)
    c=blend(c,[91.,41.,36.],.84*g(a-31,y-273,12.,5.)*ramp(261,283,d))
    c*=1.-ramp(0.,.68,ao[:,None])*.63
    c*=1.-.093*g(x,y-335,265.,251.)[:,None]
    # Match the swept hairline, using a directional falloff under the fringe.
    c*=1.-.17*ramp(449,574,y[:,None])*ramp(180,236,d[:,None])
    return c

def portrait():
    n=meta['nHead']
    base=np.fromfile(data/'base.bin','f').reshape(-1,3)[:n]
    eye=np.array(fit['eyes'])[:,:3].mean(axis=0)
    paint=np.fromfile(data/'albedo.bin','u1').reshape(fit['skin'],fit['skin'],4)[...,:3].astype(float)
    raised=np.fromfile(data/'relief.bin','u1').reshape(fit['skin'],fit['skin'],-1)[...,0].astype(float)
    posed=np.empty_like(base)
    posed[read('headToGeo')]=np.fromfile(data/'posed.bin','f').reshape(-1,3)
    fx,fy,cx,cy=fit['K']
    xy=posed[:,:2]/posed[:,2:]*[fx,fy]+[cx,cy]
    region=read('region')[:n]/255.
    geo=read('rGeo')
    faces=read('idx_skinHead')
    uv=np.zeros((n,2))
    uv[geo[faces]]=read('rUV')[faces]
    tri=geo[faces].astype(np.int32).reshape(-1,3)
    expr=np.zeros_like(base)
    offsets,indices,deltas=read('exprOff'),read('exprIdx'),read('exprDelta')
    for key in ('eyes_closed_l','eyes_closed_r'):
        i=meta['expressions'].index(key)
        sl=slice(offsets[i],offsets[i+1])
        expr[indices[sl]]+=deltas[sl]
    scale=np.array([3070.,3100.,3030.])
    p=(base-eye)*scale+[0.,408.,192.]
    x,y,d=p.T.copy()
    # Blend the neck into the rider's collar and tuck the scalp inside the
    # groom, without scaling the face or placing hair on the camera plane.
    neck=ramp(180,32,y)*ramp(201,101,d)
    p[:,2]+=ramp(25,-245,d)*25.-ramp(98,338,d)*7.
    p[:,0]*=1-.047*g(abs(x)-185,y-169,80,55)
    p[:,0]*=1-.045*ramp(186,253,abs(x))*ramp(147,46,d)
    p[:,2]=mix(p[:,2],(d+50)*.68,neck)
    p[:,0]*=1-.3*neck
    p[:,1]+=neck*20
    p[:,0]*=1.-.18*neck
    p[:,2]=mix(p[:,2],(d+59)*.47,neck)
    tri=tri[p[tri,1].min(1)>2]
    # The mouth corners and lower lids in the close-up sit a little higher
    # than in the relaxed GNM output. Keep the half-smile slightly uneven.
    p[:,1]+=(10+3.3*np.tanh(x/31))*g(abs(x)-80,y-199,39,31)*ramp(110,194,d)
    p[:,1]+=1.8*g(abs(x)-93,y-389,42,8)*ramp(164,208,d)
    blink=expr*scale
    vals=np.c_[p,blink,uv,xy,region]
    ids,inv=np.unique(tri,return_inverse=True)
    tri=inv.reshape(-1,3)
    # Loop keeps the original vertices at the front of the new buffer.
    # Reuse those for the lake camera, where the whole head is a few pixels.
    mirror_faces[3]=tri
    vals=vals[ids]
    tri,vals=refine(tri,vals)
    occ=cavities(vals[:,:3],tri)
    tri,vals=refine(tri,np.c_[vals,occ])
    p2=vals[:,:3]
    blink=vals[:,3:6]
    u,v=vals[:,6:8].T
    px,py=vals[:,8:10].T
    lip,ear,inside,orbit,_,_,nose,outer=vals[:,10:18].T
    uvx,uvy=u*fit['skin']-.5,(1-v)*fit['skin']-.5
    albedo=sample(paint,uvx,uvy)
    relief=sample(raised[:,:,None],uvx,uvy)[:,0]/127.5-1.
    x,y,d=p2.T
    a=abs(x)
    cheeks=(a>86)&(a<136)&(y>276)&(y<308)&(d>101)
    neutral=np.median(albedo[cheeks],axis=0)
    tint=albedo*([219.,159.,129.]/maximum(1,neutral))
    # Reconstruct a neutral, unlit complexion. The photographed wire
    # circles and specular highlights must not become tattoos on the mesh.
    radius=np.hypot((abs(px-580)-140)/93,(py-385+.036*(px-580))/80)
    frame=ramp(.215,.043,abs(radius-1))*ramp(292,319,py)
    # The lower arc casts a second line below each lens in the photo.
    # Suppress it in both the skin bake and direct projection.
    shadowLine=476-.052*(px-582)-.0013*(abs(px-582)-140)**2
    frame=maximum(frame,ramp(32,9,abs(py-shadowLine))*ramp(124,79,abs(abs(px-582)-140)))
    frame=maximum(frame,ramp(43,23,abs(py-370))*ramp(66,30,abs(px-580)))
    face=ramp(103,220,d)
    baseColour=xyz(216.+5*g(a-119,y-325,65,54),157.-9*g(a-119,y-325,69,53),128.-6*g(a-119,y-325,68,46))
    c=blend(baseColour,tint,.83*(1-.94*frame)*face+.11)
    c=blend(c,[180.,88.,77.],lip*.44)
    c=blend(c,[75.,39.,32.],inside*.94)
    c=blend(c,[94.,51.,44.],orbit*.86)
    c=blend(c,[190.,118.,95.],ear*.6)
    dark=.16*ramp(455,581,y)+.20*ramp(200,46,y)*ramp(276,120,d)+.16*ramp(82,-177,d)
    dark+=face*(.086*g(a-95,y-409,77,46)+.088*g(a-24,y-264,35,12)+.10*g(x,y-164,54,10))
    c*=1-dark[:,None]
    normals=np.zeros_like(p2)
    A,B,C=tri.T
    cross=np.cross(p2[B]-p2[A],p2[C]-p2[A])
    for j in (A,B,C):np.add.at(normals,j,cross)
    normals=unit(normals)
    bump=relief*.8*face*(1-frame)*(1-orbit)*(1-inside)
    p2+=normals*bump[:,None]
    c=details(c,px,py,x,y,d,lip,inside,orbit,frame,vals[:,18])
    # Close over the cornea even while the eye turns during the blink.
    blink[:,2]+=ramp(3,19,-blink[:,1])*8.
    blink[:,1]-=ramp(3,15,-blink[:,1])*3.2
    indexed('01   Portrait • Photohuman GNM',3,tri,p2,c,p2[:,:2]/1000,blink)
    # Solid corneas retain the original eye centres. Dye the iris in Blender
    # and use the same physical radius for the animated view-dependent shader.
    for s in (-1,1):
        key='corneaL' if s==1 else 'corneaR'
        t=geo[read('idx_'+key)].reshape(-1,3)
        idx,rev=np.unique(t,return_inverse=True)
        t,ball=rev.reshape(-1,3),p[idx]
        mirror_faces[key]=t
        for i in range(2):t,ball=refine(t,ball)
        pupil=ball[:,:2]-[s*91.6,406.5]
        radius=np.linalg.norm(pupil,axis=1)
        colour=blend(color([164,146,138]),color([53,64,61]),ramp(20,18,radius))
        colour=blend(colour,color([10,8,8]),ramp(11,9,radius))
        indexed('02   Cornea '+key,8,t,ball,colour,pupil*[-.001,.001],xyz(0,0,np.full(len(ball),-6.)))
    # Grow brows directly on the fitted superciliary arches.
    tree=BVHTree.FromPolygons(p2.tolist(),tri.tolist(),all_triangles=True)
    def follow(x,y):
        return np.array([tree.ray_cast((i,j,550),(0,0,-1))[0].z for i,j in zip(x,y)])
    for s in (-1,1):
        for i in range(266):
            t=np.linspace(0,1,9)
            u=rand(-.025,.931)+rand(.046,.17)*t
            x=s*(39+141*u)
            h=rand(-1,1)*(1-u**3)
            y=446+13*sin(pi*.96*u)-2*u-7*u**5+9*h+3*sin(t*pi)+t*(8-12*u)
            y+=2*s
            path=xyz(x,y,follow(x,y)+rand(1.2,2.7))
            tube('08   Brow • strands',path,.14+rand(.55,1.34)*(1-t*t),color([50,32,25])*rand(.44,1.14),4,4)

def glasses():
    def wire(points,rad=3.3,axis=(0,0,1),metal=(48,31,25),n=61):
        tube('10   Spectacles • burnished wire',curve(points,np.linspace(0,1,n)),rad,metal,10,12,axis=axis)
    for s in (-1,1):
        t=np.linspace(0,2*pi,130)
        a=cos(t)
        x=s*(97+66*a)
        y=391+64*sin(t)+1.6*a
        d=269-14*a+.048*(y-391)
        tube('10   Spectacles • burnished wire',xyz(x,y,d),2.83,[52,35,28],10,14)
        wire([(s*162,397,255),(s*174,398,256),(s*184,398,253),(s*190,399,248)],4.25)
        wire([(s*190,399,248),(s*211,399,185),(s*229,404,124),(s*238,405,69),(s*241,400,17),(s*245,369,-5)],2.98,(0,1,0))
        bead('10   Spectacles • hinges',[s*190,399,248],[5.3,6.1,7.9],[108,79,45],10,11,17)
        bead('10   Spectacles • hinges',[s*183,398,258],[2.2,2.2,2.2],[194,157,106],10,9,14)
        wire([(s*32,381,283),(s*36,381,273),(s*33,382,264)],2,(0,1,0))
        bead('10   Spectacles • nose rests',[s*33,382,265],[4,9.7,5],[153,108,74],10)
    wire([(-32,401,284),(-18,405,288),(0,406,290),(18,405,288),(32,401,284)],3.15)

def hair():
    # The wind parts the fringe off centre and sends the long locks toward
    # the temples. Short flyaways and longer silhouette wisps follow each guide.
    def hairline(phi):
        return knots(abs(phi),[(0,594),(.24,610),(.54,597),(.84,558),(1.02,511),(1.24,442),(1.39,437),(1.64,426),(1.93,344),(2.27,255),(2.74,211),(pi,207)])[0]
    def cap(phi,y):
        sy=(y-490)/303
        front=cos(phi)
        scale=sqrt(clip(1-sy**2))
        scale=mix(scale,1-ramp(476,173,y)*.302,ramp(510,420,y))
        width=253*scale
        return xyz(width*sin(phi),y,-36+scale*311*front)
    a=np.linspace(-pi,pi,122,endpoint=False)[None,:]
    t=np.linspace(.00001,1,54)[:,None]
    y=mix(hairline(a),792.99,t)
    p=cap(a,y)
    grid('11   Hair • undercoat',p,[24,16,14],4,xyz(a/(2*pi),t),loop=True)
    def lock(p,w,h,detail=9,shade=1.,tilt=0.):
        n=len(p)
        t=np.linspace(0,1,n)
        tangent=unit(np.gradient(p,axis=0))
        side=unit(np.cross(tangent,p-[0,490,-36]))
        outward=unit(np.cross(side,tangent))
        up=outward*cos(tilt)+side*sin(tilt)
        across=side*cos(tilt)-outward*sin(tilt)
        width=w*(.48+.67*sin(pi*t*.97))*(1.-.94*t**3)
        height=h*(.62+.46*sin(pi*t))*(1.-.94*t**3)
        p+=outward*(sin(pi*t)*rand(4,17))[:,None]
        c=color([35,24,21])*rand(.72,1.24)*shade
        angles=np.linspace(0,2*pi,14,endpoint=False)[None,:]
        vertices=p[:,None]+across[:,None]*(width[:,None]*cos(angles))[...,None]+up[:,None]*(height[:,None]*sin(angles))[...,None]
        pigment=c*(.60+.22*sin(angles)+.15*sin(pi*t[:,None])+.066*cos(angles*5))[...,None]
        grid('12   Hair • swept locks',vertices,pigment,4,xyz(angles/(2*pi),t[:,None]),loop=True,flip=True)
        for i in range(detail):
            ang=rand(.065,3.08)
            a=ang+rand(-.38,.38)*t+.07*sin(10*t+ang)
            free=i==0 or rng.random()<.08
            wisp=rand(4,23) if free else rand(-1.6,2.)
            wave=rand(0,2*pi)
            d=height*sin(a)+wisp*sin(t*2.76)+rand(0,2.4)*sin(t*10+wave)
            x=width*cos(a)+rand(-30,30)*t**4+rand(-2,3)*sin(11*t+wave)
            strand=p+across*x[:,None]+up*d[:,None]+tangent*(rand(-15,47)*t**4)[:,None]
            radius=(.16+(1.-t**2)*rand(.75,1.95))*(.60 if free else 1)
            # Follow the local scalp normal. Keep even the finest hairs real
            # geometry so their parallax follows the camera.
            col=c*(rand(.42,1.61)*(.77+.24*sin(t*pi)))[:,None]
            tube('13   Hair • individual strands',strand,radius,col,4,4,.66,up)
    n=25
    t=np.linspace(0,1,n)
    # Crown, back and sideburns. Each generation overlaps the next in the
    # direction the hair grows. Unequal lengths break up the hairline.
    for s in (-1,1):
        for row in range(3):
            for i in range(21):
                end=rand(.93,1.09)+(pi-1.)*i/20
                start=end-rand(.16,.56)
                phi=s*(mix(start,end,t)+rand(.06,.15)*sin(5*t+rand(-1,1)))
                begin=[786,724,593][row]+rand(-5,4)
                stop=max(183,hairline(end)+[178,89,-17][row]+rand(-37,31))
                y=mix(begin,min(stop,begin-111),t)
                p=cap(phi,y)
                p+=unit(p-[0,490,-36])*(rand(9,21)*sin(t*pi)+4-4*row)[:,None]
                p[:,2]-=rand(3,42)*t**4
                lock(p,rand(26,48),rand(12,20),6,rand(.74,1),rand(-.34,.34))
        for i in range(8):
            p=curve([(s*177,655,129),(s*219,569,123),(s*232,493,100),(s*228,437,81),(s*226,rand(340,399),rand(54,95))],t)
            p[:,2]+=rand(-28,14)
            p[:,0]+=rand(-1,9)*s
            lock(p,rand(12,21),rand(6,12),5,.82)
    # Swept, wind-lifted hair, based on the three-quarter and rear glances.
    # Front outline is asymmetric, with a few separated locks over the brow.
    guides=[
      [(104,635,144),(111,750,104),(38,797,-5),(-116,744,-126),(-214,642,-147)],
      [(118,601,186),(94,718,186),(8,787,94),(-127,748,-22),(-234,590,-142)],
      [(110,625,150),(60,734,161),(-55,759,139),(-186,690,67),(-261,527,-96)],
      [(118,629,172),(85,707,213),(-20,723,221),(-174,660,166),(-238,539,70),(-253,456,-22)],
      [(111,622,156),(58,681,223),(-77,692,220),(-184,627,175),(-245,502,51),(-236,432,-16)],
      [(119,602,182),(45,646,227),(-45,652,252),(-159,605,198),(-236,519,97),(-255,436,-34)],
      [(107,610,182),(50,637,235),(-58,624,252),(-162,587,193),(-226,537,143),(-245,468,65)],
      [(103,620,187),(47,635,232),(-55,598,250),(-161,576,215),(-218,553,155)],
      [(100,636,176),(31,646,232),(-58,610,252),(-148,562,237),(-186,495,178)],
      [(66,661,176),(34,626,232),(-33,587,267),(-118,559,244),(-155,508,219)],
      [(95,625,186),(58,618,227),(2,592,253),(-33,569,266),(-72,512,253)],
      [(98,625,172),(144,700,133),(154,734,8),(119,717,-174),(155,616,-239)],
      [(105,627,186),(163,703,145),(208,663,14),(238,570,-77),(230,457,-138)],
      [(104,613,198),(154,652,185),(221,633,93),(256,532,-5),(237,402,-89)],
      [(103,606,194),(163,622,195),(215,579,146),(250,500,54),(244,444,-35)],
      [(107,625,184),(142,606,221),(191,569,175),(229,512,107),(244,426,15)],
      [(101,635,187),(137,614,212),(157,591,216),(201,530,160),(224,457,105)],
      [(102,642,179),(111,604,215),(141,563,224),(171,531,197),(190,492,181)]]
    # Uneven, downward fringe breaks over the right eyebrow.
    guides.extend([
      [(75,624,152),(76,636,227),(45,585,270),(29,524,269),(52,465,252)],
      [(83,622,161),(52,633,228),(7,583,267),(-7,524,263),(-4,463,261)],
      [(64,631,166),(50,618,242),(34,574,267),(44,529,260),(56,487,255)],
      [(66,632,182),(26,631,248),(-26,571,271),(-42,503,265),(-52,460,255)],
      [(76,620,164),(27,622,228),(-47,579,260),(-98,509,247),(-133,485,233)],
      [(116,641,155),(158,605,210),(144,541,233),(131,492,239),(119,458,235)]])
    for j,path in enumerate(guides):
        for i in range(2 if j>=18 else 3):
            p=curve(path,t)
            p+=np.array([rand(-19,19),rand(-14,14),rand(-12,9)])*sin(t[:,None]*2.7+.4)
            if j>=18:
                p[:,1]+=t**3*rand(14,30)
                p[:,0]-=t*rand(8,21)
                p[:,2]+=t*rand(2,8)
            fine=j in [8,9,10,16,17] or j>=18
            lock(p,rand(6,14) if j>=18 else rand(10,23) if fine else rand(28,50),rand(5,11) if fine else rand(13,26),14,1.09,rand(-.36,.36))


    # Broken silhouettes at the crown and a few uneven, wind-blown bangs.
    loose=[
      [(51,663,181),(-9,600,262),(-73,579,269),(-163,551,237),(-198,472,174)],
      [(74,649,189),(25,614,255),(1,559,270),(-37,518,266),(-43,492,258)],
      [(53,630,182),(20,593,251),(-11,570,269),(-43,550,256),(-61,513,256)],
      [(113,649,165),(106,608,222),(128,575,245),(132,542,230),(149,519,211)],
      [(96,630,186),(89,714,185),(84,790,89),(10,831,12),(-6,838,-42)],
      [(73,652,185),(38,757,138),(-16,804,11),(-95,820,-29),(-119,825,-79)],
      [(78,682,160),(74,774,104),(55,816,32),(77,828,-40),(74,843,-61)],
      [(-12,656,174),(-175,682,158),(-252,622,56),(-284,573,-26),(-297,510,-46)]]
    for n,path in enumerate(loose):
        for i in range(3):
            p=curve(path,t)+np.array([rand(-9,8),rand(-11,6),rand(-14,6)])*t[:,None]
            lock(p,rand(4,9) if n<4 else rand(9,17),rand(3,6),5,1.15)

def lookback(p,name):
    # Lift the near brow and the mouth corners and narrow the lids a little.
    x,y,d=(p*1000).T
    a=abs(x)
    move=np.zeros_like(y)
    if name[:2] in ('01','08'):
        move+=g(a-88,y-460,82,31)*ramp(111,192,d)*(4.-2.*np.tanh(x/40.))
        move-=g(a-95,y-421,44,17)*ramp(161,196,d)*3.9
        move+=g(a-98,y-389,39,12)*ramp(165,196,d)*1.35
        move+=g(a-67,y-202,60,26)*ramp(155,203,d)*1.2
    return xyz(x,y+move,d)/1000

def lenses():
    a=np.linspace(0,2*pi,96,endpoint=False)[None,:]
    r=np.linspace(.001,1,19)[:,None]
    for s in (-1,1):
        u,v=r*cos(a),r*sin(a)
        y=391+64*v+1.6*u
        d=269-14*u+.048*(y-391)+8*(1-r**2)
        grid('14   Glass • convex lenses',xyz(s*(97+66*u),y,d),[227,236,244],11,xyz(u,v),loop=True,flip=s>0)

def material(name,roughness):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    node=tree.nodes.new('ShaderNodeVertexColor')
    node.layer_name='Pigment'
    node.location=(-355,270)
    bsdf=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=roughness
    if name=='Skin':
        bsdf.inputs['Subsurface Weight'].default_value=.075
        bsdf.inputs['Subsurface Scale'].default_value=.009
    if name=='Spectacles':
        bsdf.inputs['Metallic'].default_value=.66
    if name=='Lenses':
        bsdf.inputs['Transmission Weight'].default_value=1.
        bsdf.inputs['IOR'].default_value=1.045
        bsdf.inputs['Alpha'].default_value=.31
    return mat
def contact():
    # Recessed skin under the fringe, brows and frames. Measure against the
    # actual surfaces so this soft contact survives changes to the groom.
    for (name,kind),parts in groups.items():
        if name[:2] not in ('07','12') and 'burnished' not in name:
            continue
        radius,amount,bias={'07':(27,.17,5),'10':(64,.145,12),'12':(79,.31,21)}[name[:2]]
        tree=BVHTree.FromPolygons(np.concatenate(parts[0]).tolist(),np.concatenate(parts[1]).tolist())
        for (label,_),targets in groups.items():
            if label[:2] not in ('01','05','09'):
                continue
            for points,tint in zip(targets[0],targets[2]):
                indices=np.where((points[:,1]>240)&(points[:,1]<655)&(points[:,2]>-120))[0]
                distances=np.fromiter((tree.find_nearest(p,radius)[3] or radius for p in
                                       points[indices]+[0,bias,bias]),dtype=float)
                tint[indices]*=1-amount*ramp(radius,1,distances[:,None])

def build():
    materials={k:material(n,r) for k,n,r in [(3,'Skin',.55),(4,'Hair',.43),(8,'Eyes',.23),(10,'Spectacles',.27)]}
    materials[9]=materials[3]
    materials[11]=material('Lenses',.045)
    for (name,kind),pack in groups.items():
        p,f,col,uv,sh=[np.concatenate(x) for x in pack[:5]]
        me=bpy.data.meshes.new(name)
        obj=bpy.data.objects.new(name,me)
        scene.collection.objects.link(obj)
        me.vertices.add(len(p))
        me.vertices.foreach_set('co',to_blender(p).ravel())
        me.loops.add(f.size)
        me.loops.foreach_set('vertex_index',f.astype('i').ravel())
        me.polygons.add(len(f))
        me.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1],dtype='i'))
        me.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool))
        me.update(calc_edges=True)
        me.materials.append(materials[kind])
        obj['shader']=kind
        paint=me.color_attributes.new('Pigment','BYTE_COLOR','POINT')
        rgb=np.c_[np.clip(col/255.,0,1),np.ones(len(p))]
        paint.data.foreach_set('color_srgb',rgb.astype('f').ravel())
        attr=me.attributes.new('Pattern','FLOAT2','POINT')
        attr.data.foreach_set('vector',uv.astype('f').ravel())
        look=lookback(.001*p,name)
        if np.any(sh) or name[:2] in ["01","08"]:
            obj.shape_key_add(name='Basis')
            pose=obj.shape_key_add(name="Look back")
            pose.value=0.0
            pose.data.foreach_set("co",to_blender(look*1000).ravel())
        if np.any(sh):
            key=obj.shape_key_add(name='Blink')
            key.value=0.0
            key.data.foreach_set('co',to_blender(p+sh).ravel())
        assets.append(obj)
    groups.clear()
def studio():
    def orient(obj,pt):
        obj.rotation_euler=(Vector(pt)-obj.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Portrait lens')
    camera=bpy.data.objects.new('Portrait lens',data)
    scene.collection.objects.link(camera)
    scene.camera=camera
    camera.location=(-.78,-2.63,.55)
    data.lens=104
    orient(camera,(0,0,.44))
    for name,loc,watts,rgb in [('Key',(-1.5,-2.,2.),97,(1,.82,.67)),('Fill',(1.8,-1.46,.54),47,(.75,.86,1.)),('Rim',(.6,1.6,1.7),104,(1,.76,.52))]:
        light=bpy.data.lights.new(name,'AREA')
        light.energy=watts
        light.color=rgb
        light.shape='DISK'
        light.size=1.8
        obj=bpy.data.objects.new(name,light)
        obj.location=loc
        scene.collection.objects.link(obj)
        orient(obj,(0,0,.41))
        obj.hide_set(True)
    world=bpy.data.worlds.new('Dusk')
    world.color=(.085,.094,.12)
    scene.world=world
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.render.resolution_x=1024
    scene.render.resolution_y=1024
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                v=a.spaces.active
                v.overlay.show_overlays=False
                v.region_3d.view_location=(0,0,.44)
                v.region_3d.view_distance=1.55
                v.region_3d.view_rotation=camera.rotation_euler.to_quaternion()
                v.shading.color_type='VERTEX'
                v.shading.show_cavity=True
                v.shading.cavity_type='WORLD'
                v.shading.curvature_ridge_factor=.46
    bpy.context.view_layer.objects.active=assets[0]
    assets[0].select_set(True)
    for filename in ('GNM.txt','Photohuman.txt','NOTICE.txt'):
        text=bpy.data.texts.new(filename)
        text.write((ROOT/'art'/filename).read_text())
        text.use_fake_user=True
    scene['References']='Photohuman fit of the supplied close-up. Modified Google GNM v4 head (Apache 2.0). Hand-built groom and wire frames.'
def export():
    # Preserve indexed Blender topology and normals. Static paint and morph
    # deltas stream straight into typed attributes in the game.
    payload=[]
    indices=[]
    mirror=[]
    total=0
    counts={}
    def read(seq,field,size,dtype='f'):
        result=np.empty((len(seq),size),dtype=dtype)
        seq.foreach_get(field,result.ravel())
        return result
    for obj in assets:
        me=obj.data
        p=read(me.vertices,'co',3)
        n=read(me.vertices,'normal',3)
        col=read(me.color_attributes['Pigment'].data,'color_srgb',4)
        uv=read(me.attributes['Pattern'].data,'vector',2)
        keys=me.shape_keys.key_blocks if me.shape_keys else {}
        delta=read(keys['Blink'].data,'co',3)-p if 'Blink' in keys else p*0
        lift=read(keys['Look back'].data,'co',3)[:,2]-p[:,2] if 'Look back' in keys else p[:,2]*0
        me.calc_loop_triangles()
        tri=read(me.loop_triangles,'vertices',3,'i')
        counts[obj.name]=len(tri)
        indices.append(tri+total)
        if obj.name.startswith('01'):
            mirror.append(mirror_faces[3]+total)
        elif obj.name.startswith('02'):
            mirror.append(mirror_faces[obj.name.split()[-1]]+total)
        elif obj.name.startswith(('10','11','12')):
            mirror.append(tri+total)
        total+=len(p)
        payload.append(np.c_[to_game(p),to_game(n),col[:,:3],uv,to_game(delta),np.full((len(p),1),2),np.full((len(p),1),obj['shader']),lift])
    data=np.concatenate(payload)
    tri=np.concatenate(indices)
    lake=np.concatenate(mirror)
    assert np.isfinite(data).all() and data[:,:3].max()<1 and tri.max()<total
    path=ROOT/'assets/harry-head.bin'
    with path.open('wb') as out, gzip.GzipFile(filename='',mode='wb',fileobj=out,compresslevel=6,mtime=0) as f:
        f.write(struct.pack('<4sIIII',b'HP04',total,len(tri),counts[assets[-1].name],len(lake)))
        f.write(tri.astype('<u4').tobytes())
        f.write(lake.astype('<u4').tobytes())
        for a,b,dtype,mul in [(0,3,'<i2',32767),(9,11,'<i2',32767),(11,14,'<i2',32767),(3,6,'i1',127),(6,9,'u1',255),(14,16,'u1',1),(16,17,'i1',8192)]:
            f.write(np.rint(data[:,a:b]*mul).astype(dtype).tobytes())
    return dict(vertices=total,triangles=len(tri),reflection=len(lake),parts=counts,bytes=path.stat().st_size)
portrait()
glasses()
hair()
lenses()
contact()
build()
result=export()
studio()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/Harry.blend'),compress=True)
