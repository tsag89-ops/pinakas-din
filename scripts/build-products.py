"""Regenerate the curated catalog. Pass a local copy of the exact pinned SAM CSV."""
import csv,json,sys
from itertools import product
from pathlib import Path
src="https://github.com/NatLabRockies/SAM/blob/55e2cfae41010738aecef14207e8824302573947/deploy/libraries/CEC%20Modules.csv"
rows=[]
def add(brand,model,type,source,**kw):
 rows.append(dict(brand=brand,model=model,type=type,source=source,**kw))
sch="https://download.se.com/files?p_Doc_Ref=Acti9_Catalogue_2017&p_File_Ext=.pdf#page=8"
for curve,poles,a in product([3,4,5],range(1,5),[6,10,16,20,25,32,40,63]):
 add("Schneider Electric",f"A9F7{curve}{poles}{a:02d}","breaker",sch,poles=poles)
add("Schneider Electric","A9D31620","rcbo","https://www.se.com/uk/en/product/A9D31620/residual-current-breaker-with-overcurrent-protection-rcbo-acti9-idpn-n-vigi-1p%2Bn-20a-c-curve-6000a-ac-type-30ma/")
for curve,poles,a in product("BC",range(1,5),[6,10,16,20,25,32,40,63]):
 add("Hager",f"M{curve}N{poles}{a:02d}","breaker",f"https://assets1.sc.hager.com/greece/pdf/HagerHellas_Catalogue_GR_2026_web.pdf#page={136 if poles<4 else 137}",poles=poles)
for v,w in zip([5,12,15,24,48],[15,24,30,36,36]):
 add("Mean Well",f"HDR-30-{v}","psu","https://www.meanwell.com/Upload/PDF/HDR-30/HDR-30-SPEC.PDF#page=2",watts=w)
for family,labels,values in (("HVS",["5.1","7.7","10.2","12.8"],[5120,7680,10240,12800]),("HVM",["8.3","11.0","13.8","16.6","19.3","22.1"],[8280,11040,13800,16560,19320,22080])):
 for label,wh in zip(labels,values):
  add("BYD",f"Battery-Box Premium {family} {label}","battery","https://www.bydbatterybox.com/uploads/downloads/230530_BYD_Battery-Box_Premium_HVS%26HVM_Datasheet_V1.7_EN-647eedf90f9c3.pdf#page=2",capacityWh=wh,capacityBasis="usable")
for k in [5,10,15]:
 add("Huawei",f"LUNA2000-{k}-S0","battery","https://solar.huawei.com/gr/products/LUNA2000-5-10-15-S0/specs/",capacityWh=k*1000,capacityBasis="usable")
add("Pylontech","US5000","battery","https://en.pylontech.com.cn/products/c23/134.html",capacityWh=4800,capacityBasis="nominal")
for k in [5,6,8,10,12]:
 add("Huawei",f"SUN2000-{k}K-MAP0","inverter","https://solar.huawei.com/gr/products/SUN2000-5-12K-MAP0/specs/",watts=k*1000,phases=3)
for k,w in zip(["3.0","3.6","5.0"],[3000,3680,5000]):
 add("Fronius",f"Primo GEN24 {k}","inverter","https://www.fronius.com/en/help-center/solar-energy/products/solar-inverters/gen24/primo-gen24/fronius-primo-gen24-"+k.replace(".","-"),watts=w,phases=1)
add("Fronius","Symo GEN24 6.0","inverter","https://www.fronius.com/en-gb/uk/solar-energy/installers-partners/technical-data/all-products/inverters/fronius-symo-gen24/fronius-symo-gen24-6-0",watts=6000,phases=3)
names=["JA Solar","Jinko Solar Co Ltd","LONGi Green Energy Technology Co Ltd","Trina Solar","Risen Energy Co Ltd","Philadelphia Solar","Seraphim Solar System CoLtd","Suzhou Talesun Solar Technologies Co Ltd","Silfab Solar Inc","HD HYUNDAI ENERGY SOLUTIONS CO LTD"]
by={b:{} for b in names}
with open(sys.argv[1],encoding="utf-8-sig",newline="") as f:
 for r in csv.DictReader(f):
  b=r["Manufacturer"].strip()
  if b not in by: continue
  try: w=float(r["STC"])
  except (TypeError,ValueError): continue
  if not 400<=w<=680: continue
  model=r["Name"].strip().removeprefix(b+" ")
  by[b][model.casefold()]=(w,model)
for b in names:
 opts=sorted(by[b].values())
 count=8
 if len(opts)<count: raise ValueError(f"{b}: only {len(opts)}")
 for i in range(count):
  w,model=opts[round(i*(len(opts)-1)/(count-1))]
  add(b,model,"pv",src,watts=w)
assert len(rows)>=200 and len({(i["brand"].casefold(),i["model"].casefold()) for i in rows})==len(rows)
path=Path(__file__).resolve().parents[1]/"docs/products.json"
path.write_text(json.dumps(rows,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
print(f"{len(rows)} models; {len({i['brand'] for i in rows})} brands")
