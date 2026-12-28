import * as T from 'three';
import {horizon as baselineHorizon} from './horizon-baseline.js';
import {scoutHorizon} from './scout-horizon.js';
import {paintMaterials} from '../oil/pigment.js';
export function horizon() {
  const mode = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('surround') : 'off';
  if (mode === 'old') {
    if (typeof document !== 'undefined') document.documentElement.dataset.scoutExterior = mode;
    const baseline=baselineHorizon(),night=new T.Group();
    return {...baseline,night,setNight(){},dispose(){baseline.dispose();night.removeFromParent();}};
  }
  return scoutHorizon(paintMaterials);
}
