import {bindGen2NextruderRuntime} from './nextruder-runtime.js';
import {bindGen2MotorSignalSource} from './upgrade-motor-signals.js';
import {prepareXBuddyCompleteAssets} from '../xbuddy-complete-owner.js';
import {bindGen2ElectronicsSensorRoute} from './electronics-sensor-route.js';
import {retireGen2RetainedTieScraps} from './retained-tie-scraps.js';
import {bindGen2CoverStockStorage} from './cover-stock-storage.js';
import {FLOWS} from '../data.js?v=20261112-113';
import {createGen2CoreStock} from '../gen2-core-stock.js';
import {isGen2Flow} from './selection.js';
import {createGen2ZMotorMotion} from './z-motor-runtime.js';
import {createGen2ZSequenceTool} from './z-motor-sequence-tool.js';
import {createGen2UpgradeRivets} from './upgrade-rivet-runtime.js';
import {bindSensorHandlePoses} from './sensor-handle-remount-frames.js';
import {createGen2IntroRuntime} from './intro-runtime.js';
export async function prepareGen2Runtime(viewer){
 if(!isGen2Flow('build'))return;
 if(viewer.gen2Runtime)throw Error('Gen2 runtime already owns this Viewer');
 const bed=viewer.meshes.find(m=>m.userData.cadIndex===659);if(!bed)throw Error('Actual complete native659 required');
 // The GLTF accessor min/max can differ from its actual Float32 vertices.
 // Initialize this derived cache before the first material datum is measured.
 bed.geometry.computeBoundingBox();
 const motorAssets=prepareXBuddyCompleteAssets().then(()=>null,error=>error);
 const stock=await createGen2CoreStock(viewer);
 // The stock promise can settle immediately before ordinary Viewer.dispose.
 if(viewer.disposed||!stock.active){stock.retire();return;}
 const motorFailure=await motorAssets;if(motorFailure){stock.retire();throw motorFailure;}if(viewer.disposed||!stock.active){stock.retire();return;}
 let zMotors,zSequence,upgradeRivets,sensorHandlePoses,intro;try{zMotors=createGen2ZMotorMotion(viewer);zSequence=createGen2ZSequenceTool(viewer);upgradeRivets=createGen2UpgradeRivets(viewer,stock);sensorHandlePoses=bindSensorHandlePoses(viewer,stock);intro=createGen2IntroRuntime(viewer,stock);let active=true;
 for(const r of stock.records.values())for(const m of r.meshes)m.userData.manualExcluded=false;
 const api={stock,zMotors,zSequence,upgradeRivets,sensorHandlePoses,intro,get active(){return active&&!viewer.disposed&&viewer.gen2Runtime===api;},
  receipt:{actualRootProviders:true,completeSourceCADRetained:true,newCoreRecords:stock.records.size,borrowedBedScrews:stock.native.size,upgradePhysicalProgramsPending:true,wiperCoverRuntimePending:true},
  retire(){if(!active)return;api.nextruder?.retire();api.motorSignals?.retire();retireGen2RetainedTieScraps(viewer,api);api.coverStockStorage?.retire();api.electronicsSensorRoute?.retire();active=false;if(viewer.gen2Runtime===api)delete viewer.gen2Runtime;intro.retire();sensorHandlePoses.retire();upgradeRivets.retire();zSequence.retire();zMotors.retire();stock.retire();viewer.director?.cache.clear();}
 };viewer.gen2Runtime=api;api.nextruder=bindGen2NextruderRuntime(viewer,api);api.motorSignals=bindGen2MotorSignalSource(viewer,api);api.coverStockStorage=bindGen2CoverStockStorage(viewer,api);api.electronicsSensorRoute=bindGen2ElectronicsSensorRoute(viewer,api);viewer.director.cache.clear();return api;
 }catch(e){intro?.retire();sensorHandlePoses?.retire();upgradeRivets?.retire();zSequence?.retire();zMotors?.retire();stock.retire();throw e;}
}
