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
// Walkable paths traced from the user's yellow-marked campus plan (1372 x 870 pixels).
const PATHS=[
 [[90.5,43.4],[127.9,44.6],[189.4,57.8],[218.4,71.1],[229.3,90.4]],
 [[229.3,90.4],[307.7,73.5],[667.3,72.3],[697.5,78.3],[786.8,78.3],[800,85.6],[807.3,100],[813.3,192.8]],
 [[807.3,100],[947,100]],
 [[229.3,90.4],[226.9,103.6],[210,128.9],[170.1,160.3],[165.3,178.3],[148.4,194],[141.2,213.3],[137.6,262.7],[142.4,307.3],[130.3,335],[140,371.1],[140,395.2],[129.1,465.1]],
 [[1034.1,113.3],[1039,132.5]],
 [[1039,132.5],[1095.7,132.5],[1110.1,89.2],[1139.1,77.1],[1268.2,75.9],[1309.3,97.6],[1320.1,112.1],[1331,160.3],[1327.4,236.2],[1332.2,260.3],[1332.2,335],[1323.7,351.9],[1321.3,380.8]],
 [[1039,132.5],[1039,192.8]],
 [[813.3,192.8],[984.7,197.6]],
 [[813.3,192.8],[807.3,212.1],[807.3,459.1],[812.1,479.6]],
 [[1039,192.8],[1135.5,196.4],[1150,203.6],[1154.8,404.9]],
 [[1039,192.8],[984.7,197.6]],
 [[984.7,197.6],[983.4,288],[975,357.9],[982.2,400.1],[983.4,471.1]],
 [[622.6,210.9],[579.2,292.8],[544.2,332.6],[510.4,392.8],[451.3,410.9],[365.6,447],[342.7,467.5],[325.8,508.5],[323.4,529]],
 [[1321.3,380.8],[1333.4,425.4],[1333.4,501.3],[1324.9,570]],
 [[1321.3,380.8],[1306.8,384.4],[1276.7,406.1],[1248.9,410.9]],
 [[1154.8,404.9],[1248.9,410.9]],
 [[1154.8,404.9],[1146.4,461.5],[1146.4,526.6]],
 [[1248.9,410.9],[1241.7,455.5],[1247.7,492.8],[1247.7,568.8]],
 [[129.1,465.1],[132.7,507.3],[140,524.2],[323.4,529]],
 [[129.1,465.1],[86.9,466.3],[70,471.1],[66.4,479.6],[66.4,550.7],[45.9,633.8],[57.9,780.8],[91.7,800.1],[135.1,809.8],[334.3,809.8],[411.5,792.9],[446.5,791.7]],
 [[983.4,471.1],[988.3,529]],
 [[983.4,471.1],[941.2,478.4],[812.1,479.6]],
 [[812.1,479.6],[813.3,578.4]],
 [[1146.4,526.6],[1150,561.5]],
 [[1146.4,526.6],[1073.9,530.2]],
 [[323.4,529],[347.5,536.2],[399.4,577.2],[454.9,650.7],[491.1,682],[494.7,704.9]],
 [[988.3,529],[1036.5,530.2]],
 [[988.3,529],[985.9,570]],
 [[1036.5,530.2],[1073.9,530.2]],
 [[1036.5,530.2],[1039,570]],
 [[1073.9,530.2],[1072.7,570]],
 [[1150,561.5],[1123.4,563.9],[1118.6,570]],
 [[1150,561.5],[1247.7,568.8]],
 [[1150,561.5],[1151.2,588]],
 [[1247.7,568.8],[1324.9,570]],
 [[985.9,570],[1039,570]],
 [[985.9,570],[813.3,578.4]],
 [[1039,570],[1046,570],[1072.7,570]],
 [[1072.7,570],[1118.6,570]],
 [[1118.6,570],[1124.6,583.2],[1151.2,588]],
 [[1324.9,570],[1328.6,625.4],[1321.3,661.5],[1326.1,686.8],[1326.1,832.6],[1315.3,838.7],[1244.1,847.1]],
 [[813.3,578.4],[812.1,659.1]],
 [[1151.2,588],[1154.8,655.5]],
 [[1154.8,655.5],[1197,660.3]],
 [[1154.8,655.5],[1148.8,755.5],[1041.4,753.1],[1036.5,759.1]],
 [[812.1,659.1],[808.5,739.9]],
 [[812.1,659.1],[777.1,670],[751.8,671.2],[679.4,655.5],[628.7,654.3],[600.9,660.3],[585.2,674.8],[557.5,688],[552.7,698.9]],
 [[552.7,698.9],[599.7,759.1],[623.9,773.6],[625.1,783.2]],
 [[552.7,698.9],[524.9,715.8]],
 [[494.7,704.9],[524.9,715.8]],
 [[494.7,704.9],[485.1,729],[453.7,743.5],[445.3,770],[446.5,791.7]],
 [[524.9,715.8],[528.5,731.4],[555.1,774.8],[600.9,804.9]],
 [[808.5,739.9],[895.4,743.5],[960.5,765.2],[986,763],[1036.5,759.1]],
 [[808.5,739.9],[808.5,777.2]],
 [[1036.5,759.1],[1055.8,780.8],[1058.3,812.2]],
 [[808.5,777.2],[824.2,782],[842.3,817],[844.7,832.6]],
 [[808.5,777.2],[795.2,784.4],[780.7,819.4],[766.2,837.5]],
 [[625.1,783.2],[652.8,784.4],[670.9,791.7],[679.4,821.8],[678.2,841.1]],
 [[625.1,783.2],[600.9,804.9]],
 [[446.5,791.7],[451.3,800.1]],
 [[600.9,804.9],[604.5,824.2],[615.4,833.9],[678.2,841.1]],
 [[1058.3,812.2],[1137.9,818.2],[1145.1,824.2]],
 [[1058.3,812.2],[1058.3,845.9]],
 [[1145.1,824.2],[1151.2,818.2],[1175.3,813.4],[1230.8,815.8],[1241.7,823],[1244.1,847.1]],
 [[1145.1,824.2],[1145.1,831.4]],
 [[1145.1,831.4],[1151.2,837.5],[1201.9,847.1],[1244.1,847.1]],
 [[1145.1,831.4],[1136.7,838.7],[1106.5,844.7],[1058.3,845.9]],
 [[844.7,832.6],[883.3,842.3],[1058.3,845.9]],
 [[844.7,832.6],[802.4,843.5],[772.3,843.5],[766.2,837.5]],
 [[766.2,837.5],[678.2,841.1]]
];
const ROUTE_ACCESS_PIXELS={
 'acad5':[[947,100]],
 'library-1':[[1046,570],[986,763]],
 'library-2':[[812.1,659.1]]
};
window.CAMPUS={bounds,plan:{width:MAP_WIDTH,height:MAP_HEIGHT,metersPerPixel,gpsToMap},buildings:rawLocations.map(({id,name,label,x,y,p})=>{const [lat,lng]=px(x,y);
 const routeAccess=ROUTE_ACCESS_PIXELS[id];
 return{id,name,label,lat,lng,routeAccess:routeAccess?routeAccess.map(([x,y])=>px(x,y)):null,folder:p?'places':'buildings',
 aliases:[...(ALIASES[id]||[]),name.toLowerCase().replace(/ bldg| building/,'')],
 desc:label+' · DOrSU Main Campus'}}),paths:PATHS};
