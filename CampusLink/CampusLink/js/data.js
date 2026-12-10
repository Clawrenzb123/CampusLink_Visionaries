// Every place below is taken from the official DOrSU Main Campus plan (public/img/campus-plan.png).
// x,y = position on that plan image (1372 x 870). Last field "p" = a place (not a building).
const MAP_WIDTH=1372,MAP_HEIGHT=870;
const RAW=`tza|TZA Building|Academic Building|420|17
grad|Grad School|Academic Building|737|17
acad5|5 Storey Acad Bldg|Academic Building|990|100
bitm-shop|BITM Shop|Laboratory|1070|70
bitm-lab|BITM Lab|Laboratory|1290|12
info-tech|Info Tech|Academic Building|1150|152
engrg|ENGRO Building|Academic Building|1265|330
lab|Lab|Laboratory|1355|190
engrg-2|ENGRO Building (East)|Academic Building|1355|335
iett-lab-1|IETT Lab (North)|Laboratory|1355|485
iett-lab-2|IETT Lab (South)|Laboratory|1355|640
records|Records|Office|1355|760
hrm|HRM Bldg|Academic Building|75|165
supply|Supply Office|Office|175|110
hotel|Hotel|Academic Building|245|125
crim|CRIM Bldg|Academic Building|190|285
eccd|ECCD|Academic Building|42|285
kinder|Kinder|Academic Building|97|300
dorm|Dormitory|Residence|35|470
student-center|Student Center|Office|195|450
grandstand|Grandstand|Place|305|430|p
evac|Evacuation Area|Place|505|390|p
tennis|Tennis Court|Place|735|250|p
food-court|Food Court|Food Facility|735|330
ind-arts|Industrial Arts|Academic Building|22|665
gym|Gymnasium|Sports Facility|205|668
rde|RDE|Office|432|718
icrm|ICRM Center|Office|503|758
power-house|Emergency Back-up Power House|Facility|90|812
tank|Tank (South)|Place|425|832|p
wet-lab|Wet Lab|Laboratory|478|843
admin|Admin Building|Administration|690|727
tiec|TIEC|Office|865|780
library-1|Library 1|Library|1020|650
library-2|Library 2|Library|870|655
iett|IETT Building|Academic Building|1208|660
iett-2|IETT Building (South)|Academic Building|1230|778
clinic|Clinic|Health Services|878|537
swk|SWK|Office|955|517
science|Science Bldg|Academic Building|845|370
nursing|Nursing Bldg|Academic Building|930|350
science-lab|Science Lab|Laboratory|1195|320
wellness|Wellness|Health Services|1190|465
canteen|Canteen|Food Facility|1280|485
urn|Urn|Place|630|205|p
tank-2|Tank (North)|Place|1268|152|p
gate-g1|Gate G1|Place|1237|860|p
gate-g2|Gate G2|Place|808|860|p
gate-g3|Gate G3|Place|688|860|p`;
const CALIBRATION={
 gym:[6.931364486956077,126.25556038019587],
 dorm:[6.930560189343422,126.25573854788956],
 tza:[6.930422992936745,126.25436878730692],
 hotel:[6.930226440739199,126.25474611929384],
 supply:[6.9300453830696584,126.25470186284709],
 hrm:[6.930131125949721,126.25512257293713],
 grad:[6.931077942586995,126.25383728595496],
 acad5:[6.9316555983296295,126.25355876745496],
 nursing:[6.932078308270657,126.25401618684782],
 science:[6.931846661855883,126.25432195866193],
 'food-court':[6.931758795944642,126.25431927645303],
 'gate-g3':[6.932328592788723,126.25552627050583],
 'gate-g2':[6.932589527555688,126.25534924471869],
 'gate-g1':[6.933489485148816,126.25465991701215],
 admin:[6.932179487142258,126.25541361773293],
 tiec:[6.932569956281735,126.25516424022115],
 clinic:[6.932237486090079,126.2546283703021],
 swk:[6.932417969940815,126.25449440282217],
 iett:[6.9329530883267125,126.25437319413356],
 'info-tech':[6.932221654170232,126.25341309383015],
 evac:[6.931174,126.254826],
 lab:[6.9325449055409365,126.25307906849932],
 'library-1':[6.93232931120968,126.25487397734801],
 'library-2':[6.932791602955963,126.25484527003147]
};
const rawLocations=RAW.split('\n').map(l=>{const [id,name,label,x,y,p]=l.split('|');return{id,name,label,x:+x,y:+y,p}});
const calibrationPoints=Object.entries(CALIBRATION).map(([id,[lat,lng]])=>{
 const location=rawLocations.find(item=>item.id===id);
 if(!location)throw new Error(`Unknown calibration location: ${id}`);
 return[location.x,location.y,lat,lng];
});
const originLat=calibrationPoints.reduce((sum,p)=>sum+p[2],0)/calibrationPoints.length;
const originLng=calibrationPoints.reduce((sum,p)=>sum+p[3],0)/calibrationPoints.length;
const metersPerDegree=111320,longitudeScale=metersPerDegree*Math.cos(originLat*Math.PI/180);
function fitCoordinate(index){
 const meanX=calibrationPoints.reduce((sum,p)=>sum+p[0],0)/calibrationPoints.length;
 const meanY=calibrationPoints.reduce((sum,p)=>sum+p[1],0)/calibrationPoints.length;
 const meanZ=calibrationPoints.reduce((sum,p)=>sum+(index===2?(p[2]-originLat)*metersPerDegree:(p[3]-originLng)*longitudeScale),0)/calibrationPoints.length;
 let xx=0,yy=0,xy=0,xz=0,yz=0;
 calibrationPoints.forEach(p=>{
  const x=p[0]-meanX,y=p[1]-meanY;
  const z=index===2?(p[2]-originLat)*metersPerDegree:(p[3]-originLng)*longitudeScale;
  xx+=x*x;yy+=y*y;xy+=x*y;xz+=x*(z-meanZ);yz+=y*(z-meanZ);
 });
 const determinant=xx*yy-xy*xy;
 const xScale=(xz*yy-yz*xy)/determinant,yScale=(yz*xx-xz*xy)/determinant;
 return[meanZ-xScale*meanX-yScale*meanY,xScale,yScale];
}
const north=fitCoordinate(2),east=fitCoordinate(3);
const metersPerPixel=Math.sqrt((east[1]**2+north[1]**2+east[2]**2+north[2]**2)/2);
const mapOrigin=[originLat,originLng];
const px=(x,y)=>[
 mapOrigin[0]+(MAP_HEIGHT-y)*metersPerPixel/metersPerDegree,
 mapOrigin[1]+x*metersPerPixel/longitudeScale
];
const bounds=[
 px(0,MAP_HEIGHT),
 px(MAP_WIDTH,0)
];
function gpsToMap(lat,lng){
 const e=(lng-originLng)*longitudeScale-east[0],n=(lat-originLat)*metersPerDegree-north[0];
 const determinant=east[1]*north[2]-east[2]*north[1];
 const x=(e*north[2]-east[2]*n)/determinant,y=(east[1]*n-e*north[1])/determinant;
 return px(x,y);
}
const ALIASES={
 'info-tech':['IT Building','ITE Building','ICT Building','Information Technology'],
 'bitm-lab':['BITM Laboratory','Business Technology Laboratory'],
 'bitm-shop':['BITM Store','BITM Workshop'],
 'engrg':['ENGRO','ENGR','Engineering Building'],
 'iett':['IETT','Industrial Engineering Building','Industrial Technology'],
 'iett-2':['IETT South','IETT Annex'],
 'grad':['Graduate School','Graduate Studies'],
 'acad5':['Five Storey Academic Building','5th Storey'],
 'hrm':['Hotel and Restaurant Management','HRM'],
 'eccd':['Early Childhood Care and Development','ECCD'],
 'rde':['Research Development and Extension','RDE'],
 'icrm':['ICRM','Institute of Criminal Justice Research'],
 'clinic':['Health Center','Medical Clinic','Infirmary'],
 'library-1':['Library','Main Library'],
 'library-2':['Library Annex','Second Library'],
 'food-court':['Food Court','Eating Area'],
 'canteen':['Canteen','Cafeteria'],
 'student-center':['Student Center','Student Services'],
 'gate-g1':['North Gate','Gate 1'],
 'gate-g2':['Middle Gate','Gate 2'],
 'gate-g3':['South Gate','Gate 3']
};
// Approximate walkable paths traced from the campus plan (1372 x 870 pixels).
const PATHS=[
 [[145,170],[145,300],[145,420],[145,520],[250,520],[300,560],[360,620],[430,690],[500,760],[560,800],[620,800],[700,780],[760,730],[790,680],[800,620],[800,520],[800,400],[800,330],[800,200],[800,120],[780,70],[650,70],[500,70],[350,70],[250,70],[180,110],[145,170]],
 [[800,200],[900,200],[980,200],[1050,200],[1130,200],[1130,280],[1230,280],[1310,280],[1310,400],[1310,520],[1310,620],[1310,700],[1310,820]],
 [[800,330],[900,330],[1000,330],[1000,400],[1110,400],[1220,400],[1310,400]],
 [[800,520],[900,520],[1000,520],[1100,520],[1210,520],[1310,520]],
 [[800,620],[900,620],[1000,620],[1100,620],[1100,700],[1220,700],[1310,700]],
 [[620,800],[620,840],[688,840],[688,860]],
 [[620,840],[800,840],[808,840],[808,860]],
 [[800,620],[800,740],[800,820],[808,820]],
 [[800,820],[1000,820],[1100,820],[1237,820],[1237,860],[1310,860],[1310,820]],
 [[1100,700],[1100,820]]
];
window.CAMPUS={bounds,plan:{width:MAP_WIDTH,height:MAP_HEIGHT,metersPerPixel,gpsToMap},buildings:rawLocations.map(({id,name,label,x,y,p})=>{const [lat,lng]=px(x,y);
 return{id,name,label,lat,lng,folder:p?'places':'buildings',
 aliases:[...(ALIASES[id]||[]),name.toLowerCase().replace(/ bldg| building/,'')],
 desc:label+' · DOrSU Main Campus'}}),paths:PATHS};
