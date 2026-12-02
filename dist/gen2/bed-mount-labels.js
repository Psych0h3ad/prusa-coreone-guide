const labels = new Map();
function add(ja, en, cs, de) {
  labels.set(ja, {en, cs, de});
}

for (const [ja, en, cs, de] of [['左','left','levého','linken'], ['右','right','pravého','rechten']]) {
  add('入りにくい場合：'+ja+'マウントの切り欠きを少し広げる',
    'If the bearing is tight, ease the '+en+' mount open at the slit',
    'Pokud ložisko nejde zasunout, mírně rozevřete zářez '+cs+' držáku',
    'Falls das Lager klemmt, den Schlitz im '+de+' Halter leicht spreizen');
  add(ja+'マウントをベアリングへ下まで押し付ける',
    'Press the '+en+' mount fully onto the bearing',
    'Zatlačte ložisko až na doraz do '+cs+' držáku',
    'Den '+de+' Halter bis zum Anschlag auf das Lager drücken');
  add(ja+'マウントの切り欠きを戻し、溝に保持させる',
    'Release the '+en+' mount so it grips the bearing',
    'Uvolněte zářez '+cs+' držáku, aby ložisko zapadlo',
    'Den '+de+' Halter loslassen und das Lager einrasten lassen');
  add(ja+'マウントの六角穴へM3nを1個入れる',
    'Insert one M3n nut into the hex pocket in the '+en+' mount',
    'Vložte matici M3n do šestihranné kapsy '+cs+' držáku',
    'Eine M3n-Mutter in die Sechskanttasche im '+de+' Halter einsetzen');
  add(ja+'ベアリング：公式写真2枚目で、ボール列が2列下向きか確認する',
    'Check photo 2: two ball rows in the '+en+' bearing face the bottom of the mount',
    'Podle druhé fotografie natočte ložisko '+cs+' držáku dvěma řadami kuliček dolů',
    'Wie auf Foto 2 zwei Kugelreihen im '+de+' Halter zur Unterseite ausrichten');
  add(ja+'のM3×10を穴へ差し込む',
    'Insert the M3×10 screw into the '+en+' mount',
    'Vložte šroub M3×10 do '+cs+' držáku',
    'Die Schraube M3×10 in den '+de+' Halter stecken');
  add(ja+'のM3×10を時計回りに締めて固定する',
    'Tighten the M3×10 clockwise on the '+en+' mount',
    'Utáhněte šroub M3×10 '+cs+' držáku po směru hodinových ručiček',
    'Die Schraube M3×10 im '+de+' Halter im Uhrzeigersinn festziehen');
  add(ja+'ベアリング：上面がマウントとそろっているか確認する',
    'Check that the '+en+' bearing sits flush with the top of the mount',
    'Zkontrolujte, že horní čelo ložiska lícuje s horní hranou '+cs+' držáku',
    'Prüfen, ob das Lager bündig mit der Oberseite des '+de+' Halters abschließt');
  for (let n=1; n<=4; n++) add(ja+'マウントのM3nN '+n+'/4を奥まで入れる',
    'Press M3nN nut '+n+' of 4 fully into the '+en+' mount',
    'Zatlačte '+n+'. ze 4 matic M3nN až na doraz do '+cs+' držáku',
    'M3nN-Mutter '+n+' von 4 ganz in den '+de+' Halter drücken');
}
for (let n=1; n<=2; n++) add('後部スペーサーへM3nN '+n+'/2を奥まで入れる',
  'Press M3nN nut '+n+' of 2 fully into the rear spacer',
  'Zatlačte '+n+'. ze 2 matic M3nN až na doraz do zadní rozpěrky',
  'M3nN-Mutter '+n+' von 2 bis zum Anschlag in den hinteren Abstandshalter drücken');
add('ベアリングを奥まで押し込みます。入りにくい場合は、マイナスドライバーで切り欠きを少し広げてください。',
  'Seat each bearing fully. If necessary, ease the slit open with a flat screwdriver.',
  'Zasuňte každé ložisko až na doraz. V případě potřeby mírně rozevřete zářez plochým šroubovákem.',
  'Beide Lager vollständig einsetzen. Falls nötig, den Schlitz mit einem Schlitzschraubendreher leicht spreizen.');
add('ボール列が2列下側を向くよう、写真で確認します。ベアリングの上面をマウントとそろえ、M3×10で固定してください。',
  'Use the photo to check the two lower ball rows. Seat the bearing flush and secure it with the M3×10.',
  'Podle fotografie zkontrolujte polohu dvou spodních řad kuliček. Ložisko zarovnejte s držákem a zajistěte šroubem M3×10.',
  'Die beiden unteren Kugelreihen mit dem Foto vergleichen. Das Lager bündig ausrichten und mit M3×10 sichern.');
add('左右のマウントにM3nNを4個ずつ入れ、奥まで押し込んでください。',
  'Press four M3nN nuts fully into each mount.',
  'Do každého držáku zatlačte čtyři matice M3nN až na doraz.',
  'Je vier M3nN-Muttern bis zum Anschlag in beide Halter drücken.');
add('後部スペーサーの2つの穴にM3nNを1個ずつ入れ、奥まで押し込みます。',
  'Push one M3nN nut fully into each pocket in the rear spacer.',
  'Do každé kapsy zadní rozpěrky zatlačte jednu matici M3nN až na doraz.',
  'Je eine M3nN-Mutter bis zum Anschlag in die beiden Taschen des hinteren Abstandshalters drücken.');
export const bedMountLabel = (text, lang) => labels.get(text)?.[lang];

