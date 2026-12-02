import {wiperText} from './wiper-labels.js';
export const labels={...wiperText,
 nutPrep:['取付用ナットを用意する（準備表はM3n、取付はM3nN）','Set out the nut (listed as M3n; the mounting step specifies M3nN)','Připravte matici (v seznamu M3n, při montáži M3nN)','Die Mutter bereitlegen (Stückliste M3n, Montageschritt M3nN)'],
 offer:['キャリッジの下でM3×10とレンチを穴に合わせる','Align the M3×10 and key beneath the carriage hole','Pod otvorem vozíku vyrovnejte šroub M3×10 a imbus','Die M3×10 und den Schlüssel unter der Schlittenbohrung ausrichten'],
 recovered:['4.4で外したジョイントを1個用意する','Set out one joint removed in 4.4','Připravte jednu spojku demontovanou v kroku 4.4','Ein in Schritt 4.4 ausgebautes Dehnungselement bereitlegen'],
 snug:['少しずつ締める。抵抗が増したら少し戻す','Tighten gradually. Back off slightly if resistance increases','Dotahujte postupně. Pokud odpor vzroste, šroub trochu povolte','Schrittweise anziehen. Steigt der Widerstand, die Schraube etwas zurückdrehen'],
 approach:['ワイパーをZキャリッジの右前へ運ぶ','Bring the wiper to the front right of the Z-carriage','Přiložte stěrku k pravému přednímu rohu vozíku Z','Den Wischer zur rechten vorderen Ecke des Z-Schlittens führen'],
 hook:['下側の爪をキャリッジ前縁の裏に掛ける','Engage the lower tab behind the front lip of the carriage','Zasuňte spodní jazýček za přední lem vozíku','Die untere Lasche hinter die Vorderkante des Schlittens schieben'],
};
export const upgradeWiperTranslations=Object.fromEntries(Object.values(labels).map(([ja,...rest])=>[ja,rest]));
