// SPDX-License-Identifier: MIT
// Each flex actor drives the parent's full cable, terminal and latched housing.
const stepID = 1130623;
const lineIDs = [1130637, 1130645];

export const connectionLabels = {
  1130637: {
    ja: 'ヒートシンクのサーミスターをメインケーブルの上のJ12に差し込む',
    en: 'Plug the heatsink thermistor into J12 above the main cable',
    cs: 'Zapojte termistor chladiče do J12 nad hlavním kabelem',
    de: 'Stecke den Kühlkörperthermistor in J12 oberhalb des Hauptkabels'
  },
  1130645: {
    ja: 'ホットエンドファンをLoveBoard左列の一番下のJ6に差し込む',
    en: 'Plug the hotend fan into J6 at the bottom of the left column',
    cs: 'Zapojte ventilátor hotendu do J6 dole v levém sloupci desky LoveBoard',
    de: 'Stecke den Hotend-Lüfter in J6 ganz unten in der linken Reihe des LoveBoards'
  }
};

export function kitHeatsinkConnectionProgram(primary, primitive) {
  const source = primary.gen2Source;
  if (primary.officialId !== stepID || source?.stepID !== stepID ||
      source.manualID !== 2454 || source.guideID !== 1117463 ||
      source.lineIDs?.length !== 2 || !lineIDs.every((line,i)=>source.lineIDs[i] === line))
    throw Error('Expected the two kit 6.50 source lines in order');
  if (primitive?.workspace !== 'printer' || primitive.chapter !== 6 || primitive.step !== 49)
    throw Error('Expected the pinned printer workspace and head context');

  const connections = [
    {id:'lbNtcLead', line:1130637, socket:'J12'},
    {id:'serviceHotendFanLead', line:1130645, socket:'J6'}
  ];
  return {
    ...primitive, gen2PhysicalDispatch:'none', camera:'service-fan-connect',
    solidRefs:['loveBoard','loveMainPlug',...connections.map(c=>c.id)],
    actors:connections.map(({id,line,socket})=>({
      flex:[id], to:1, reuse:true, showBefore:true,
      label:connectionLabels[line].ja, officialLine:line,
      gen2Source:{manualID:2454,guideID:1117463,stepID,lineIDs:[line]},
      socket, connectorDirectionCAD:[-.32,-1,.16], connectorPadding:5, connectorMinDistance:55
    }))
  };
}
