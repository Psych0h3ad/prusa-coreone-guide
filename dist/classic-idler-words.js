const rows = [
  ['公式写真で向きを確認し、アイドラーナットをスイベルの間に入れる',
   'Match the orientation in the photo and slide the idler nut between the swivels',
   'Podle fotografie natočte matici idleru a zasuňte ji mezi otočná ramena',
   'Die Idler-Mutter wie im Foto ausrichten und zwischen die Schwenkarme schieben'],
  ['1本目と同じ側から2本目のM3x20rTねじを通す',
   'Insert the second M3x20rT screw from the same side as the first',
   'Druhý šroub M3x20rT zasuňte ze stejné strany jako první',
   'Die zweite M3x20rT-Schraube von derselben Seite wie die erste einsetzen'],
  ['反対側のM3nNナットを軽く締め、スイベルが自由に動くことを確認する',
   'Snug the M3nN nut on the other side and check that the swivels pivot freely',
   'Z druhé strany lehce dotáhněte matici M3nN a ověřte, že se ramena volně otáčejí',
   'Die M3nN-Mutter auf der Gegenseite leicht anziehen und die Schwenkarme auf freie Bewegung prüfen'],
  ['M3×30ねじに15×5 mmのばねを1本ずつ通す。ヒートシンクのねじ山のない穴に差し、ねじ先を少し出す',
   'Slide one 15 × 5 mm spring onto each M3×30 screw. Push the screws through the unthreaded holes in the heatsink until the tips just protrude',
   'Na každý šroub M3×30 nasuňte pružinu 15 × 5 mm. Prostrčte šrouby otvory bez závitu v chladiči tak, aby špičky mírně vyčnívaly',
   'Je eine Feder (15 × 5 mm) auf die beiden M3×30-Schrauben schieben. Die Schrauben durch die Bohrungen ohne Gewinde im Kühlkörper stecken, bis die Spitzen leicht herausragen'],
  ['刻印が見える向きで、組み立てたナットを2本のねじ先に合わせる',
   'With the marking visible, align the nut assembly with both screw tips',
   'Natočte sestavu matice označením ven a přiložte ji ke koncům obou šroubů',
   'Die Mutter mit sichtbarer Markierung an beiden Schraubenspitzen ansetzen'],
  ['2本とも、ねじ先がアイドラーナットの前面にそろったら止める',
   'Stop when both screw tips are flush with the front face of the idler nut',
   'Přestaňte utahovat, jakmile jsou konce obou šroubů v rovině s čelem matice idleru',
   'Beide Schrauben nur so weit eindrehen, bis ihre Spitzen mit der Vorderseite der Idler-Mutter bündig sind'],
  ['M3nNナットをレンチで押さえ、スペーサーが自由に回る程度にねじを締める',
   'Hold the M3nN nut with the wrench and tighten the screw lightly so the spacer turns freely',
   'Klíčem přidržte matici M3nN a šroub lehce dotáhněte, aby se rozpěrka volně otáčela',
   'Die M3nN-Mutter mit dem Schlüssel halten und die Schraube so weit anziehen, dass sich die Hülse frei dreht'],
  ['2.9×8.5 mmのピンを各ベアリングに1本ずつ通す',
   'Slide one 2.9 × 8.5 mm pin through each bearing',
   'Každým ložiskem protáhněte jeden kolík 2,9 × 8,5 mm',
   'Durch jedes Lager einen Stift mit 2,9 × 8,5 mm stecken']
];
export const CLASSIC_IDLER_LABELS=Object.fromEntries(rows.map(([ja,...translations])=>[ja,translations]));
export function applyClassicIdlerLabels({flows,plan}) {
  for (const [ids,start] of [[[993751,849813,1129141],0],[[993789,849851,1129179],3]]) {
    const id=ids.find(id=>flows.build?.steps.some(s=>s.officialId===id));
    if (id) plan.build[id].actors.forEach((actor,i)=>{actor.label=rows[start+i][0];});
  }
  for (const [ids,actor,row] of [[[993707,849769,1129097],3,6],[[993064,849110,1128438],1,7]]) {
    const id=ids.find(id=>flows.build?.steps.some(s=>s.officialId===id));
    if (id) plan.build[id].actors[actor].label=rows[row][0];
  }
}
