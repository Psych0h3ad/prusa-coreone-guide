const viewerSpecifier = './cable-assembly/viewer.js?v=20261113-118';
const transient = new Set([408, 500, 502, 503, 504]);
// Generated from the two assembly import maps. Match complete, versioned URLs.
// Keeping this as text avoids allocating a module registry on the guide-only path.
const staticGraph = `
part-pick-gesture.js?v=pick-c4f683dc48f513
cable-assembly/classic-idler-text.js?v=idler249-dfa9a511f2472f
classic-idler-mount.js?v=idler250-3b46d9f31a42d4
classic-idler-spring-hardware.js?v=idler249-975de58039b81f
classic-idler-viewer.js?v=idler249-f2a0c259514e64
classic-idler-words.js?v=idler250-689084f4b9ac7a
assembly-director.js?v=20261118-223
assembly-plan-compiled.js?v=20261116-173
assembly-plan-runtime.js?v=20261118-214
assembly-teaching-camera.js?v=20261113-130
assembly-teaching-plan.js?v=20261114-142
assembly-viewer.js?v=20261113-119
asset-request.js?v=20261118-208
base-hardware.js?v=20261111-94
bed-cover-bare-wires.js?v=20261117-194
bed-cover-data.js?v=20261116-176
bed-cover-model.js?v=20261116-176
bed-cover-plan.js?v=20261116-176
bed-cover-source.js?v=20261116-176
bedstop-data.js?v=20261111-94
bedstop-hardware.js?v=20261111-94
cabinet-workpoints.js?v=20261113-120
cable-assembly/boundary/boundary-wire.js
cable-assembly/boundary/entry-fe-interface.js
cable-assembly/boundary/frozen-boundary-reader.js
cable-assembly/boundary/late-source.js
cable-assembly/boundary/loose-rear-wire.js
cable-assembly/camera/upgrade-pose.js?v=20261113-116
cable-assembly/camera/working-view.js?v=20261113-116
cable-assembly/controller.js?v=20261118-223
cable-assembly/earth-path/fe23-path-v105.js
cable-assembly/earth/curves.js
cable-assembly/earth/wire-solver.js
cable-assembly/entry-earth/compose-entry.js
cable-assembly/entry-earth/fe-relief-v4.js
cable-assembly/entry-earth/selected-relief-v4.js
cable-assembly/entry/entry-family.js
cable-assembly/entry/entry-program.js
cable-assembly/inputs.js?v=20261118-223
cable-assembly/install.js?v=20261116-172
cable-assembly/material/fast-material.js
cable-assembly/native/composition.js
cable-assembly/native/join.js
cable-assembly/native/packet/native-packet.js?v=20261114-135
cable-assembly/proxy/install.js?v=20261113-116
cable-assembly/proxy/owner.js?v=20261112-113
cable-assembly/ribbon/full-profile-source.js
cable-assembly/route/packet-pose.js
cable-assembly/routing/blue-curve.js
cable-assembly/routing/blue-gather.js
cable-assembly/routing/blue-route.js
cable-assembly/routing/blue-tube.js
cable-assembly/routing/boundary-interface.js
cable-assembly/routing/packet-pose.js
cable-assembly/sequence/labels.js
cable-assembly/sequence/plan.js
cable-assembly/source-plan.js?v=20261113-126
cable-assembly/text.js?v=20261112-113
cable-assembly/tie/closing/motion.js
cable-assembly/tie/command.js
cable-assembly/tie/field.js
cable-assembly/tie/open/route-v1.js
cable-assembly/tie/seated/target.js
cable-assembly/tie/write.js
cable-assembly/turn/ribbon-routing.js
cable-assembly/viewer.js?v=20261118-223
cad-finishes.js?v=z-mount-finish230
cad-names.js?v=20261111-94
cad-surface-ready-binding.js?v=20261117-187
cad-surfaces.js?v=20261111-94
callout-layout.js?v=20261111-94
camera.js?v=20261111-94
camera.js?v=20261111-99
camera.js?v=20261117-188
carrier-field.js
chamber-fan-anatomy.js?v=20261114-148
chamber-service-datums.js?v=20261114-150
clik-mate-plug.js?v=20261114-139
clik-mate-release-skin.js?v=20261114-139
core-cad-transfer.js?v=20261117-181
corexy-assembly.js?v=20261117-191
corexy577-camera-route.js?v=20261111-100
corexy577-camera.js?v=20261113-116
corexy577-transition.js?v=20261113-116
corexy577.js?v=20261117-182
data.js
data.js?v=20261112-113
door-handle-data.js?v=20261113-119
door-handle-hardware.js?v=20261113-119
door-handle-plan.js?v=20261113-119
door-hardware.js?v=20261111-94
earth-prefix-stock44.js?v=20261118-203
earth-stock-route44.js?v=20261118-203
earth-tail-stock44.js?v=20261118-203
electronics-tie-view.js?v=rear-bundle-237
electronics-ties/controller.js
electronics-ties/install.js?v=box4-v1
electronics-ties/motion.js
electronics-ties/plan.js
electronics-ties/plan.js?v=box4-v1
electronics-ties/text.js?v=20261127-225
electronics.js?v=20261115-162
fastener-data.js?v=xy-tie-clearance242
fastener-spin.js?v=20261117-180
fasteners.js?v=20261118-223
fe-box1-guide.js
fe-case-free-return.js
fe-functional-receptacles.js
fe-ground-frame.js?v=20261117-196
fe-ground-head.js
fe-ground-lead.js?v=20261117-196
fe-guide-labels.js
fe-guide-sourcecarry-words.js
fe-hardware.js?v=20261117-196
fe-harness-case.js
fe-harness-curves.js
fe-harness-guided.js
fe-harness-owner.js
fe-harness-plan.js
fe-service-lease.js
fe-source-carry-curves.js
fe-source-carry-plan.js
fe-source-carry.js
fe-source-state.js
fe-terminal-entry.js
fe-upper-column.js
filament-service-routing.js?v=20261111-94
global-local-bank.js
glued-contact-datums.js
glued-contact-turn.js
glued-handle-motion.js
glued-handle-plan.js
hall-sensor-layout.js?v=20261111-94
handover-outlet50.js?v=20261118-203
heatbed-assembly-data.js?v=20261115-161
heatbed-assembly-plan.js?v=20261115-161
heatbed-assembly.js?v=20261117-194
heatbed-channel-entry.js?v=20261116-164
heatbed-channel-native.js?v=20261115-161
heatbed-channel-packet.js?v=20261115-161
heatbed-channel-plan.js?v=20261115-161
heatbed-clamp-packet.js?v=20261115-161
heatbed-material-curves.js?v=20261115-161
heatbed-power-bank.js?v=20261115-161
heatbed-power-routing.js?v=20261115-161
heatbed-power-terminal-fan.js?v=20261115-161
heatbed-signal-routes.js?v=20261116-164
heatbed-signal-skin.js?v=20261115-161
heatbed-sleeve-construction.js?v=20261115-161
heatbed-terminal-geometry.js?v=20261115-161
heatsink-ntc-layout.js?v=20261111-94
hotend-hook.js?v=20261111-94
hotend-plug.js?v=20261111-94
hotend-routing.js?v=20261111-94
i18n.js?v=authored2251-8ea3142b2ea4
idler-spring-hardware.js?v=20261111-94
idler-swivel-hardware.js?v=20261111-94
initial-setup-preparation-hardware.js?v=20261118-209
initial-setup-preparation-plan.js?v=20261118-211
j-family-bank.js
kit-642-labels.js?v=plus-642-02
kit-642-textile.js?v=plus-642-02
lcd-cable-motion.js
lcd-cable-motion.js?v=20261111-94
lcd-ribbon.js
lcd-ribbon.js?v=20261111-94
lcd-source-motion.js?v=20261118-203
legacy-power-route.js?v=20261115-162
linear-rail-data.js?v=20261117-200
linear-rail-labels.js?v=rail-position-240
linear-rail-model.js?v=20261117-200
linear-rail-plan.js?v=rail-position-240
linear-rail-source.js?v=20261117-200
loadcell-bench-routing.js?v=20261111-94
loaded-contact-state.js?v=clik-loaded-20261116
loaded-curved-assets.js?v=clik-loaded-20261116
loaded-curved-port.js?v=port-static-238-r02
loaded-layered-geometry.js?v=20261116-174
loaded-material-curve.js?v=clik-loaded-20261116
loaded-motor-duct.js?v=20261116-174
loaded-mounted-contact.js?v=clik-loaded-20261116
loaded-y-conductor.js?v=20261117-188
loaded-y-crimp-frame.js?v=20261117-188
loveboard-connectors.js?v=20261111-94
loveboard-layout.js?v=20261114-139
loveboard-main-canonical.js
loveboard-main-reference.js
loveboard-main-route.js
loveboard-main-service.js
loveboard-main-view.js?v=20261111-94
loveboard-service-cables.js?v=clik-loaded-20261116
loveboard-service-routing.js?v=20261111-94
loveboard-strand-separation.js
main-cable-curve.js?v=20261111-94
main-cable-entry.js?v=20261111-94
main-global-j-route.js
main-link-material.js
main-loom-assembly.js?v=20261114-138
main-loom-channel.js
main-loom-cut-view.js?v=20261114-138
main-loom-native.js?v=main-duct236
main-loom/driver-air.js?v=20261112-113
main-loom/driver.js?v=20261112-113
main-loom/guide-curve.js?v=20261112-113
main-loom/guide-trajectory.js?v=20261111-94
main-loom/pack-wires.js?v=20261112-113
main-loom/physical.js?v=20261112-113
main-loom/rest-air.js?v=20261112-113
main-loom/rest.js?v=20261112-113
main-loom/sleeve-cubic.js?v=20261111-94
main-loom/zip.js?v=20261112-113
main-material.js
manual-data.js?v=20261112-113
model-loading.js?v=20261118-208
molex-cad.js?v=clik-loaded-20261116
molex-frames.js
molex-frames.js?v=20261111-94
motor-sensor-bench-routing.js?v=20261111-94
motor-y-cable-plan.js?v=20261117-188
motor-y-lead-data.js?v=20261117-188
motor-y-lead.js?v=20261117-188
motor-y-tie-route.js?v=20261117-188
native-j13.js?v=20261114-129
native-j13.js?v=20261114-136
native-main-packet.js
nextruder-sensor.js?v=20261118-208
nextruder.js?v=20261114-152
old-holder-removal-plan.js?v=20261118-214
operation-region.js?v=20261111-94
operator-outlet49.js?v=20261118-203
original-bed-mount-bearing.js?v=20261117-191
original-bed-mount-data.js?v=20261117-191
original-bed-mount-model.js?v=20261117-191
original-bed-mount-opening.js?v=20261117-191
original-bed-transfer.js?v=20261117-194
original-heatbed-loose-rgb.js?v=20261117-194
original-rod-holder-data.js?v=20261118-202
original-rod-holder-scene.js?v=20261118-202
original-tensioner-model.js?v=20261116-177
original-tensioner-plan.js?v=20261116-177b
original-tensioner-source.js?v=20261116-177
original-tensioner-state.js?v=20261116-177
original/authored-languages.js?v=authored2251-8ea3142b2ea4
outside-material-guide50.js?v=20261118-203
paired-power-owner.js?v=20261115-162
part-markings.js?v=20261116-172
pg-gear-reference.js?v=20261114-152
pg-mechanism.js?v=20261114-152
printhead-covers.js?v=20261113-128
ptfe-hardware.js?v=20261111-94
ptfe-surface.js?v=20261111-94
ptfe-textile-route.js?v=plus-642-02
puck-mount-data.js?v=20261118-211
puck-mount-hardware.js?v=20261118-211
puck-mount-plan.js?v=20261118-211
pulley-setup.js?v=20261111-94
pulley-working-view.js?v=20261111-94
r13-service-route.js?v=20261114-141
r13-tie-adapter.js?v=20261114-141
r13-tie-field.js?v=20261114-141
r13-tie-joint.js?v=20261114-141
r13-tie-route.js?v=20261114-141
r13-tie-service.js?v=20261115-154
r15-bed-family.js?v=20261116-176
r15-bed-lug.js?v=20261114-144
r15-bed-route.js?v=20261115-161
r15-clamp-sections.js?v=20261114-144
r15-free-lug.js?v=20261114-144
r16-bed-renderer.js?v=20261116-176
r16-frame-codec.js?v=20261114-144
r16-frame-controls.js?v=20261114-144
r16-frame-table.js?v=20261114-144
rear-main-bend.js
rear-main-curves.js
rear-main-flows.js?v=20261118-219
rear-main-motion.js?v=20261115-154
rear-main-reference.js?v=20261118-222
rear-main-tail.js
rear-workpose.js?v=20261111-94
route-bank-transfer.js
sensor-assembly-data.js?v=20261111-94
sensor-assembly.js?v=20261116-167
sensor-retention-frame.js?v=20261117-184
sensor-retention-route.js?v=20261117-184
service-earth-tail50.js?v=20261118-203
service-fan-cables.js?v=20261111-94
service-fan-data.js?v=20261111-94
service-fan-frame.js?v=20261111-94
service-fan-routing.js?v=20261111-94
side-ir-service-follow.js?v=20261116-167
side-ir-service-wire-bundle.js?v=20261116-167
side-ir-service-wire-paths.js?v=20261116-167
side-ir-service-wire-prefix.js?v=20261116-167
side-ptfe-coupling.js?v=plus-642-02
side-ptfe-feed.js?v=plus-642-02
side-ptfe-plan.js?v=20261113-127
side-ptfe-route-data.js?v=plus-642-02
side-ptfe-seats.js?v=20261113-126
side-ptfe-strap-surface.js?v=20261113-126
side-ptfe-tail.js?v=plus-642-02
side-ptfe-wrap-generator.js?v=plus-642-02
side-sensor-assembly.js?v=20261111-94
side-sensor-ptfe-data.js?v=20261113-126
side-sensor-ptfe-plan.js?v=20261113-126
side-sensor-ptfe.js?v=20261113-126
source-exit48.js?v=20261118-203
spool-holder-plan.js?v=20261118-211
stepper-splitter.js?v=20261118-203
stl-geometry-cache.js?v=20261113-128
strap-material.js?v=20261111-94
strap-profile.js?v=20261111-94
strap-surface.js?v=20261111-94
surface-geometry.js?v=20261111-94
surface-pack.js?v=20261117-187
surface-pool.js?v=20261117-187
surface-transfer.js?v=20261117-187
tensioner-installation-model.js?v=20261116-178
tensioner-installation-plan.js?v=20261116-178b
tensioner-installation-source.js?v=20261116-178
tensioner-service-runtime.js?v=20261116-170
tensioner-service-scene.js?v=20261116-170
thermal-pads.js?v=20261111-94
tie-lock.js?v=20261111-94
tie-path.js?v=20261111-94
tie-working-view.js?v=plus-642-02
upgrade-working-plan.js?v=20261112-110
utils/BufferGeometryUtils.js
vendor/GLTFLoader.js
vendor/OrbitControls.js
vendor/RoomEnvironment.js
vendor/STLLoader.js
vendor/meshopt_decoder.module.js
vendor/three.module.js
vent-configuration.js?v=20261116-172
vent-hardware.js?v=20261111-94
viewer.js?v=20261127-226
whole-outlet-offset46.js?v=20261118-203
work-detail-layout.js?v=rear-bundle-237
work-detail.js?v=rear-bundle-237
x-c1-curves.js?v=20261111-100
x-pulley-setup.js?v=20261111-94
x-root-source.js?v=20261111-100
xbuddy-assets-state.js?v=20261115-162
xbuddy-bed-lug-union.js?v=20261115-162
xbuddy-bed-material-route.js?v=20261115-162
xbuddy-complete-material.js?v=clik-loaded-20261116
xbuddy-complete-owner.js?v=20261117-189
xbuddy-extension-lug-reference.js?v=20261115-162
xbuddy-extension-plug-reference.js?v=20261115-162
xbuddy-extra-material-route.js?v=20261115-162
xbuddy-free-lug-union.js?v=20261115-162
xbuddy-layout.js
xbuddy-layout.js?v=20261111-94
xbuddy-lease-guards.js?v=20261115-162
xbuddy-nfc.js?v=20261111-94
xbuddy-pe-free-bank.js?v=20261117-196
xbuddy-power-family-route.js?v=20261115-162
xbuddy-power-family.js?v=20261115-162
xbuddy-power-pe-plan.js?v=20261115-162
xbuddy-power-solids.js?v=20261115-162
xbuddy-psu-fork-reference.js?v=20261115-162
xbuddy-terminal-bodies.js?v=20261115-162
xbuddy-terminal-source.js?v=20261115-162
xbuddy-tie-routing.js
xbuddy-upper-ties.js?v=20261115-162
xbuddy-wifi.js?v=20261111-94
xbuddy-y-channel-route02.js?v=20261115-162
xbuddy-y-entry03.js?v=20261117-188
xbuddy-y-shared-bridge.js?v=20261117-188
xlcd-hardware.js?v=20261111-94
xy-mount-frames.js?v=20261117-198
xy-mount-model.js?v=20261117-198
xy-mount-plan.js?v=20261117-198
xy-mount-source.js?v=20261116-175
z-aperture-workview.js?v=20261118-203
z-motor-sequence-plan.js?v=20261117-179
z-motor-sequence-source.js?v=20261117-179
z-motor-shafts.js?v=20261117-179
z-motor-working-view.js?v=20261118-218
anim-viewer-frame.js?v=guide-cc28ea382d85ae
cad-surfaces.js?v=guide-dd9e098a8c973f
surface-pool.js?v=guide-ceb523d1610a5b
surface-transfer.js?v=guide-2c8c81011ccd75
viewer.js?v=guide-bc2fb1606b3b8f
classic-idler-viewer.js?v=guide-f22abedae7aa60
gen2-dist/viewer.js?v=guide-bac4e4b76a36e2
gen2-dist/manual-reference.js?v=guide-156388721062cb
gen2-dist/manual-reference.js?v=guide-224b0e04fe826a
anim-viewer-frame.js?v=guide-2794f3b5c5cade
gen2-dist/manual-reference.js?v=guide-7824d12ef5b121
`;
const networkImport = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script/i;

