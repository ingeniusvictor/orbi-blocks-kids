/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Copia de seguridad: todas las creaciones y las figuras propias en un solo archivo, que un adulto
 * guarda donde quiera y puede traer a otro dispositivo. Traer una copia solo agrega: nunca
 * reemplaza ni borra. Lo que viene en un archivo no es de fiar, así que se revisa campo por campo.
 */

import { getBlockDefinitionById } from '../../data/blockCatalog';
import { Piece } from '../../features/figures/brickwork';
import { MOST_FIGURES, MOST_PIECES, OwnFigure } from '../../features/figures/ownFigures';
import { BlockInstance, BuildProject } from '../../types';

const APP = 'orbi-blocks-kids';
const VERSION = 1;
export const BIGGEST_FILE = 60_000_000;
const MOST_PROJECTS = 500;
const MOST_BLOCKS = 20_000;

export interface Backup { projects: BuildProject[]; figures: OwnFigure[] }
export interface ReadBackup extends Backup { /** Cuántas cosas del archivo no se pudieron leer. */ skipped: number }

export const createBackup = ({ projects, figures }: Backup, now = Date.now()): string =>
  JSON.stringify({ app: APP, version: VERSION, createdAt: now, projects, figures });

export const getBackupName = (now = new Date()): string =>
  `ORBI-Blocks-Kids_copia_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNumber = (value: unknown, most = 1000): value is number => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= most;
const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= most;
const isTime = (value: unknown): value is number => isNumber(value, 1e14) && value >= 0;
const toPoint = (value: unknown) => isObject(value) && isNumber(value.x) && isNumber(value.y) && isNumber(value.z) ? { x: value.x, y: value.y, z: value.z } : undefined;
/** Solo dibujos guardados como imagen: nada de direcciones de internet ni de otro contenido. */
const toImage = (value: unknown) => typeof value === 'string' && value.length < 3_000_000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : undefined;
const toNumbers = (value: unknown): Record<string, number> | undefined => {
  if (!isObject(value)) return undefined;
  const entries = Object.entries(value).filter((entry): entry is [string, number] => entry[0].length < 60 && isNumber(entry[1], 100_000));
  return Object.fromEntries(entries.slice(0, 40));
};

/** `null` si la pieza no existe en este juego o trae algo raro. */
function toPiece(value: unknown): Piece | null {
  if (!isObject(value)) return null;
  const { blockDefinitionId, colorId, x, y, z, rotation, rotationX, rotationY } = value;
  if (!isText(blockDefinitionId, 80) || getBlockDefinitionById(blockDefinitionId)?.id !== blockDefinitionId || !isText(colorId, 40)) return null;
  if (!isNumber(x) || !isNumber(y) || !isNumber(rotation, 360) || (z !== undefined && !isNumber(z))) return null;
  if ([rotationX, rotationY].some(turn => turn !== undefined && !isNumber(turn, 360))) return null;
  const jointValues = toNumbers(value.jointValues);
  return {
    blockDefinitionId, colorId, x, y, z: (z as number | undefined) ?? 0, rotation,
    ...(rotationX ? { rotationX: rotationX as number } : {}), ...(rotationY ? { rotationY: rotationY as number } : {}),
    ...(value.mirrored === true ? { mirrored: true } : {}), ...(jointValues ? { jointValues } : {})
  };
}

function toBlock(value: unknown): BlockInstance | null {
  const piece = toPiece(value);
  if (!piece || !isObject(value) || !isText(value.instanceId, 200)) return null;
  const block: BlockInstance = { ...piece, instanceId: value.instanceId };
  for (const key of ['assemblyId', 'starterBuildType', 'parentPieceInstanceId', 'parentConnectorId', 'childConnectorId', 'connectionType'] as const) {
    const text = value[key];
    if (isText(text, 200)) block[key] = text;
  }
  for (const key of ['createdAt', 'updatedAt', 'zIndex'] as const) {
    const number = value[key];
    if (isTime(number)) block[key] = number;
  }
  if (value.legacyUnverified === true) block.legacyUnverified = true;
  if (isObject(value.functionalState)) {
    block.functionalState = { pieceInstanceId: value.instanceId, jointValues: toNumbers(value.functionalState.jointValues) ?? {}, interactionVersion: 1 };
  }
  return block;
}

/** Una creación entra entera o no entra: con piezas de menos ya no sería la misma. */
function toProject(value: unknown): BuildProject | null {
  if (!isObject(value) || !isText(value.projectId, 200) || !Array.isArray(value.blocks) || value.blocks.length > MOST_BLOCKS) return null;
  const blocks = value.blocks.map(toBlock);
  if (blocks.some(block => !block) || new Set(blocks.map(block => block!.instanceId)).size !== blocks.length) return null;
  if (!isNumber(value.schemaVersion, 100)) return null;
  const project: BuildProject = {
    projectId: value.projectId, title: isText(value.title, 200) ? value.title : 'Mi creación', backgroundId: isText(value.backgroundId, 80) ? value.backgroundId : 'mesa',
    blocks: blocks as BlockInstance[], schemaVersion: value.schemaVersion,
    createdAt: isTime(value.createdAt) ? value.createdAt : Date.now(), updatedAt: isTime(value.updatedAt) ? value.updatedAt : Date.now()
  };
  if (isText(value.scenarioId, 80)) project.scenarioId = value.scenarioId;
  if (isText(value.worldId, 80)) project.worldId = value.worldId;
  if (['standard', 'expanded', 'large', 'canonical-large'].includes(value.tableProfile as string)) project.tableProfile = value.tableProfile as BuildProject['tableProfile'];
  for (const key of ['columns', 'rows', 'tableSizeVersion'] as const) {
    const number = value[key];
    if (isNumber(number, 400) && number > 0) project[key] = number;
  }
  if (value.sizeMigrationApplied === true) project.sizeMigrationApplied = true;
  const [position, target, thumbnail] = [toPoint(value.cameraPosition), toPoint(value.cameraTarget), toImage(value.thumbnailDataUrl)];
  if (position && target) Object.assign(project, { cameraPosition: position, cameraTarget: target });
  if (thumbnail) project.thumbnailDataUrl = thumbnail;
  return project;
}

function toFigure(value: unknown): OwnFigure | null {
  if (!isObject(value) || !isText(value.id, 200) || !Array.isArray(value.pieces) || value.pieces.length < 1 || value.pieces.length > MOST_PIECES) return null;
  const pieces = value.pieces.map(toPiece);
  const photo = toImage(value.photo);
  if (pieces.some(piece => !piece) || !photo) return null;
  return { id: value.id, name: isText(value.name, 60) ? value.name : 'Mi figura', pieces: pieces as Piece[], photo, createdAt: isTime(value.createdAt) ? value.createdAt : Date.now() };
}

/** `null` si el archivo no es una copia de este juego. */
export function readBackup(text: string): ReadBackup | null {
  if (text.length > BIGGEST_FILE) return null;
  let data: unknown;
  try { data = JSON.parse(text); } catch { return null; }
  if (!isObject(data) || data.app !== APP || !isNumber(data.version) || data.version > VERSION || !Array.isArray(data.projects) || !Array.isArray(data.figures)) return null;
  const projects = data.projects.slice(0, MOST_PROJECTS).map(toProject);
  const figures = data.figures.slice(0, MOST_FIGURES).map(toFigure);
  return {
    projects: projects.filter((project): project is BuildProject => !!project),
    figures: figures.filter((figure): figure is OwnFigure => !!figure),
    skipped: data.projects.length + data.figures.length - projects.filter(Boolean).length - figures.filter(Boolean).length
  };
}

const shapeOf = (pieces: readonly Omit<BlockInstance, 'instanceId'>[]) => JSON.stringify(pieces.map(({ blockDefinitionId, colorId, x, y, z, rotation, rotationX, rotationY }) =>
  [blockDefinitionId, colorId, x, y, z || 0, rotation, rotationX || 0, rotationY || 0]));

/**
 * Qué hay que agregar para tener lo de la copia sin perder nada de lo que ya hay. Lo idéntico no se
 * repite. Lo que tiene el mismo origen pero cambió entra como otra creación, con su propio nombre.
 */
export function planImport(backup: Backup, here: Backup, stamp = Date.now().toString(36)): Backup & { repeated: number } {
  let repeated = 0;
  const projects = backup.projects.flatMap((project, i) => {
    const same = here.projects.find(({ projectId }) => projectId === project.projectId);
    if (!same) return [project];
    if (shapeOf(same.blocks) === shapeOf(project.blocks)) { repeated++; return []; }
    return [{ ...project, projectId: `${project.projectId}-${stamp}-${i}`, title: `${project.title} (copia)` }];
  });
  const room = Math.max(0, MOST_FIGURES - here.figures.length);
  const figures = backup.figures.filter(figure => {
    const has = here.figures.some(other => other.id === figure.id || shapeOf(other.pieces) === shapeOf(figure.pieces));
    if (has) repeated++;
    return !has;
  }).slice(0, room);
  return { projects, figures, repeated };
}
