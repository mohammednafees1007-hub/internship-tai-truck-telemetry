"""500 mL open water-demo tank and removable SR04M-2 probe support. Units: mm."""
from pathlib import Path
import json,zipfile
import cadquery as cq
import trimesh,numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'print';OUT.mkdir(exist_ok=True)
def block(x,y,z,at=(0,0,0)):
 return cq.Workplane('XY').box(x,y,z,centered=(True,True,False)).translate(at)
def yhole(x,y,z,length=30):
 return cq.Workplane('XZ').center(x,z).circle(2.2).extrude(length,both=True).translate((0,y,0))
def ground(shape):
 b=shape.val().BoundingBox();return shape.translate((-b.xmin,-b.ymin,-b.zmin))

# 100 x 80 x 62.5 inner cavity = exactly 500000 mm3 before printing tolerances.
tank=block(108,88,67.5).cut(block(100,80,70,(0,0,5)))
socket=block(30,22,55,(0,-54,5)).cut(block(16.6,10.6,60,(0,-54,10)))
tank=tank.union(socket)
# Exterior only: shallow volume graduation grooves never pass through the 4 mm wall.
for ml in [100,200,300,400]:
 z=5+ml/8
 tank=tank.cut(block(24,.65,.7,(0,43.7,z-.35)))
 label=cq.Workplane('XZ').text(str(ml)+' mL',4,.8,combine=True).rotate((0,0,0),(0,0,1),180).translate((17,43.85,z))
 # Raised lettering is optional; avoid altering the liquid cavity.
 tank=tank.union(label)

lower=block(16,10,210)
lower=lower.cut(block(20,6,36,(0,3,175)))
for z in [185,200]:lower=lower.cut(yhole(0,0,z))
upper=block(16,10,220)
upper=upper.cut(block(20,5.3,35.1,(0,-2.35,-.1)))
for z in [10,25,185,200]:upper=upper.cut(yhole(0,0,z))

# Holder in assembly coordinates. V-notch and ties accept different probe diameters.
holder=block(60,71,8,(0,-13.5,399)).union(block(30,8,47,(0,-45,360)))
notch=cq.Workplane('XY').polyline([(0,-15),(-18,23),(18,23)]).close().extrude(12).translate((0,0,397))
holder=holder.cut(notch)
for x in [-25,25]:holder=holder.cut(block(4.2,12,12,(x,0,397)))
for z in [370,385]:holder=holder.cut(yhole(0,-45,z))

coupon=block(26,20,18).cut(block(16.6,10.6,20,(0,0,3)))
tab=block(16,10,25)
parts={
 '01_Tank_500mL':tank,
 '02_Lower_Mast':ground(lower.rotate((0,0,0),(1,0,0),90)),
 '03_Upper_Mast':ground(upper.rotate((0,0,0),(1,0,0),90)),
 '04_Adjustable_Probe_Holder':ground(holder.rotate((0,0,0),(1,0,0),90)),
 '05_Socket_Fit_Test':coupon,
 '06_Mast_Fit_Test':tab,
}
checks={}
for name,shape in parts.items():
 shape=ground(shape)
 if not shape.val().isValid() or len(shape.solids().vals())!=1:raise RuntimeError('Invalid CAD solid '+name)
 dest=OUT/(name+'.stl');cq.exporters.export(shape,str(dest),tolerance=.08,angularTolerance=.15)
 mesh=trimesh.load(str(dest),force='mesh');size=mesh.extents
 checks[name]={'size_mm':size.round(3).tolist(),'watertight_mesh':bool(mesh.is_watertight),'winding_consistent':bool(mesh.is_winding_consistent),'components':len(mesh.split()),'volume_mm3':round(float(mesh.volume),3),'a1_fits':bool(np.all(size<=256))}
 if not all([mesh.is_watertight,mesh.is_winding_consistent,len(mesh.split())==1,np.all(size<=256),mesh.volume>0]):raise RuntimeError('Mesh check failed '+name)

assembly={'tank':tank,'lower':lower.translate((0,-54,10)),'upper':upper.translate((0,-54,185)),'holder':holder}
cq.exporters.export(cq.Compound.makeCompound([s.val() for s in assembly.values()]),str(ROOT/'Assembly_REFERENCE.step'))
# Verify that the nominal liquid box has no solid intrusion, and mating parts do not overlap.
liquid=block(100,80,62.5,(0,0,5));intrusion=tank.intersect(liquid).val().Volume()
if intrusion>1e-5:raise RuntimeError('Solid intrudes into the 500 mL cavity')
checks['assembly_clearances']={'liquid_cavity_solid_intrusion_mm3':round(intrusion,6),'pair_interference_mm3':{}}
items=list(assembly.items())
for a,(an,av) in enumerate(items):
 for bn,bv in items[a+1:]:
  overlap=av.intersect(bv).val().Volume();checks['assembly_clearances']['pair_interference_mm3'][an+'_'+bn]=round(overlap,6)
  if overlap>1e-4:raise RuntimeError('Assembly interference '+an+' '+bn)
