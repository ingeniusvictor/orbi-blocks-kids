/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los dibujos que se mueven al jugar y el lugar donde se construyeron.
 */

import * as THREE from 'three';

type FindPiece = (id: string) => THREE.Object3D | undefined;

/** Dónde estaba cada dibujo antes de empezar a jugar. */
export type RestPlaces = Map<string, THREE.Vector3>;

/** Lo que ya se movió antes conserva su primer lugar, aunque ahora esté estacionado lejos. */
export function rememberPlaces(ids: string[], findPiece: FindPiece, rest: RestPlaces): void {
  ids.forEach(id => {
    const piece = findPiece(id);
    if (piece && !rest.has(id)) rest.set(id, piece.position.clone());
  });
}

/** Devuelve cada dibujo a su lugar exacto de construcción. */
export function restorePlaces(rest: RestPlaces, findPiece: FindPiece): void {
  rest.forEach((place, id) => {
    const piece = findPiece(id);
    if (!piece) return;
    piece.position.copy(place);
    piece.rotation.set(0, 0, 0);
    piece.traverse(part => { if (part.userData.isMotionWheel) part.rotation.set(0, 0, 0); });
  });
  rest.clear();
}
