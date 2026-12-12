// SPDX-License-Identifier: MIT
import {SOCKETS,boardPoint} from '../loveboard-layout.js';

function check(primary,line,label,refs,bounds,view){
  const source=primary.gen2Source;
  if(source?.manualID!==2454||source.guideID!==1117463||!source.lineIDs.includes(line))
    throw Error('Missing Nextruder inspection line '+line);
  const [x,y,z,right,front,top]=bounds;
  return {
    refs,label,officialLine:line,gen2Source:{...source,lineIDs:[line],binding:'exact-line'},
    inspection:true,handling:true,showBefore:true,reuse:true,axis:[0,0,1],distance:0,
    attentionBounds:bounds,calloutAvoidBounds:bounds,anchors:[[(x+right)/2,(y+front)/2,(z+top)/2]],
    focusMotion:true,focusMinDistance:55,focusPadding:1,focusBounds:view,
    cameraDirectionCAD:[0,-1,.1]
  };
}

// The bench poses are local to the parts check. Each actor uses the original
// instance, so the left and right fixings return to their mounts on the printer.
export function kitCoverInventory(primary,primitive){
  const pair=(refs,pivot,turn,target)=>({
    refs,pivot,rotation:[0,0,turn],offset:target.map((x,i)=>x-pivot[i])
  });
  const covers=[-62,-17,-76,68,16,78],screws=[-38,-8,-72,44,8,-39];
  const parts=[
    [1130779,'右カバー　上に伸びるレバーが目印',['ventLever'],[4,-4,-46,60,4,70],covers],
    [1130771,'左カバー　下側にツメがあります',[858],[-57,-16,-32,-8,16,31],covers],
    [1130787,'左用　M3×10を1本',[879],[-29,-4,-61,-10,4,-51],screws],
    [1130795,'右用　M3×6を2本',[870,872],[10,-4,-69,26,4,-47],screws]
  ];
  return {...primitive,workspace:'head-parts',focus:[],photoCheck:null,note:'',
    guidedInspection:true,viewBounds:covers,viewMinDistance:90,
    workpiecePoses:[
      pair(['ventLever'],[31.81,-36.55,419.95],-90,[32,0,12]),
      pair([858],[-20.545,-31.675,391.39],90,[-32,0,0]),
      pair([879],[-21.14,-19.9,412.15],0,[-20,0,-56]),
      pair([870],[29.96,-15.545,395.2],180,[18,0,-52]),
      pair([872],[29.96,-15.545,370.2],180,[18,0,-64])
    ],
    actors:parts.map(args=>check(primary,...args))};
}

// Follow the populated side of the LoveBoard. Each individual check belongs
// to the same instruction to verify all plugs before closing the covers.
const ports=[
  ['P1','ヒーター'],['J4','Eモーター'],
  ['J1','ホットエンドのサーミスター'],['J12','ヒートシンクのサーミスター'],
  ['J5','プリントファン'],['J6','ホットエンドファン'],
  ['J13','メインケーブル'],['J14','ロードセル'],['J2','フィラメントセンサー']
];
export function kitBoardCheck(primary,primitive){
  const view=[-36,-41,368,42,-24,423];
  const actors=ports.map(([id,name])=>{
    const {rect:[left,top,right,bottom],pins}=SOCKETS[id];
    const [x,,z]=boardPoint(left,bottom),[x1,,z1]=boardPoint(right,top);
    const bounds=[x-.9,-38,z-.9,x1+.9,-25,z1+.9];
    return {...check(primary,1130814,id+'　'+name+'（'+pins+'極）',['loveBoard'],bounds,view),
      checkSocket:id,cameraDirectionCAD:[0,-1,.075]};
  });
  actors.push({...check(primary,1130830,'カバーに線を挟まないよう、束を基板側へ寄せる',
    ['loveBoard'],[-35,-50,367,-15,-30,414],[-44,-56,360,3,-19,424]),
    cameraDirectionCAD:[-1,-.72,.25]});
  return {...primitive,actors,guidedInspection:true,boardInspection:true,note:'',photoCheck:null,focus:[],
    viewBounds:view,viewMinDistance:85,contextOpacity:undefined,transparentRefs:[]};
}
