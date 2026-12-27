import {withOldHolderRemoval} from './old-holder-removal-plan.js';
import {withPuckMountAssembly} from './puck-mount-plan.js';
import {withSpoolHolderAssembly} from './spool-holder-plan.js';
import {withMotorYCableWorkingView} from './motor-y-cable-plan.js';
import {withLinearRailAssembly} from './linear-rail-plan.js';
import {withBedCoverAssembly} from './bed-cover-plan.js';
import {withZMotorSequence} from './z-motor-sequence-plan.js';
import {withXYMountAssembly} from './xy-mount-plan.js';
import {withOriginalTensionerAssembly} from './original-tensioner-plan.js';
import {withTensionerFrameInstallation} from './tensioner-installation-plan.js';
import {withHeatbedAssembly} from './heatbed-assembly-plan.js';
import{withUpgradeWorkingViews}from'./upgrade-working-plan.js?v=20261112-110';
import{ASSEMBLY_PLAN as source}from'./cable-assembly/source-plan.js?v=20261113-116';
import{createStep349Plan}from'./cable-assembly/sequence/plan.js';
import {withClassicSensorRemoval} from './classic-upgrade-sensor-removal.js';
const plan=withClassicSensorRemoval(withOldHolderRemoval(withPuckMountAssembly(withSpoolHolderAssembly(withLinearRailAssembly(withMotorYCableWorkingView(withZMotorSequence(withTensionerFrameInstallation(withOriginalTensionerAssembly(withBedCoverAssembly(withXYMountAssembly(withHeatbedAssembly(withUpgradeWorkingViews(createStep349Plan(source))))))))))))));

// Slip the tray lip below the heatbed leads before bringing the tabs up
// to their mounting height. Original and Gen 2 inherit this operation.
const rearCover = plan.build[997154];
const [insertCover, ...remainingActors] = rearCover.actors;
const trayApproach = [[0,52,0], [0,40,-2.35], [0,3,-2.35], [0,0,-2], [0,0,0]];
export const ASSEMBLY_PLAN = {...plan, build: {...plan.build,
  997154: {...rearCover, actors: [{...insertCover, waypoints: trayApproach}, ...remainingActors]}
}};
