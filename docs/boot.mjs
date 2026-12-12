import * as DINEditor from './editor.mjs';
globalThis.DINEditor=DINEditor;
import * as DINEnergy from './energy-ui.mjs';
globalThis.DINEnergy=DINEnergy;
import * as DINSimulation from './sim.mjs';
globalThis.DINSimulation=DINSimulation;
const script=document.createElement('script');
script.src='./app.js';
document.head.append(script);
