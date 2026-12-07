import { WIDTH, HEIGHT, BALL_LAUNCH_SPEED } from '../config/constants.js';
export { WIDTH, HEIGHT };
export function ball(x, y, speed = BALL_LAUNCH_SPEED) {
  return {
    x,
    y,
    r: 2.3,
    vx: 0,
    vy: -speed,
    stuck: true,
    anchorX: 0,
    trail: [],
    boost: 0,
    assistUsed: false,
    strike: 0,
    embers: [],
    emberClock: 0,
  };
}
export function paddle() {
  return {
    x: WIDTH / 2,
    y: HEIGHT - 23,
    w: 30,
    h: 5,
    visualW: 30,
    cannons: 0,
    sampleX: WIDTH / 2,
    velocity: 0,
    recoil: 0,
    recoilV: 0,
  };
}
