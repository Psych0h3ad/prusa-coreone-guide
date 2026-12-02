// Manual 2435, guide 1110672. Existing Plus and Gen2 leaf IDs have different owners.
export const sides={
 Y:{motor:567,old:[389,390,391],sign:1,remove:1113087,prepare:1113097,install:1113142,next:1113153,mount:1113207,
    loosen:1114246,withdraw:1114247,supply:1113109,flat:1114277,slide:1114278,gauge:1114279,first:1114280,second:1114281},
 X:{motor:387,old:[393,394,395],sign:-1,remove:1113260,prepare:1113280,install:1113272,next:1113291,mount:1115041,
    loosen:1114656,withdraw:1114657,supply:1114721,flat:1114787,slide:1114788,gauge:1114789,first:1114790,second:1114791}
};
export function parts(side){
 const s=sides[side],body='gen2Drive'+side;
 return {...s,side,body,newSet:[body,body+'Grub1',body+'Grub2'],tool:'gen2OffsetToolY',toolDatum:'gen2OffsetTool'+side};
}
export function pulleyProgram(id){
 const side=Object.keys(sides).find(k=>[sides[k].remove,sides[k].prepare,sides[k].install,sides[k].next,1113499].includes(id)&&(id!==1113499||k==='X'));
 if(!side)return null;
 const s=parts(side),x=side==='X'?-179.99865847:180.00135553,y=141.300003,z=side==='X'?349.60:353.10;
 const stage=id===s.remove?'remove':id===s.install?'install':id===1113499?'diagram':id===s.next?'handoff':'prepare';
 const desk='upgrade-drive-'+side;
 const actor=(phase,refs,label,lineID)=>({phase,refs,label,axis:[0,0,1],distance:0,reuse:true,handling:true,guideGhost:false,
   focusMotion:true,cameraDirectionCAD:[side==='X'?-.40:.40,-1,-.75],focusMinDistance:65,focusPadding:3,guideRadius:1.1,guideTube:.11,
   focusBounds:phase==='identify'?[x-(side==='X'?103:23),y-15,z-37,x+(side==='Y'?103:23),y+15,z+32]:
     phase==='withdraw'||phase==='flat'||phase==='slide'?[x-20,y-13,z-37,x+20,y+13,z+17]:
     [x-19,y-14,z-15,x+19,y+14,z+17],officialLine:lineID,gen2Source:{manualID:2435,guideID:1110672,stepID:id,lineIDs:[lineID]}});
 const actors=[];
 if(stage==='remove'){
   actors.push(actor('loosen1',[s.old[1]],'2 mm六角レンチで旧プーリーの止めねじを緩める',s.loosen),
     actor('turnOld',s.old,'旧プーリーを軸と一緒に回し、もう一方のねじを手前へ向ける',s.loosen),
     actor('loosen2',[s.old[2]],'2本目の止めねじを緩める',s.loosen),
     {...actor('withdraw',s.old,'旧プーリーを軸から抜き、取り分ける',s.withdraw),destination:'retired-'+side});
 }else if(stage==='install'){
   actors.push(actor('flat',[s.motor],'軸の平面を手前に向け、そこで止める',s.flat),
     actor('slide',s.newSet,side==='Y'?'止めねじ側をモーターに向け、新しいプーリーを通す':'止めねじ側を外に向け、新しいプーリーを通す',s.slide),
     actor('gauge',[s.tool],'位置決め工具の'+side+'側を差し込む',s.gauge),
     actor('seat',s.newSet,'プーリーを位置決め工具に当てる',s.first),
     actor('first',[s.newSet[1]],'軸の平面に当たる止めねじを締める',s.first),
     {...actor('clear',[s.tool],'位置決め工具を抜く',s.first),destination:'pulley-tool-storage'},
     actor('turn',s.newSet,'プーリーと軸を一緒に回す',s.second),
     actor('second',[s.newSet[2]],'もう一方の止めねじを締める',s.second));
 }else if(stage==='prepare'){
   actors.push(actor('identify',s.newSet,side==='Y'?'右用の新しいプーリーと位置決め工具を確認する':'左用の新しいプーリーと、右で使った位置決め工具を確認する',s.supply));
 }
 const note=stage==='remove'?(side==='Y'?'右モーターをフレームの縁に置いた状態から表示します。ケーブルの結束バンドはプーリーを抜いてから切ります。':'ケーブルを外向きにして結束バンドを切り、左モーターとホルダーを外します。図はモーターをフレームに置いた後の作業です。'):
   stage==='handoff'?'この図は前工程で組んだモーターの状態です。ベルトの取り回しは手順図で確認してください。':stage==='prepare'&&side==='Y'?'新しい1.5GTベルトも2本用意します。':stage==='diagram'?'上下のベルト経路を手順図で確認します。この工程では部品を動かしません。':'';
 const pending=stage==='remove'||stage==='handoff'||(stage==='prepare'&&side==='Y')?[{sourceStepID:id,action:note}]:[];
 return {workspace:desk,pose:'underside',seed:[s.motor,...(stage==='remove'?s.old:s.newSet),...(stage==='prepare'?[s.tool]:[])],
   actors,focus:[s.motor],gen2Pulley:{side,stage,note},contextFrom:[],chapter:3,step:0,viewMinDistance:52,
   viewBounds:stage==='diagram'?[x-103,y-15,z-37,x+23,y+15,z+32]:[x-22,y-16,z-17,x+22,y+16,z+32],pendingMechanicalActions:pending};
}
