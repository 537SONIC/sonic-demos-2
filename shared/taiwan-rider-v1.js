// Keep the signed v21–23 modules intact. Only redirect the verified copies
// they resolve against import.meta.url. Leave all other URLs unchanged.
(() => {
  const roots = [
    'https://537sonic.cc/share/taiwan-rider-20261121/v2/assets/',
    'https://537sonic.cc/share/taiwan-rider-20261121/v2/bus-20261214/assets/',
    'https://demo.537sonic.cc/taiwan-rider-20261216/assets/'
  ];
  const assets = new Map([
    ['cockpit-r20.glb', 2],
    ['commuters.glb.gz', 1],
    ['drinks.glb', 1],
    ['field/cicadas.flac', 2],
    ['field/crickets.flac', 2],
    ['music/coast-e043be14b9.mp3', 2],
    ['music/countryside-dfa35808f9.mp3', 2],
    ['music/harbor-cc934be1ae.mp3', 2],
    ['music/huwei-794b2b2282.mp3', 2],
    ['music/mountain-4eab3f420b.mp3', 2],
    ['music/nightmarket-31e21229fe.mp3', 2],
    ['music/taipei-f6ca7ed43a.mp3', 2],
    ['music/walzer-city-2c5ea9c94922.flac', 2],
    ['music/walzer-hill-3751b547cd91.flac', 2],
    ['music/walzer-river-47e60cb54f0a.flac', 2],
    ['music/walzer-road-24c48b9027e4.flac', 2],
    ['music/walzer-stall-0b7d97ceedf6.flac', 2],
    ['music/yonghe-7c9c1761c1.mp3', 2],
    ['pbr-road/aggregate.png', 2],
    ['pbr-road/mould.png', 2],
    ['pbr-road/repair.png', 2],
    ['street-20261216/cat.glb', 0],
    ['street-20261216/dock-bollard.glb', 0],
    ['street-20261216/dog.glb', 0],
    ['street-20261216/dumpster.glb', 0],
    ['vehicle-tw.glb', 2]
  ]);
  const rider = /^[/]taiwan-rider-(?:21-20261224|22-20261225|23-20261226)[/]assets[/](.+)$/;
  window.URL = new Proxy(window.URL, {
    construct(target, args, type) {
      const url = Reflect.construct(target, args, type);
      if (url.origin !== 'https://demo2.537sonic.cc') return url;
      const match = rider.exec(url.pathname);
      if (match && assets.has(match[1])) {
        url.href = roots[assets.get(match[1])] + match[1] + url.search + url.hash;
      }
      return url;
    }
  });
})();