async function importViewer() {
  if (typeof PerformanceObserver !== 'function') return import(viewerSpecifier);
  const root = new URL('.', import.meta.url).href;
  const started = performance.now();
  let temporary, terminal;
  function observe(records) {
    for (const r of records) {
      if (r.initiatorType !== 'script' || r.startTime < started || !(r.responseStatus >= 400) || !r.name.startsWith(root)) continue;
      const path = r.name.slice(root.length);
      if (!staticGraph.includes('\n' + path + '\n')) continue;
      const transfer = {path,status:r.responseStatus};
      if (transient.has(r.responseStatus)) temporary ??= transfer;
      else terminal ??= transfer;
    }
  }
  const observer = new PerformanceObserver(list => observe(list.getEntries()));
  try { observer.observe({entryTypes:['resource']}); }
  catch { observer.disconnect(); return import(viewerSpecifier); }
  try {
    return await import(viewerSpecifier);
  } catch (cause) {
    if (!(cause instanceof TypeError) || !networkImport.test(cause.message)) throw cause;
    observe(observer.takeRecords());
    if (!temporary && !terminal) {
      await new Promise(done => setTimeout(done, 300));
      observe(observer.takeRecords());
    }
    if (terminal || !temporary) {
      if (terminal) throw Object.assign(new Error('Viewer module transfer failed',{cause}),{viewerTransfer:terminal});
      throw cause;
    }
    // Ask the browser for the same module identity once. It retains modules
    // already evaluated. A browser that caches the failure keeps manual recovery.
    try { return await import(viewerSpecifier); }
    catch (retryCause) {
      throw Object.assign(new Error('Viewer import retry failed',{cause:retryCause}),{viewerTransfer:temporary,firstCause:cause});
    }
  } finally { observer.disconnect(); }
}

export function createViewerLoader(importer=importViewer) {
  let pending;
  return async function load(timeout=20000) {
    pending ??= Promise.resolve().then(importer).catch(cause => {
      const error = new Error('Viewer code could not load',{cause});
      error.needsReload = true;
      if (cause?.viewerTransfer) error.viewerTransfer = cause.viewerTransfer;
      throw error;
    });
    let timer;
    try {
      return await Promise.race([pending,new Promise((_,reject) => {
        timer = setTimeout(() => reject(new Error('Viewer code loading timed out')), timeout);
      })]);
    } finally { clearTimeout(timer); }
  };
}

