"use strict";
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function dreadOffset(room,center,obsRadius,shipRadius,side){
 let x=room.x-center.x,z=room.z-center.z;
 const length=Math.hypot(x,z); if(length){x/=length;z/=length;}else{x=0;z=1;}
 const r=Math.max(0,obsRadius)+Math.max(0,shipRadius)+500;
 const v=.15,h=Math.sqrt(1-v*v), k=Math.SQRT1_2;
 return {x:center.x-room.x+r*h*k*(x+side*z),y:center.y-room.y+r*v,z:center.z-room.z+r*h*k*(z-side*x)};
}
function home(controller,room){
 if(controller&&(!controller.homePosition||distance(controller.homePosition,room)>1))controller.homePosition={...room};
}
function eligible(e,id,p,base,warping){
 if(!e||e.kind!=="ship"||e.nativeNpc||!e.session||Number(e.groupID)===29||Number(e.dungeonCurrentInstanceID)!==id)return false;
 if(warping(e)){
  const w=e.warpDestination?.requestedWarp||e.warpDestination||{};
  return Number(w.destinationStaticInstanceID)===id&&w.destinationDungeonRoomKey===p.roomKey;
 }
 const room=e.dungeonCurrentRoomKey;
 if(room!==p.roomKey&&room!==p.entryRoomKey)return false;
 const o=room===p.roomKey?p.roomOffset:{};
 return e.position&&distance(e.position,{x:base.x+(o?.x||0),y:base.y+(o?.y||0),z:base.z+(o?.z||0)})<=250000;
}
function hud(entries,b){
 const map=new Map(entries);
 map.delete(990096); map.delete(990097); map.delete(990101);
 const d=(b.mult-1)*100,a=b.app*100;
 [d,d,d,a,a,-a,0,0,b.count,100,100].forEach((v,i)=>{if(v)map.set(990090+i,[v,null]);});
 if(d)map.set(990101,[d,null]);
 return [...map].sort((a,b)=>a[0]-b[0]);
}
module.exports={dreadOffset,home,eligible,hud};
