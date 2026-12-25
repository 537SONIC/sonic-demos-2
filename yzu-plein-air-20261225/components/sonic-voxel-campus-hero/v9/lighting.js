// 兩頁共用固定的半球光、太陽及單一衰減指數為 2 的點光源。
// Lambert 無陰影分支以距離平方代替 sqrt 與 pow，透過原有燈光 uniform 取得時段與天氣。
// 其餘光源、陰影、材質與貼圖仍由 Three.js 套用原程式。
const illumination = `
#if NUM_DIR_LIGHTS == 1 && NUM_POINT_LIGHTS == 1 && NUM_HEMI_LIGHTS == 1 && NUM_SPOT_LIGHTS == 0 && !defined(USE_SHADOWMAP) && !defined(USE_LIGHT_PROBES) && !defined(USE_LIGHTMAP)
  vec3 sunlight = directionalLights[0].color * saturate(dot(normal,directionalLights[0].direction));
  vec3 hemi = getHemisphereLightIrradiance(hemisphereLights[0],normal) + ambientLightColor;
  vec3 l = pointLights[0].position + vViewPosition;
  float d2 = dot(l,l);
  float r = pointLights[0].distance;
  float f = saturate(1.0 - pow2(d2 / (r*r)));
  float attenuation = f*f / max(d2,0.01);
  float incidence = saturate(dot(normal,l)*inversesqrt(max(d2,1e-12)));
  vec3 point = pointLights[0].color * attenuation * incidence;
  vec3 outgoingLight = (sunlight + hemi + point) * (RECIPROCAL_PI * diffuseColor.rgb) + totalEmissiveRadiance;
#else
  #include <lights_lambert_fragment>
  #include <lights_fragment_begin>
  #include <lights_fragment_maps>
  #include <lights_fragment_end>
  #include <aomap_fragment>
  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
#endif
`;
function configure(shader){
  shader.fragmentShader=shader.fragmentShader.replace(/#include <lights_lambert_fragment>[\s\S]*?totalEmissiveRadiance;/, illumination);
}
export function prepareLighting(stage){
  for(const mat of stage.materials)if(mat?.isMeshLambertMaterial && !mat.aoMap)mat.onBeforeCompile=configure;
}
