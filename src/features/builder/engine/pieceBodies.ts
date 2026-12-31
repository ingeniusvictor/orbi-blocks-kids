/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cuerpos de las piezas que no son un bloque recto. Todos llenan el alto de su casilla: lo que
 * se apoya encima toca de verdad la pieza, y lo que cuelga abajo toca la de abajo.
 * Origen en el centro de la pieza; x = ancho, y = alto, z = fondo.
 */

import * as THREE from 'three';

/** Distancia entre el suelo de la casilla y el eje de una rueda: pisa el suelo sin hundirse. */
export const WHEEL_CENTER = 0.3;

/** Alto del borde en la parte baja de una rampa: el botón de abajo cabe dentro sin asomarse. */
export const SLOPE_LIP = 0.46;

const BEVEL = 0.02;

function extrude(shape: THREE.Shape, length: number, curveSegments = 16): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: length - 2 * BEVEL, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 2, curveSegments
  });
  geometry.translate(0, 0, -(length - 2 * BEVEL) / 2);
  return geometry;
}

/** Tubo de lomo redondo y techo plano, donde caben los botones. A lo largo de z. */
export function createRoundedHull(width: number, height: number, length: number): THREE.BufferGeometry {
  const [x, y] = [width / 2, height / 2];
  const shoulder = 0.28;
  const keel = 0.14;
  const shape = new THREE.Shape();
  shape.moveTo(-x + keel, -y);
  shape.lineTo(x - keel, -y);
  shape.quadraticCurveTo(x, -y, x, -y + keel);
  shape.lineTo(x, y - shoulder);
  shape.quadraticCurveTo(x, y, x - shoulder, y);
  shape.lineTo(-x + shoulder, y);
  shape.quadraticCurveTo(-x, y, -x, y - shoulder);
  shape.lineTo(-x, -y + keel);
  shape.quadraticCurveTo(-x, -y, -x + keel, -y);
  return extrude(shape, length);
}

/** Rampa con la parte alta en -x. `curved` la dobla como un techo redondeado. */
export function createSlope(width: number, height: number, depth: number, curved = false): THREE.BufferGeometry {
  const [x, y] = [width / 2, height / 2];
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(x, -y);
  shape.lineTo(x, -y + SLOPE_LIP);
  if (curved) shape.quadraticCurveTo(x * 0.6, y, -x, y);
  else shape.lineTo(-x, y);
  shape.closePath();
  return extrude(shape, depth);
}

/** Arco con techo plano. El hueco es una elipse: en el arco largo no se sale por arriba. */
export function createArch(width: number, height: number, depth: number): THREE.BufferGeometry {
  const [x, y] = [width / 2, height / 2];
  const foot = 0.2;
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(-x, y);
  shape.lineTo(x, y);
  shape.lineTo(x, -y);
  shape.lineTo(x - foot, -y);
  shape.absellipse(0, -y, x - foot, Math.min(x - foot, height - 0.24), 0, Math.PI, false, 0);
  shape.lineTo(-x, -y);
  return extrude(shape, depth, 24);
}

/**
 * Ala con la raíz en +x (en -x si está reflejada). Arriba es plana, para poder construir sobre
 * ella; por debajo se afina hacia la punta.
 */
export function createWing(width: number, height: number, depth: number, swept: boolean, mirrored = false): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(width, height, depth, 24, 2, 6);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const root = 1.2 / width;
  for (let i = 0; i < position.count; i++) {
    const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
    const t = (mirrored ? px + width / 2 : width / 2 - px) / width;
    const thin = Math.min(1, Math.max(0, (t - root) / 0.35));
    const bottom = -height / 2 + thin * height * 0.55;
    const along = (pz + depth / 2) / depth;
    const front = swept ? t * t * depth * 0.14 : 0;
    const chord = depth * (1 - t * t * (swept ? 0.06 : 0.12)) - front;
    // Borde de ataque redondeado
    const nose = Math.max(0, 1 - along / 0.12);
    const top = height / 2 - nose * nose * height * 0.12;
    const y = bottom + ((py + height / 2) / height) * (top - bottom);
    position.setXYZ(i, px, y, -depth / 2 + front + along * chord);
  }
  geometry.computeVertexNormals();
  return geometry;
}
