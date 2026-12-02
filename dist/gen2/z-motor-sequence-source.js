export const GEN2_Z_SEQUENCE={
 manualID:2454,guideID:1117431,url:'https://help.prusa3d.com/guide/2-base-assembly_1117431',
 steps:{insert:1118596,rear:1118674,right:1118718,left:1118780},
 rear:{packet:[367,363,354,356,358,360],baseScrews:[330,332,334,336],centre:[-5.40000014,132.599993],benchOffset:[0,320,0]},
 right:{packet:[366,362,346,348,350,352],baseScrews:[322,324,326,328],rodMount:368,trialRod:369,centre:[159.500003,-178.900005],rodCentre:[184.499994,-177.399995],benchOffset:[320,0,0]},
 left:{packet:[311,309,338,340,342,344],baseScrews:[314,316,318,320],rodMount:312,trialRod:313,centre:[-159.500003,-178.900005],rodCentre:[-184.499994,-177.399995],benchOffset:[-320,0,0]},
 tool:{component:'gen2ZRodWrench',rightCentre:[184.499994,-177.399995,1],thicknessMM:1.2,jawsMM:[13.2,16.2],nominalAFMM:[13,16],
 qualification:'Independently authored complete stamped-spanner reference. Jaw nominal13/16 follows the official tool name;0.2mm jaw allowance,1.2mm thickness, overall profile and length are authored/photo-derived, not OEM measurements. Actual native rod-mount flats measure13.000000268mm atZ1mm. No OEM force, torque or tool-fit certificate.'},
 placementQualification:'Authored side-bench waypoints320mm outside the panel, lower360mm before axial threading. benchLift400mm is display staging, not an OEM dimension. All native rod/part faces, lengths and screw gauges remain unchanged.',
 sourceOrder:'In1118596 flip panel, insert rear ZR7, inspect outward cable, then insert front-left7 and front-right7 separately under1118650. All3byEND2.7 is required. Only base fixing is deferred to2.8/2.9/2.10.'
};
export const GEN2_Z_SEQUENCE_LABELS={
 '底板を裏返す':['Turn over the bottom panel','Otočte spodní panel','Bodenblech umdrehen'],
 '後部ZRの一式だけを持ち、ねじ軸を後部の穴へ通す':['Insert only the rear ZR assembly through the rear hole','Prostrčte zadním otvorem pouze zadní sestavu ZR','Nur die hintere ZR-Baugruppe durch die hintere Bohrung führen'],
 '後部ZRのケーブルが外側を向くことを確かめる':['Check that the rear ZR cable points outwards','Ověřte, že kabel zadního motoru ZR směřuje ven','Prüfen, dass das hintere ZR-Kabel nach außen zeigt'],
 '左前の一式を持ち、ねじ軸を左前の穴へ通す':['Insert the front-left assembly through its hole','Prostrčte přední levou sestavu příslušným otvorem','Vordere linke Baugruppe durch ihre Bohrung führen'],
 '右前の一式を持ち、ねじ軸を右前の穴へ通す':['Insert the front-right assembly through its hole','Prostrčte přední pravou sestavu příslušným otvorem','Vordere rechte Baugruppe durch ihre Bohrung führen'],
 '前2台のケーブルを後部モーター側へ向ける':['Point both front motor cables towards the rear motor','Nasměrujte oba přední kabely k zadnímu motoru','Beide vorderen Motorkabel zum hinteren Motor ausrichten'],
 'Z-rod-mountの内側に異物やバリがないか確かめる':['Check inside the Z-rod-mount for debris or burrs','Zkontrolujte vnitřek dílu Z-rod-mount, zda neobsahuje nečistoty nebo otřepy','Z-rod-mount innen auf Fremdkörper und Grate prüfen'],
 '細いスムーズロッドを差して通りを確かめる':['Test the bore with the thinner smooth rod','Vyzkoušejte průchod tenčí hladkou tyčí','Bohrung mit der dünneren glatten Stange prüfen'],
 '確認用ロッドを抜いて戻す':['Remove and set aside the test rod','Vytáhněte zkušební tyč a odložte ji','Prüfstange herausziehen und zurücklegen'],
 'Z-rod-mountを開口部へ差し込む':['Insert the Z-rod-mount into the opening','Vložte Z-rod-mount do otvoru','Z-rod-mount in die Öffnung einsetzen'],
 'レンチの13mm側をZ-rod-mountに掛ける':['Engage the 13 mm end of the wrench with the Z-rod-mount','Nasaďte 13mm konec klíče na Z-rod-mount','13-mm-Seite des Schlüssels am Z-rod-mount ansetzen'],
 'レンチでZ-rod-mountを90°回し、ロックする':['Turn the Z-rod-mount 90° with the wrench to lock it','Otočte Z-rod-mount klíčem o 90° a zajistěte jej','Z-rod-mount mit dem Schlüssel um 90° drehen und verriegeln'],
 'ロック後にレンチを外す':['Remove the wrench after locking','Po zajištění sejměte klíč','Schlüssel nach dem Verriegeln abnehmen'],
 '前モーターのケーブルが後方を向いたままか確かめる':['Check that the front motor cable still points rearwards','Ověřte, že kabel předního motoru stále směřuje dozadu','Prüfen, dass das vordere Motorkabel weiterhin nach hinten zeigt'],
 '固定した一式を脇へ置く':['Set the secured assembly aside','Odložte zajištěnou sestavu','Befestigte Baugruppe beiseitelegen']
};
for(const [key,en,cs,de]of [['後部','rear','zadního','hinten'],['右前','front-right','předního pravého','vorne rechts'],['左前','front-left','předního levého','vorne links']])for(let i=1;i<=4;i++)GEN2_Z_SEQUENCE_LABELS[key+'のM3×8固定ねじを1本ずつ締める：'+i]=[`Tighten ${en} M3x8 fixing screw ${i} of 4`,`Utáhněte ${i}. ze 4 upevňovacích šroubů M3x8 ${cs} motoru`,`M3x8-Befestigungsschraube ${i} von 4 ${de} anziehen`];

GEN2_Z_SEQUENCE_LABELS['後部ZRを先に通し、前2台も1台ずつ通します。固定ねじは次の手順から入れます。']=['Insert rear ZR first, then the two front motors individually. Add the base screws in the following steps.','Nejprve prostrčte zadní ZR, potom oba přední motory jednotlivě. Upevňovací šrouby vložte v následujících krocích.','Zuerst den hinteren ZR, dann die beiden vorderen Motoren einzeln durchführen. Die Befestigungsschrauben folgen in den nächsten Schritten.'];
GEN2_Z_SEQUENCE_LABELS['前側のZモーター2台も、1台ずつねじ軸を底板に通します。']=['Pass each of the two front Z-motor threaded rods through the bottom panel.','Závitové tyče obou předních motorů osy Z prostrčte postupně spodním panelem.','Gewindestangen der beiden vorderen Z-Motoren nacheinander durch das Bodenblech führen.'];
GEN2_Z_SEQUENCE_LABELS['13–16mmレンチ']=['13–16 mm wrench','Klíč 13–16 mm','13–16-mm-Schlüssel'];
