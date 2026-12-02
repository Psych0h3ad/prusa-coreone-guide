import {LINEAR_RAIL_LABELS} from '../linear-rail-labels.js';
export const railLabels={
  ...LINEAR_RAIL_LABELS,
  'キャリッジの位置を確認し、中央からずれていたら中央へ動かす':['Check the carriage position and move it to the centre if needed.','Zkontrolujte polohu vozíku a v případě potřeby ho posuňte doprostřed.','Prüfen Sie die Position des Schlittens und schieben Sie ihn bei Bedarf in die Mitte.'],
  'プリンターの正面から見て、左端から右端の順に6本のM3×6を本締めします。ねじを締める間はレールを下へ押さえてください。':['Face the front of the printer. Press down on the rail and tighten the six M3×6 screws from left to right.','Postavte se před tiskárnu. Tlačte kolejnici dolů a dotáhněte šest šroubů M3×6 postupně zleva doprava.','Blicken Sie von vorn auf den Drucker. Drücken Sie die Schiene nach unten und ziehen Sie die sechs Schrauben M3×6 von links nach rechts fest.'],
  '左のホルダーをY軸の中央まで滑らせる':['Slide the left holder to the middle of the Y-axis','Posuňte levý držák doprostřed osy Y','Linken Halter zur Mitte der Y-Achse schieben'],
  '右のホルダーをY軸の中央まで滑らせる':['Slide the right holder to the middle of the Y-axis','Posuňte pravý držák doprostřed osy Y','Rechten Halter zur Mitte der Y-Achse schieben'],
  'レール一式を手前から左右のホルダーに合わせる':['Bring the rail assembly up to both holders from the front','Přiložte sestavu kolejnice zepředu k oběma držákům','Schienenbaugruppe von vorn an beide Halter anlegen']
};
for(let i=1;i<=6;i++) railLabels['左から'+i+'本目のM3×6を本締めする']=[
  'Tighten M3×6 screw '+i+' from the left',
  'Dotáhněte '+i+'. šroub M3×6 zleva',
  i+'. Schraube M3×6 von links festziehen'
];

