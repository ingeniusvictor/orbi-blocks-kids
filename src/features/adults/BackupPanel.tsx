/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Copia de seguridad para el adulto: bajar todo a un archivo, o traerlo de vuelta.
 */

import { ChangeEvent, useRef, useState } from 'react';
import { Archive, Download, Upload } from 'lucide-react';
import { OrbiKidsButton } from '../../components/OrbiKidsComponents';
import { BIGGEST_FILE, createBackup, getBackupName, planImport, readBackup } from '../../shared/persistence/backup';
import { getProjects, saveProject } from '../../shared/persistence/indexedDb';
import { keepFigure, loadOwnFigures } from '../figures/ownFigures';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function BackupPanel() {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    setBusy(true);
    try {
      const [projects, figures] = [await getProjects(), await loadOwnFigures()];
      if (projects.length + figures.length === 0) return setMessage({ text: 'Todavía no hay creaciones que guardar.', good: false });
      const url = URL.createObjectURL(new Blob([createBackup({ projects, figures })], { type: 'application/json' }));
      const link = document.createElement('a');
      Object.assign(link, { href: url, download: getBackupName() });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage({ text: `Copia lista: ${count(projects.length, 'creación', 'creaciones')} y ${count(figures.length, 'figura propia', 'figuras propias')}. Guarda el archivo en un lugar seguro.`, good: true });
    } catch {
      setMessage({ text: 'No se pudo hacer la copia. Las creaciones siguen en este dispositivo.', good: false });
    } finally {
      setBusy(false);
    }
  };

  const handleBring = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    setBusy(true);
    try {
      const backup = chosen.size <= BIGGEST_FILE ? readBackup(await chosen.text()) : null;
      if (!backup) return setMessage({ text: 'Ese archivo no es una copia de ORBI Blocks Kids. No se cambió nada.', good: false });
      const plan = planImport(backup, { projects: await getProjects(), figures: await loadOwnFigures() });
      let failed = 0;
      for (const project of plan.projects) if (!await saveProject(project)) failed++;
      for (const figure of plan.figures) if (!await keepFigure(figure)) failed++;
      const lines = [`Se agregaron ${count(plan.projects.length, 'creación', 'creaciones')} y ${count(plan.figures.length, 'figura propia', 'figuras propias')}.`];
      if (plan.repeated > 0) lines.push(`${count(plan.repeated, 'ya estaba', 'ya estaban')} aquí.`);
      if (backup.skipped > 0) lines.push(`${count(backup.skipped, 'no se pudo leer', 'no se pudieron leer')}.`);
      if (failed > 0) lines.push('Falta espacio en el dispositivo: algunas durarán solo hasta cerrar el juego.');
      setMessage({ text: lines.join(' '), good: failed === 0 });
    } catch {
      setMessage({ text: 'No se pudo leer el archivo. No se borró nada.', good: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Copia de seguridad">
      <h2 className="font-display font-bold text-xl text-amber-900 border-b-2 border-amber-100 pb-2 mb-4 flex items-center gap-2">
        <Archive size={20} className="text-emerald-600" />
        <span>Copia de Seguridad</span>
      </h2>
      <p className="text-sm text-amber-900 mb-3">
        Las creaciones viven solo en este dispositivo. Guarda una copia en un archivo para no perderlas, o para llevarlas a otra tableta. Traer una copia agrega: nunca borra lo que ya está.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <OrbiKidsButton color="verde_hoja" size="md" disabled={busy} onClick={() => void handleSave()}><Download size={18} /> Guardar una copia</OrbiKidsButton>
        <OrbiKidsButton color="blanco" size="md" disabled={busy} onClick={() => file.current?.click()}><Upload size={18} /> Traer una copia</OrbiKidsButton>
        <input ref={file} type="file" accept="application/json,.json" aria-label="Archivo de la copia" className="sr-only" tabIndex={-1} onChange={event => void handleBring(event)} />
      </div>
      {message && <p role="status" className={`mt-3 p-3 rounded-2xl text-sm font-bold ${message.good ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-100 text-amber-950'}`}>{message.text}</p>}
    </section>
  );
}