checks['design']={'units':'mm','outer_tank_body_mm':[108,88,67.5],'cavity_mm':[100,80,62.5],'brim_capacity_mL':500,'recommended_working_fill_mL':400,'wall_mm':4,'floor_mm':5,'graduations_mL':[100,200,300,400],'nominal_probe_face_z_mm':389,'nominal_full_water_z_mm':67.5,'nominal_full_clearance_mm':321.5,'probe_diameter_assumption_mm':[15,30],'physical_fit_verified':False,'printed_leak_test_passed':False}
(ROOT/'validation.json').write_text(json.dumps(checks,indent=2),encoding='utf-8')

def render(name,models,limit,title,elev,azim,water=False):
 from PIL import Image,ImageDraw,ImageFont
 width,height=1400,1200
 az=np.deg2rad(azim);el=np.deg2rad(elev)
 toward=np.array([np.cos(el)*np.cos(az),np.cos(el)*np.sin(az),np.sin(el)])
 right=np.array([-np.sin(az),np.cos(az),0]);up=np.cross(toward,right)
 meshes=[];colors=['#128a93','#4b6681','#658aa5','#eea438']
 for n,(key,shape) in enumerate(models.items()):
  temp=ROOT/('preview_'+key+'.stl');cq.exporters.export(shape,str(temp),tolerance=.15)
  m=trimesh.load(str(temp),force='mesh');temp.unlink();meshes.append((m,np.array(matplotlib.colors.to_rgb(colors[n%len(colors)]))*255))
 verts=np.concatenate([m.vertices for m,c in meshes]);xy=np.column_stack([verts@right,verts@up]);lo=xy.min(0);hi=xy.max(0)
 scale=min((width-180)/(hi[0]-lo[0]),(height-220)/(hi[1]-lo[1]));center=(lo+hi)/2
 pixels=np.full((height,width,3),248,dtype=np.uint8);depth=np.full((height,width),-np.inf)
 light=np.array([.35,.2,.9]);light/=np.linalg.norm(light)
 for m,color in meshes:
  pos=np.column_stack([(m.vertices@right-center[0])*scale+width/2,height/2+40-(m.vertices@up-center[1])*scale,m.vertices@toward])
  for face,normal in zip(m.faces,m.face_normals):
   tri=pos[face];xmin=max(0,int(np.floor(tri[:,0].min())));xmax=min(width-1,int(np.ceil(tri[:,0].max())));ymin=max(0,int(np.floor(tri[:,1].min())));ymax=min(height-1,int(np.ceil(tri[:,1].max())))
   if xmin>xmax or ymin>ymax:continue
   a,b,c=tri;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
   if abs(den)<1e-8:continue
   yy,xx=np.mgrid[ymin:ymax+1,xmin:xmax+1];xx=xx+.5;yy=yy+.5
   u=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
   v=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;w=1-u-v;z=u*a[2]+v*b[2]+w*c[2]
   current=depth[ymin:ymax+1,xmin:xmax+1];mask=(u>=-1e-5)&(v>=-1e-5)&(w>=-1e-5)&(z>current)
   current[mask]=z[mask];shade=.48+.52*max(0,float(normal@light));pixels[ymin:ymax+1,xmin:xmax+1][mask]=np.clip(color*shade,0,255).astype(np.uint8)
 image=Image.fromarray(pixels);draw=ImageDraw.Draw(image)
 try:font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',32);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',22)
 except OSError:font=small=ImageFont.load_default()
 draw.text((55,35),title,fill='#172033',font=font)
 draw.text((55,height-60),'CAD geometry preview | mm | physical fit and leakage not yet tested',fill='#475569',font=small)
 image.save(ROOT/name)
render('tank_preview.png',{'tank':tank},[(-65,65),(-75,55),(0,85)],'500 mL open calibration tank | 100 x 80 mm cavity',35,55,False)
render('assembly_preview.png',assembly,[(-80,80),(-85,60),(0,425)],'Removable raised probe holder | reference assembly',18,-65)
with zipfile.ZipFile(ROOT/'Fuel_Calibration_Tank_A1.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in list(OUT.glob('*.stl'))+[ROOT/'README.md',ROOT/'requirements.txt',ROOT/'validation.json',ROOT/'tank_preview.png',ROOT/'assembly_preview.png',ROOT/'build_tank.py',ROOT/'Assembly_REFERENCE.step']:
  if p.exists():z.write(p,p.relative_to(ROOT))
print(json.dumps(checks,indent=2))
