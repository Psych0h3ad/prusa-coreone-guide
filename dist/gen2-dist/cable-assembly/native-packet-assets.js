const root = new URL('../../cable-assembly/native/', import.meta.url);
const parts = ['2-215083-4', '9-338069-4'];
let pending;

async function readBytes(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('LCD connector source unavailable: ' + url);
  return new Uint8Array(await response.arrayBuffer());
}

async function load(read) {
  const loader = import('../vendor/GLTFLoader.js');
  const input = name => read(new URL(name + '?v=20261114-135', root));
  const json = async name => JSON.parse(new TextDecoder().decode(await input('packet/' + name)));
  const model = async part => {
    const [bytes, {GLTFLoader}] = await Promise.all([input('models/' + part + '.glb'), loader]);
    const buffer = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return new GLTFLoader().parseAsync(buffer, '');
  };
  const [calibration, anatomy, scenes] = await Promise.all([
    json('calibration.json'), json('anatomy-materials.json'), Promise.all(parts.map(model))
  ]);
  return {calibration, anatomy, scenes};
}

// Both assemblies clone the source geometry before assigning materials or poses.
export function loadNativePacketAssets(read = readBytes) {
  return pending ??= load(read).catch(error => {
    pending = undefined;
    throw error;
  });
}
