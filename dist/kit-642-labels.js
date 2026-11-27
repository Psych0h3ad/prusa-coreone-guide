// Kit 2321, step 994865. Each row follows one existing actor, in source order.
const route = ['最初の帯には通さず、PTFEチューブをメインケーブルの上に沿わせる',
  'Lay the PTFE tube above the main cable, outside the first strap',
  'Veďte PTFE trubičku nad hlavním kabelem mimo první pásek',
  'Den PTFE-Schlauch über dem Hauptkabel führen und das erste Band auslassen'];
const armTwo = ['アームの2番目の切り欠きに面ファスナーバンドを回す',
  'Wrap a hook-and-loop strap at the second swingarm notch',
  'U druhého zářezu ramene oviňte pásek se suchým zipem',
  'Am zweiten Ausschnitt des Schwenkarms ein Klettband umlegen'];
const close = ['面ファスナーバンドを穴に通し、チューブをつぶさず折り返して留める',
  'Thread the hook-and-loop strap through its slot and fold it back without flattening the tube',
  'Provlékněte pásek se suchým zipem očkem a přehněte ho zpět. Trubičku nezmáčkněte',
  'Das Klettband durch die Öse ziehen und zurücklegen. Den Schlauch dabei nicht quetschen'];
const armThree = ['アームの3番目の切り欠きに面ファスナーバンドを回す',
  'Wrap a hook-and-loop strap at the third swingarm notch',
  'U třetího zářezu ramene oviňte pásek se suchým zipem',
  'Am dritten Ausschnitt des Schwenkarms ein Klettband umlegen'];
const freeOne = ['アーム最後の帯から約10 cmの自由部分に面ファスナーバンドを回す',
  'Wrap a hook-and-loop strap around the free bundle about 10 cm from the last swingarm strap',
  'Asi 10 cm od posledního pásku na rameni obtočte volný svazek páskem se suchým zipem',
  'Etwa 10 cm hinter dem letzten Band am Schwenkarm ein Klettband um das freie Bündel legen'];
const freeTwo = ['そこからさらに約10 cm先に、最後の面ファスナーバンドを回す',
  'Wrap the last hook-and-loop strap about 10 cm farther along the free bundle',
  'O dalších přibližně 10 cm dál obtočte volný svazek posledním páskem se suchým zipem',
  'Das letzte Klettband etwa 10 cm weiter um das freie Bündel legen'];
const rows = [route,armTwo,close,armThree,close,null,freeOne,close,freeTwo,close];
export const KIT642_LABELS = Object.fromEntries(rows.filter(Boolean).map(([ja,...locales])=>[ja,locales]));
export function applyKit642Labels(refs){
  const steps=refs.flows?.build,plan=refs.plan?.build?.[994865];
  if(steps?.manualID===2251 || !plan || !steps?.steps.some(s=>s.officialId===994865))return;
  rows.forEach((row,i)=>{if(row)plan.actors[i].label=row[0];});
}
