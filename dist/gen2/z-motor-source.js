// Geometry stays in the existing complete native CAD. No new supplier model.
export const GEN2_Z_MOTOR_SOURCE={manualID:2454,guideID:1117431,stepID:1118534,
 url:'https://help.prusa3d.com/guide/2-base-assembly_1117431#1118534',
 webStep:6,lineIDs:[1118588,1118556,1118564,1118572,1118580],photoIDs:[1136746,1136745],
 lines:{rotate:1118588,mount:1118556,align:1118564,screw:1118572,repeat:1118580},
 quantities:{motors:3,mounts:3,mountScrews:12,formerPads:0},
 hardware:'Four complete native M3x8 socket screws per motor. The other twelve base-fixing M3x8 screws are a later source operation.',
 qualification:'Existing native motor, rod and both material leaves of each mount are retained whole. The three separate former pads are not selected. Native component identity is not proof of a new OEM revision or loaded fit.',
 shaft:{faces:225,stationaryFaces:3943,vertices:227,shoulderYMetres:Math.fround(.0215),
  motion:'Authored plus/minus quarter-turn check about the actual shaft axis, returning to its exact source rest. No thread travel, force or bearing model.'},
 groups:[
  {motor:311,mount:309,screws:[338,340,342,344],centreMM:[-159.500003,-178.900005]},
  {motor:366,mount:362,screws:[346,348,350,352],centreMM:[159.500003,-178.900005]},
  {motor:367,mount:363,screws:[354,356,358,360],centreMM:[-5.40000014,132.599993]}
 ]};

// Independently authored motion labels; the existing canonical guide bodies,
// photo captions and source bindings are not replaced.
export const GEN2_Z_MOTOR_LABELS={};
for(let i=1;i<=3;i++){
 const prefix=`${i}台目：`;
 GEN2_Z_MOTOR_LABELS[prefix+'ねじ軸を回して固着がないか確かめる']=[`Motor ${i}: turn the threaded rod to check that it moves freely`,`Motor ${i}: otočte závitovou tyčí a ověřte volný chod`,`Motor ${i}: Gewindestange drehen und auf freien Lauf prüfen`];
 GEN2_Z_MOTOR_LABELS[prefix+'突起を上に向けたマウントをねじ軸に通す']=[`Motor ${i}: slide the mount over the rod with its protrusions up`,`Motor ${i}: nasuňte držák na tyč výstupky nahoru`,`Motor ${i}: Halter mit den Vorsprüngen nach oben über die Stange führen`];
 GEN2_Z_MOTOR_LABELS[prefix+'マウントとモーターの4か所の穴を合わせる']=[`Motor ${i}: align the four mount and motor holes`,`Motor ${i}: srovnejte čtyři otvory držáku a motoru`,`Motor ${i}: die vier Bohrungen von Halter und Motor ausrichten`];
 for(let k=1;k<=4;k++)GEN2_Z_MOTOR_LABELS[prefix+`M3×8の${k}本目を締める`]=[`Motor ${i}: tighten M3x8 screw ${k} of 4`,`Motor ${i}: utáhněte ${k}. ze čtyř šroubů M3x8`,`Motor ${i}: M3x8-Schraube ${k} von 4 festziehen`];
}
