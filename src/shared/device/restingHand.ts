/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manos pequeñas: al construir, la palma o la otra mano suelen quedar apoyadas en la pantalla.
 * Un dedo quieto no cuenta. Solo dos dedos que se mueven a la vez mueven la cámara.
 */

/** Cuánto se mueve un dedo, en puntos, para contar como intencional. */
const MOVED = 14;

export class RestingHand {
  private fingers = new Map<number, { x: number; y: number; moved: boolean }>();

  down(id: number, x: number, y: number): void {
    this.fingers.set(id, { x, y, moved: false });
  }

  /** `true` cuando con este movimiento ya son dos los dedos que se mueven. */
  move(id: number, x: number, y: number): boolean {
    const finger = this.fingers.get(id);
    if (!finger) return false;
    finger.moved ||= Math.hypot(x - finger.x, y - finger.y) > MOVED;
    return this.moving >= 2;
  }

  up(id: number): void {
    this.fingers.delete(id);
  }

  /** Empieza un toque nuevo: de los dedos anteriores no llegó el aviso de soltar. */
  clear(): void {
    this.fingers.clear();
  }

  has(id: number): boolean {
    return this.fingers.has(id);
  }

  get size(): number {
    return this.fingers.size;
  }

  /** ¿Los demás dedos están solo apoyados? */
  areOthersResting(id: number): boolean {
    return [...this.fingers].every(([other, finger]) => other === id || !finger.moved);
  }

  isMoving(id: number): boolean {
    return !!this.fingers.get(id)?.moved;
  }

  private get moving(): number {
    return [...this.fingers.values()].filter(finger => finger.moved).length;
  }
}
