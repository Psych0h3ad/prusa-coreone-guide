import{createEntryFeRelief}from'./fe-relief-v4.js';
// At maximum relief the adjacent bend must release 1.74 mm without moving the terminals.
export function createSelectedEntryFeRelief({fe}){return createEntryFeRelief({fe,amplitudeMM:3,leg:[158,186],bight:[70,155]});}
