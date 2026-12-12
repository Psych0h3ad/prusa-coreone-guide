import {coupledStagedPower} from './heatbed-power-bank.js';
export function stageBedPower(family,routing=1){if(!Number.isFinite(routing)||routing<0||routing>1)throw Error('Box routing0..1 required');// The terminal pose already supplies the exact full-length pair. Below
// the route solver's length resolution there is no free loop left to fit.
return 1-routing<=1e-7?family:coupledStagedPower(family,routing);}
