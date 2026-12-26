export async function loadVoxelAtlas(moduleUrl) {
  const source = new URL(moduleUrl);
  const directory = new URL("https://537sonic.cc/share/ai-apocalypse-campus-run-20260527/art/");
  const assetUrl = (filename) => {
    const url = new URL(filename, directory);
    url.search = source.search;
    return url;
  };
  const image = new Image();
  image.crossOrigin = "anonymous"; image.src = assetUrl('atlas.webp');
  const depthImage = new Image();
  depthImage.crossOrigin = "anonymous"; depthImage.src = assetUrl('depth.webp');
  const request = fetch(assetUrl('atlas.json')).then((response) => {
    if (!response.ok) throw new Error('Sprite atlas HTTP ' + response.status);
    return response.json();
  });
  const [records, , depth] = await Promise.all([
    request,
    image.decode(),
    depthImage.decode().then(() => depthImage, () => null),
  ]);
  const sprites = new Map(
    Object.entries(records).map(([key, record]) => {
      const [sx, sy, sw, sh, left, top, scale] = record;
      return [key, { image, depthImage: depth, sx, sy, sw, sh, left, top, width: sw / scale, height: sh / scale }];
    }),
  );
  for (const [key, sprite] of sprites) {
    sprite.reverse = sprites.get(key + ':reverse');
  }
  return {
    sprite(key) {
      const sprite = sprites.get(key);
      if (!sprite) throw new Error('Missing voxel sprite ' + key);
      return sprite;
    },
  };
}
