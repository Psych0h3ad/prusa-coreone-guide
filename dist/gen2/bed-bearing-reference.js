const legend = {
  ja: ['切り欠きが真下に来るように持ち、ベアリングの穴をのぞきます。下側の左右にボール列が1列ずつ見える向きにしてください。', '下側のボール列', 'マウントの切り欠き'],
  en: ['Hold the mount with its slit at the bottom and look into the bearing. One ball row should be visible on each side of the slit.', 'Lower ball rows', 'Slit in the mount'],
  cs: ['Držte držák zářezem dolů a podívejte se do otvoru ložiska. Dole má být vidět jedna řada kuliček na každé straně zářezu.', 'Spodní řady kuliček', 'Zářez v držáku'],
  de: ['Den Halter mit dem Schlitz nach unten halten und in die Lagerbohrung schauen. Unten soll links und rechts vom Schlitz je eine Kugelreihe zu sehen sein.', 'Untere Kugelreihen', 'Schlitz im Halter']
};

// End view of the two lower contact rows, with the slit as the orientation mark.
export function bedBearingReference(lang) {
  const [caption, rows, slit] = legend[lang] ?? legend.en;
  return `<figure data-bed-bearing-reference data-no-translate style="margin:1rem 0">
    <svg viewBox="0 0 320 132" style="max-width:100%;width:320px;height:auto" role="img" aria-label="${rows} · ${slit}">
      <path d="M64 104a44 44 0 1 1 24 0v17H64z" fill="#414344"/>
      <circle cx="76" cy="62" r="34" fill="#c3c4c1"/>
      <circle cx="76" cy="62" r="28" fill="#292b2d"/>
      <circle cx="76" cy="62" r="21" fill="#fff"/>
      <path d="M76 106v16" stroke="#fff" stroke-width="3"/>
      <g stroke="#d15204" fill="none" stroke-width="1.5"><path d="M61 77l-7 11h44l33-24h14"/><path d="M91 77l7 11"/></g>
      <g fill="#ff7a25" stroke="#542900"><circle cx="61" cy="77" r="4"/><circle cx="91" cy="77" r="4"/></g>
      <path d="M80 115h65" stroke="#626866" stroke-width="1.5"/>
      <g fill="#252725" font-family="sans-serif" font-size="14"><text x="151" y="69">${rows}</text><text x="151" y="119">${slit}</text></g>
    </svg><figcaption style="line-height:1.5">${caption}</figcaption></figure>`;
}

