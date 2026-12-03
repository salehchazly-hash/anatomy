import { THREE, makeStage, buildGreyRock, mount, makeRain } from '../world.js';
const st = makeStage({ fogDensity: 0.0021, exposure: 1.05 });
const w = buildGreyRock(st, { amp: 1.0 });
const rain = makeRain({ op: 0.28 }); st.scene.add(rain);
const cam = st.camera;
mount({ update(t) {
  w.tick(t, cam); w.lh.set(1, t); rain.userData.u.time.value = t;
  cam.position.set(46 - t * 0.6, 14, 62); cam.lookAt(-2, 9, -6);
  rain.userData.u.center.value.copy(cam.position);
  st.key.target.position.set(0, 0, 10); st.key.position.set(-60, 80, -30);
  st.render(t);
} });
