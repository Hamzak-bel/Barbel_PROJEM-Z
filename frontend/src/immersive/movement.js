import { furniture, stations } from './world.js';

function distance(x, z, item) {
  return Math.hypot(Math.max(0, Math.abs(x-item.x)-item.w/2), Math.max(0, Math.abs(z-item.z)-item.d/2));
}

export function accessible(x,z) {
  return Math.abs(x) <= 5.24 && Math.abs(z) <= 3.82 && furniture.every(item => distance(x,z,item) >= .64);
}

export function nearby({x,z}) {
  return stations.find(item => distance(x,z,item) <= 1.48);
}

export function advance(robot, keys, delta) {
  const dt = Math.min(delta, .08);
  const down = (a,b) => Number(keys.has(a) || keys.has(b));
  const dx = down('KeyD','ArrowRight') - down('KeyA','ArrowLeft');
  const dz = down('KeyS','ArrowDown') - down('KeyW','ArrowUp');
  const speed = 3.35 / (Math.hypot(dx,dz) || 1);
  const blend = 1 - Math.exp(-13*dt);
  robot.vx += (dx*speed - robot.vx)*blend;
  robot.vz += (dz*speed - robot.vz)*blend;
  const x = robot.x, z = robot.z;
  if (accessible(x+robot.vx*dt,z)) robot.x += robot.vx*dt;
  if (accessible(robot.x,z+robot.vz*dt)) robot.z += robot.vz*dt;
  const travel = Math.hypot(robot.x-x,robot.z-z);
  if (travel > .0001) {
    const diff = Math.atan2(robot.x-x,robot.z-z) - robot.angle;
    robot.angle += Math.atan2(Math.sin(diff),Math.cos(diff))*blend;
  }
  robot.roll += travel/.235;
}
