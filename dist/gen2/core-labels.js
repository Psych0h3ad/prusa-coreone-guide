const positions=Object.freeze({frontLeft:'左前',frontMiddle:'前中央',frontRight:'右前',left:'左側',right:'右側',rearLeft:'左後',rearMiddle:'後中央',rearRight:'右後'});
export function gen2JointLabel(key){const label=positions[key];if(!label)throw Error('Unknown Gen2 joint position key');return label;}
export function gen2CoreLabel(id){
 if(id==='gen2OffsetToolX')return 'プーリー位置決め工具（X側）';
 if(id==='gen2OffsetToolY')return 'プーリー位置決め工具（Y側）';
 const drive=/^gen2Drive([XY])(Grub([12]))?$/.exec(id);if(drive)return drive[2]?`${drive[1]}軸プーリーの止めねじ（${drive[3]}本目）`:`${drive[1]}軸プーリー T21-1.5GT`;
 if(id==='gen2CentreSpacer')return '中央スペーサー（10 mm）';
 if(id==='gen2CentreScrew')return '中央ねじ（M3x14bT）';
 const joint=/^gen2Joint(frontLeft|frontMiddle|frontRight|rearLeft|rearMiddle|rearRight|left|right)(WasherLower|WasherUpper|Shoulder)?$/.exec(id);
 if(joint){const part={WasherLower:'PTFEワッシャー（下）',WasherUpper:'PTFEワッシャー（上）',Shoulder:'肩付きねじ'};return gen2JointLabel(joint[1])+'の'+(part[joint[2]]||'拡張ジョイント');}
 throw Error('Unknown Gen2 core component key');
}
