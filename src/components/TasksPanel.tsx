import React, { useState } from 'react';
import { Pause, Play, Plus, Trash2 } from 'lucide-react';
import { EarningTask, PlatformSettings, TaskCategory } from '../types/admin';
import { formatFc, formatUsd } from '../utils/adminLogic';

interface TasksPanelProps {
  tasks: EarningTask[];
  settings: PlatformSettings;
  onCreateTask: (input: {
    title: string;
    category: TaskCategory;
    rewardUsd: number;
    description: string;
    actionUrl?: string;
    dailyLimit: number;
  }) => void;
  onToggleTask: (taskId: string, active: boolean) => void;
  onDeleteTask: (taskId: string) => void;
}

export const TasksPanel: React.FC<TasksPanelProps> = ({
  tasks,
  settings,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('video');
  const [rewardUsd, setRewardUsd] = useState('0.75');
  const [dailyLimit, setDailyLimit] = useState('500');
  const [actionUrl, setActionUrl] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const categoryLabel = (c: TaskCategory) => {
    if (c === 'video') return 'Vidéo';
    if (c === 'survey') return 'Sondage';
    return 'Test d’appli';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      onCreateTask({
        title,
        category,
        rewardUsd: Number(rewardUsd),
        description,
        actionUrl: actionUrl || undefined,
        dailyLimit: Number(dailyLimit),
      });
      setTitle('');
      setDescription('');
      setActionUrl('');
      setRewardUsd('0.75');
      setDailyLimit('500');
      setFormError('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur de validation.');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Add New Task Form */}
      <section className="xl:col-span-5 bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Ajouter une tâche</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Publiez immédiatement une nouvelle mission dans l’application mobile
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-300">
              Titre de la tâche
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Tester appli Airtel TV"
              className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="task-category" className="block text-xs font-medium text-slate-300">
                Catégorie
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              >
                <option value="video">Vidéo</option>
                <option value="survey">Sondage</option>
                <option value="app_test">Test d’appli</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-reward" className="block text-xs font-medium text-slate-300">
                Gain ($)
              </label>
              <input
                id="task-reward"
                type="number"
                step="0.05"
                min="0.05"
                max="100"
                value={rewardUsd}
                onChange={(e) => setRewardUsd(e.target.value)}
                className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-limit" className="block text-xs font-medium text-slate-300">
                Limite / jour
              </label>
              <input
                id="task-limit"
                type="number"
                min="1"
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm font-mono text-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-url" className="block text-xs font-medium text-slate-300">
              Lien cible (optionnel)
            </label>
            <input
              id="task-url"
              type="url"
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[42px] rounded-lg bg-[#090D0B] border border-white/15 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-desc" className="block text-xs font-medium text-slate-300">
              Consignes pour les utilisateurs
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Expliquez simplement l’action à faire pour gagner..."
              className="w-full rounded-lg bg-[#090D0B] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs text-red-400">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Publier la tâche</span>
          </button>
        </form>
      </section>

      {/* Active & Paused Tasks List */}
      <section className="xl:col-span-7 bg-[#111714] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Tâches disponibles</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tasks.filter((t) => t.active).length} active(s) sur {tasks.length}
            </p>
          </div>
        </div>

        {tasks.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            Aucune tâche configurée. Ajoutez votre première tâche à gauche.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">{task.title}</h3>
                    <span className="text-xs font-mono tabular-nums text-[#22C55E]">
                      {formatUsd(task.rewardUsd)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{task.description}</p>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    {categoryLabel(task.category)} · {formatFc(task.rewardUsd, settings.usdToFcRate)} ·{' '}
                    {task.completionsCount.toLocaleString('fr-FR')} / {task.dailyLimit.toLocaleString('fr-FR')} par jour ·{' '}
                    <span className={task.active ? 'text-[#22C55E]' : 'text-amber-400'}>
                      {task.active ? 'Active' : 'En pause'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id, !task.active)}
                    aria-label={task.active ? `Mettre en pause ${task.title}` : `Activer ${task.title}`}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#17201B] hover:bg-[#1E2A23] border border-white/10 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {task.active ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span>Activer</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Supprimer ${task.title}`}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-[#17201B] hover:bg-red-950/70 border border-white/10 text-red-300 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
