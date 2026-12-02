const places=[
 ['前中央','front centre','uprostřed vpředu','vorne mittig'],
 ['左前','front left','vlevo vpředu','vorne links'],
 ['左中央','left centre','uprostřed vlevo','links mittig'],
 ['左後ろ','rear left','vlevo vzadu','hinten links'],
 ['後ろ中央','rear centre','uprostřed vzadu','hinten mittig'],
 ['右後ろ','rear right','vpravo vzadu','hinten rechts'],
 ['右中央','right centre','uprostřed vpravo','rechts mittig'],
 ['右前','front right','vpravo vpředu','vorne rechts']
];
export const jigText={
 name:['拡張ジョイント位置合わせ治具','Expansion joint aligner','Přípravek pro vyrovnání dilatačních spojek','Ausrichthilfe für Dehnungselemente'],
 prepare:['黒い位置合わせ治具を手に取る','Pick up the black aligner','Vezměte černý přípravek','Die schwarze Ausrichthilfe aufnehmen'],
 orient:['立ち上がりを上にして、前中央へ治具を運ぶ','Bring the aligner to the front centre with its stop upright','Přesuňte přípravek doprostřed přední strany, dorazem nahoru','Die Ausrichthilfe mit dem Anschlag nach oben zur vorderen Mitte führen'],
 straight:['直線側のフォークをジョイントに差し込む','Slide the straight fork around the joint','Nasuňte přímou vidlici na spojku','Die gerade Gabel auf das Dehnungselement schieben'],
 angled:['斜め側のフォークをジョイントに差し込む','Slide the angled fork around the joint','Nasuňte šikmou vidlici na spojku','Die schräge Gabel auf das Dehnungselement schieben'],
 sweep:['ジョイントを治具で回して面取りの向きに合わせる','Turn the joint with the fork to follow the chamfer','Pomocí vidlice natočte spojku podle zkosené hrany','Das Dehnungselement mit der Gabel an der abgeschrägten Kante ausrichten'],
 stop:['治具の当て面をヒートベッドの縁に押し当てる','Press the stop against the heatbed edge','Přitlačte doraz k hraně vyhřívané podložky','Den Anschlag an die Heizbettkante drücken'],
 light:['治具を押さえたまま、ねじを軽く締める','Hold the aligner against the edge and lightly tighten the screw','Držte přípravek u hrany a šroub lehce utáhněte','Die Ausrichthilfe an der Kante halten und die Schraube leicht anziehen'],
 out:['フォークをまっすぐ抜いてから治具を持ち上げる','Slide the fork clear before lifting it','Vysuňte vidlici ze spojky a pak přípravek zvedněte','Die Gabel herausziehen und erst dann anheben'],
 finish:['治具を外して作業台に戻す','Withdraw the aligner and set it aside','Vysuňte přípravek a odložte jej','Die Ausrichthilfe herausziehen und ablegen']
};
for(const [i,[ja,en,cs,de]] of places.entries()){
 jigText['start'+i]=[ja+'のM3×4cTを1回転だけ入れる','Start the '+en+' M3×4cT by one turn','Zašroubujte M3×4cT '+cs+' o jednu otáčku','Die M3×4cT '+de+' genau eine Umdrehung eindrehen'];
 jigText['move'+i]=[ja+'のジョイントへ治具を移す','Move the aligner to the '+en+' joint','Přesuňte přípravek ke spojce '+cs,'Die Ausrichthilfe zum Dehnungselement '+de+' führen'];
}
export const jigTranslations=Object.fromEntries(Object.values(jigText).map(([ja,...rest])=>[ja,rest]));
