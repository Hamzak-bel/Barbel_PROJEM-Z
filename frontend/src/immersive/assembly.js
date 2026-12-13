import { BoxGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake static parts with vertex colours so the room needs only two material passes.
export function assembly(draw) {
  const parts = [];
  const unit = new BoxGeometry().toNonIndexed();
  function box(x, y, z, w, h, d, color, radius = 0, pitch = 0, roll = 0) {
    const shape = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : unit.clone().scale(w, h, d);
    shape.applyMatrix4(new Matrix4().compose(
      new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(pitch, 0, roll)), new Vector3(1, 1, 1),
    ));
    const tint = new Color(color);
    const colors = new Float32Array(shape.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
    parts.push(shape);
  }
  draw(box);
  return mergeGeometries(parts);
}
