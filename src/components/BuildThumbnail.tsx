/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { BlockInstance } from '../types';
import { getColorById } from '../data/colorCatalog';
import { getPieceFootprint, getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { Point2D } from '../features/builder/engine/pieceTransform';

interface Face { key: string; points: string; fill: string; shade: number }

const COS_30 = Math.cos(Math.PI / 6);
const project = (p: Point2D, z: number): [number, number] => [(p.x - p.y) * COS_30, (p.x + p.y) / 2 - z];

/** Vista isométrica encuadrada a la construcción, con la huella y rotación reales de cada pieza. */
export function buildThumbnailScene(blocks: BlockInstance[]): { faces: Face[]; viewBox: string } {
  const faces: Face[] = [];
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];

  const toPoints = (corners: [Point2D, number][]) => corners.map(([p, z]) => {
    const [x, y] = project(p, z);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    return `${x.toFixed(3)},${y.toFixed(3)}`;
  }).join(' ');

  // De abajo hacia arriba y del fondo hacia el frente
  const ordered = [...blocks].sort((a, b) => (a.z || 0) - (b.z || 0) || a.x + a.y - (b.x + b.y));
  for (const block of ordered) {
    const fill = getColorById(block.colorId).hex;
    const bottom = block.z || 0;
    const top = bottom + getPlacementProfile(
      block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0
    ).dimensions.h;

    getPieceFootprint(block).forEach((polygon, part) => {
      const key = `${block.instanceId}-${part}`;
      polygon.forEach((p, i) => {
        const q = polygon[(i + 1) % polygon.length];
        const facesViewer = (q.y - p.y) - (q.x - p.x) > 1e-6; // normal exterior hacia +x+y
        if (!facesViewer) return;
        faces.push({
          key: `${key}-side-${i}`, fill, shade: q.y - p.y > p.x - q.x ? 0.28 : 0.14,
          points: toPoints([[p, bottom], [q, bottom], [q, top], [p, top]])
        });
      });
      faces.push({ key: `${key}-top`, fill, shade: 0, points: toPoints(polygon.map(p => [p, top])) });
    });
  }

  if (faces.length === 0) return { faces, viewBox: '0 0 16 12' };

  // Encuadre 4:3 con margen; el tamaño mínimo evita que una sola pieza llene la tarjeta
  const width = Math.max(maxX - minX, ((maxY - minY) * 4) / 3, 5) * 1.2;
  const height = (width * 3) / 4;
  const x = (minX + maxX - width) / 2;
  const y = (minY + maxY - height) / 2;
  return { faces, viewBox: [x, y, width, height].map(n => n.toFixed(3)).join(' ') };
}

export function BuildThumbnail({ blocks, backgroundColor }: { blocks: BlockInstance[]; backgroundColor: string }) {
  const { faces, viewBox } = useMemo(() => buildThumbnailScene(blocks), [blocks]);
  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      className="w-full aspect-[4/3] rounded-2xl border-2 border-gray-300 shadow-inner overflow-hidden"
      style={{ backgroundColor }}
    >
      {faces.map(face => (
        <g key={face.key} strokeLinejoin="round">
          <polygon points={face.points} fill={face.fill} stroke={face.fill} strokeWidth="0.04" />
          <polygon points={face.points} fill="#1e1b4b" fillOpacity={face.shade} stroke="#1e1b4b" strokeOpacity="0.35" strokeWidth="0.04" />
        </g>
      ))}
    </svg>
  );
}
