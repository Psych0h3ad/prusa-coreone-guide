// SPDX-License-Identifier: MIT
export const THERMISTOR_PARKING_LABELS={
 ja:'サーミスター：ラッチを押してまっすぐ抜き、ヒーター線から離して保持する',
 en:'Thermistor: press the latch, withdraw straight, then hold the plug clear of the heater wires',
 cs:'Termistor: stiskněte západku, vytáhněte konektor rovně a podržte jej mimo kabely topení',
 de:'Thermistor: Rastnase drücken, Stecker gerade herausziehen und von den Heizkabeln fernhalten'
};
export function thermistorParkingLabel(){return THERMISTOR_PARKING_LABELS[globalThis.document?.documentElement?.lang?.split('-')[0]]??THERMISTOR_PARKING_LABELS.ja;}
