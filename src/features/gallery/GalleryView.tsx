/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Play, Copy, Edit3, Trash2, ArrowLeft, Plus, Smile, Calendar, Check, X } from 'lucide-react';
import { OrbiKidsButton, OrbiKidsIconButton, OrbiKidsCard, OrbiKidsModal } from '../../components/OrbiKidsComponents';
import { soundManager } from '../../shared/audio/SoundManager';
import { StorageNotice } from '../../components/StorageNotice';
import { getProjects, saveProject, deleteProject, didProjectReadFail, hasUnsavedProjects, onUnsavedChange, retryUnsavedProjects } from '../../shared/persistence/indexedDb';
import { BuildProject, BlockInstance } from '../../types';
import { getBackgroundById } from '../../data/backgrounds';
import { BuildThumbnail } from '../../components/BuildThumbnail';

interface GalleryViewProps {
  onBack: () => void;
  onOpenProject: (projectId: string) => void;
  onNewProject: () => void;
}

export default function GalleryView({ onBack, onOpenProject, onNewProject }: GalleryViewProps) {
  const [projects, setProjects] = useState<BuildProject[]>([]);
  const [renameProject, setRenameProject] = useState<BuildProject | null>(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [unsaved, setUnsaved] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState<BuildProject | null>(null);

  useEffect(() => {
    loadProjects();
    return onUnsavedChange(() => setUnsaved(hasUnsavedProjects()));
  }, []);

  const loadProjects = async () => {
    const list = await getProjects();
    setProjects(list);
    setUnsaved(hasUnsavedProjects());
    setReadFailed(didProjectReadFail());
  };

  const handleRetrySave = async () => {
    const saved = await retryUnsavedProjects();
    setUnsaved(!saved);
    return saved;
  };

  const handleOpen = (id: string) => {
    soundManager.playPick();
    onOpenProject(id);
  };

  const handleDuplicate = async (project: BuildProject) => {
    soundManager.playSave();
    const duplicated: BuildProject = {
      ...project,
      projectId: `project_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`,
      title: `${project.title} (Copia)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    
    // Deep copy blocks
    duplicated.blocks = project.blocks.map(b => ({
      ...b,
      instanceId: `instance_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`
    }));

    await saveProject(duplicated);
    loadProjects();
  };

  const handleRenameClick = (project: BuildProject) => {
    soundManager.playPick();
    setRenameProject(project);
    setRenameTitle(project.title);
  };

  const handleRenameSave = async () => {
    if (!renameProject) return;
    soundManager.playSave();
    const updated = {
      ...renameProject,
      title: renameTitle.trim() || 'Mi Creación Divertida',
    };
    await saveProject(updated);
    setRenameProject(null);
    loadProjects();
  };

  const handleDeleteClick = (project: BuildProject) => {
    soundManager.playError();
    setDeleteProjectConfirm(project);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteProjectConfirm) return;
    soundManager.playDelete();
    const deleted = await deleteProject(deleteProjectConfirm.projectId);
    setDeleteFailed(!deleted);
    setDeleteProjectConfirm(null);
    loadProjects();
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    
    const isToday = date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();
      
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();
      
    if (isToday) return 'Hoy';
    if (isYesterday) return 'Ayer';
    
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  };

  const renderMiniMap = (project: BuildProject) => (
    <BuildThumbnail blocks={project.blocks} backgroundColor={getBackgroundById(project.backgroundId).bgColor} />
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-sky-50 to-pink-50 p-6 md:p-10 flex flex-col">
      {unsaved && <StorageNotice onRetry={handleRetrySave} className="mx-auto mb-4" />}
      {readFailed && (
        <p role="alert" className="mx-auto mb-4 px-5 py-3 rounded-2xl bg-amber-500 text-amber-950 font-display font-bold text-center">
          No se pudieron abrir las creaciones guardadas. No se borraron: prueba a cerrar y volver a abrir el juego.
        </p>
      )}
      {deleteFailed && (
        <p role="alert" className="mx-auto mb-4 px-5 py-3 rounded-2xl bg-rose-600 text-white font-display font-bold text-center">
          No se pudo borrar. La creación sigue en este dispositivo.
        </p>
      )}
      {/* Header Bar */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between mb-8">
        <OrbiKidsIconButton
          icon={<ArrowLeft size={24} />}
          color="crema"
          onClick={() => {
            soundManager.playPick();
            onBack();
          }}
          aria-label="Volver a Inicio"
        />
        <h1 className="font-display font-black text-3xl md:text-5xl text-indigo-950 flex items-center gap-2">
          <Smile size={36} className="text-amber-400 fill-amber-400" />
          <span>Mis Construcciones</span>
        </h1>
        <OrbiKidsIconButton
          icon={<Plus size={24} />}
          color="verde_hoja"
          onClick={onNewProject}
          aria-label="Nueva creación"
        />
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto w-full flex-1 flex flex-col justify-center">
        {projects.length === 0 ? (
          // Empty State
          <div className="text-center py-16 flex flex-col items-center gap-6">
            <div className="w-48 h-48 bg-amber-100 rounded-full flex items-center justify-center shadow-lg border-4 border-amber-200">
              <span className="text-7xl">🏡</span>
            </div>
            <div>
              <h2 className="font-display font-black text-2xl md:text-3xl text-indigo-900 mb-2">
                ¡Todavía no hay construcciones!
              </h2>
              <p className="text-indigo-800 text-base max-w-sm mx-auto">
                Toca el botón divertido de abajo para abrir tu caja de bloques mágica.
              </p>
            </div>
            <OrbiKidsButton color="verde_hoja" size="lg" onClick={onNewProject}>
              <Plus size={24} />
              <span>¡Vamos a crear una!</span>
            </OrbiKidsButton>
          </div>
        ) : (
          // Grid List
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-12">
            {projects.map((proj) => (
              <OrbiKidsCard key={proj.projectId} color="blanco" borderSize="md" className="flex flex-col gap-4">
                
                {/* Mini map rendering */}
                {renderMiniMap(proj)}

                {/* Project details */}
                <div className="flex flex-col gap-1 px-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-black text-xl text-indigo-950 truncate max-w-[70%]">
                      {proj.title}
                    </h3>
                    <div className="flex items-center gap-1 text-xs font-bold text-indigo-800/70 bg-indigo-50 px-2 py-1 rounded-full">
                      <Calendar size={12} />
                      <span>{formatDate(proj.updatedAt)}</span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-indigo-700/60">
                    {proj.blocks.length} {proj.blocks.length === 1 ? 'bloque' : 'bloques'} colocados
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <OrbiKidsButton
                    color="verde_lima"
                    size="md"
                    onClick={() => handleOpen(proj.projectId)}
                    className="col-span-2 py-3"
                  >
                    <Play size={18} fill="currentColor" />
                    <span>Abrir Caja</span>
                  </OrbiKidsButton>

                  <OrbiKidsIconButton
                    icon={<Copy size={16} />}
                    color="azul_cielo"
                    size="sm"
                    onClick={() => handleDuplicate(proj)}
                    title="Duplicar"
                  />
                  <OrbiKidsIconButton
                    icon={<Edit3 size={16} />}
                    color="amarillo"
                    size="sm"
                    onClick={() => handleRenameClick(proj)}
                    title="Renombrar"
                  />
                  <OrbiKidsIconButton
                    icon={<Trash2 size={16} />}
                    color="coral_rojo"
                    size="sm"
                    onClick={() => handleDeleteClick(proj)}
                    className="col-span-2 mt-1 py-3"
                    title="Eliminar"
                  />
                </div>

              </OrbiKidsCard>
            ))}
          </div>
        )}
      </div>

      {/* RENAME DIALOG */}
      <OrbiKidsModal
        isOpen={renameProject !== null}
        onClose={() => setRenameProject(null)}
        title="Cambiar Nombre"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm font-bold text-amber-900 text-center">
            ¿Cómo quieres llamar a tu súper creación?
          </p>
          <input
            type="text"
            value={renameTitle}
            onChange={(e) => setRenameTitle(e.target.value.substring(0, 24))}
            placeholder="Mi Castillo, Mi Tren..."
            className="w-full px-4 py-3 border-3 border-amber-200 rounded-2xl font-display font-bold text-lg text-amber-950 focus:outline-none focus:border-amber-400 bg-white shadow-inner text-center"
          />
          <div className="flex gap-3 justify-center mt-2">
            <OrbiKidsButton color="verde_hoja" size="md" onClick={handleRenameSave}>
              <Check size={18} />
              <span>Guardar</span>
            </OrbiKidsButton>
            <OrbiKidsButton color="gris_suave" size="md" onClick={() => setRenameProject(null)}>
              <X size={18} />
              <span>Atrás</span>
            </OrbiKidsButton>
          </div>
        </div>
      </OrbiKidsModal>

      {/* DELETE DIALOG */}
      <OrbiKidsModal
        isOpen={deleteProjectConfirm !== null}
        onClose={() => setDeleteProjectConfirm(null)}
        title="¿Borrar Creación?"
      >
        <div className="flex flex-col gap-4 items-center">
          <div className="text-5xl">🗑️</div>
          <p className="text-base font-extrabold text-amber-950 text-center">
            ¿Seguro que quieres borrar <strong className="text-red-500">"{deleteProjectConfirm?.title}"</strong> para siempre?
          </p>
          <div className="flex gap-3 justify-center w-full mt-2">
            <OrbiKidsButton color="coral_rojo" size="md" onClick={handleDeleteConfirm} className="flex-1">
              Sí, Borrar
            </OrbiKidsButton>
            <OrbiKidsButton color="blanco" size="md" onClick={() => setDeleteProjectConfirm(null)} className="flex-1">
              No, Guardar
            </OrbiKidsButton>
          </div>
        </div>
      </OrbiKidsModal>
    </div>
  );
}
