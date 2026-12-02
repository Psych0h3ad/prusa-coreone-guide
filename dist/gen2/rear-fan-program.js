// Manual 2454. Dimensions are in the native printer frame (mm).
const axes=[[138,-57.4994,361.746],[140,-7.4994,411.746],[142,6.5006,411.746],[144,56.5006,361.746]];
const screwLabels=["M3×30ねじを締める（1本目）", "M3×30ねじを締める（2本目）", "M3×30ねじを締める（3本目）", "4本目のM3×30ねじを締め、格子にゆがみがないか確認する"];
export function rearFanProgram(primary,source,primitive){
 const id=primary.officialId;
 const bind=(lineIDs,actor)=>({...actor,officialLine:lineIDs[0],gen2Source:{manualID:2454,guideID:source.guideID,stepID:id,lineIDs,photoIDs:source.photoIDs,binding:'authored-source-program'}});
 if(id===1121020)return {...primitive,seed:[71],focus:[71],pose:'back-inner',viewBounds:[-76,108,326,77,217,428],
  actors:[
   bind([1121034,1121042,1121050],{flex:['thermistorWire'],to:1,axis:[0,-1,0],label:'中央の3つの穴にリード線を通し、温度センサーの先端全体を外に出す'}),
   bind([1136692,1121082],{flex:['thermistor'],to:1,axis:[0,1,0],label:'ネックの2穴に結束バンドを通す'}),
   bind([1121058,1121066],{flex:['thermistor'],to:4,axis:[0,1,0],label:'ロック部を内側に置き、リード線を軽く固定する'})
  ],note:'サーミスター先端を外側に出し、ネックの内側でケーブルを軽く保持します。'};
 return {...primitive,focus:[71,70,72],viewBounds:[-83,122,335,81,215,431],actors:[
   bind([1121154,1121162,1121170],{refs:[71,'thermistorWire','thermistor'],label:'温度センサーを上に向け、リード線をカバーの細い部分の下に通す',axis:[0,-1,0],waypoints:[[0,-48,0],[0,-6,0],[0,0,0]],exactWaypoints:true}),
   ...axes.map(([cad,x,z],i)=>bind([1121178,1121186],{refs:[cad],label:screwLabels[i],axis:[0,-1,0],
    waypoints:[[0,-39,0],[0,-3.2,0],[0,0,0]],exactWaypoints:true,spin:2304,threadPitchMM:.5,threadStartMM:3.2,
    // The formed bore lip is at Y=205.10. Pre-clock the free screw so the last
    // fraction of a turn ends at the original CAD orientation without a snap.
    posePath:[{offset:[0,-39,0],rotation:[0,-2304,0]},{offset:[0,-3.2,0],rotation:[0,-2304,0]},
     {offset:[0,0,0],rotation:[0,0,0]}],poseTiming:[.45,.55],motionPivot:[x,178.29973,z],
    threadPivot:[x,178.29973,z],anchors:[[x,178.29973,z]]}))
  ],note:'カバーとファンと背面板のねじ穴を合わせます。格子が変形しないよう、M3×30ねじを1本ずつ締めます。'};
}
