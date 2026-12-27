// Both releases build their versioned manifest before the first GLTF load.
// Keep the signed tape and per-version model metadata (including clips) intact.
(() => {
  const shared = new Set([
    "ac_unit.glb", "avenue_lamp.glb", "azalea_bush.glb", "ball_cart.glb",
    "bball_hoop.glb", "bike_rack.glb", "bistro_chair.glb", "bistro_table.glb",
    "bus_shelter.glb", "campus_banner.glb", "campus_bench.glb", "campus_map.glb",
    "city_bicycle.glb", "city_taxi.glb", "delivery_moped.glb", "floodlight_mast.glb",
    "flower_bed.glb", "flower_planter.glb", "hand_cart.glb", "hanging_plant.glb",
    "kei_van.glb", "koi_fish.glb", "match_goal.glb", "menu_board.glb",
    "pf_suburban_resident.glb", "potted_olive.glb", "potted_shrub.glb", "produce_basket.glb",
    "ramen_stall.glb", "red_postbox.glb", "rooftop_tank.glb", "sandwich_sign.glb",
    "scoreboard.glb", "street_bin.glb", "street_lamp.glb", "sub_bench.glb",
    "traffic_mirror.glb", "vending_machine.glb", "watering_can.glb", "wheelbarrow.glb",
    "wood_bucket.glb", "wooden_bench.glb", "wooden_crate.glb"
  ]);
  if (document.currentScript.dataset.game === 'roof') shared.add("hero_cat.glb");
  const root = 'https://demo.537sonic.cc/orange-situation-20261218/files-v10.0/glb/';
  const original = 'https://537sonic.cc/share/taiwan-rider-20261121/v2/assets/street-20261216/dumpster.glb';
  Object.defineProperty(globalThis, '__EMBEDDED_MANIFEST__', {
    configurable: true,
    set(manifest) {
      // Consume this hook once. Only exact, audited file names are shared.
      for (const model of Object.values(manifest.models)) {
        const file = model.file;
        model.file = file === 'dumpster.glb' ? original :
          (shared.has(file) ? root : manifest.basePath) + file;
      }
      manifest.basePath = '';
      Object.defineProperty(globalThis, '__EMBEDDED_MANIFEST__', {
        value: manifest, writable: true, configurable: true, enumerable: true
      });
    }
  });
})();
