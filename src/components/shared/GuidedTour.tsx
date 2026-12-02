import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, HelpCircle, Pause, Play, Search, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';
import type { ModuleId } from '../../core/types/domain';
import { getSupabaseClient } from '../../core/supabase/client';
import { getModuleTitle, getWorkspaceTraining } from './trainingCatalog';

const TRAINING_VERSION = 'velqora-workspace-training-v2';\n// Reserve a high range in current_step so the existing RLS-protected progress row\n// can distinguish this curriculum from the legacy skippable tour without a schema migration.\nconst TRAINING_STEP_OFFSET = 100000;
type TourStatus = 'not_started' | 'in_progress' | 'completed';
type SavedProgress = { status?: TourStatus; current_step?: number; completed_steps?: string[]; tour_version?: string };

export function GuidedTour({ onSelectModule }: { onSelectModule: (moduleId: ModuleId) => void }) {
  const { user, activeOrganisation, activeRole } = useAuth();
  const lessons = useMemo(
    () => activeOrganisation ? getWorkspaceTraining(activeOrganisation.business_type, activeRole) : [],
    [activeOrganisation?.business_type, activeRole],
  );
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<TourStatus>('not_started');
  const [completed, setCompleted] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState('');
  const [showContents, setShowContents] = useState(false);

  const loadProgress = useCallback(async (): Promise<SavedProgress | null> => {
    if (!user || !activeOrganisation) return null;
    const db = getSupabaseClient() as any;
    if (db) {
      const { data, error } = await db.from('onboarding_tour_progress')
        .select('status,current_step')
        .eq('organization_id', activeOrganisation.id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!error && data) return data as SavedProgress;
    }
    try {
      const raw = window.localStorage.getItem('velqora-training:' + user.id + ':' + activeOrganisation.id);
      return raw ? JSON.parse(raw) as SavedProgress : null;
    } catch { return null; }
  }, [user?.id, activeOrganisation?.id]);

  const persist = useCallback(async (nextStatus: TourStatus, nextStep: number, nextCompleted: string[]) => {
    if (!user || !activeOrganisation) return;
    const durableStep = Math.max(nextStep, nextCompleted.length);
    const payload = {
      organization_id: activeOrganisation.id,
      user_id: user.id,
      status: nextStatus,
      current_step: durableStep,
      completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem('velqora-training:' + user.id + ':' + activeOrganisation.id, JSON.stringify({
        ...payload,
        completed_steps: nextCompleted,
        tour_version: TRAINING_VERSION,
      }));
    } catch { /* storage is optional */ }
    try {
      const db = getSupabaseClient() as any;
      if (db) {
        await db.from('onboarding_tour_progress').upsert({
          ...payload,
          current_step: TRAINING_STEP_OFFSET + durableStep,
        }, { onConflict: 'organization_id,user_id' });
      }
    } catch { /* local progress remains available if the network is unavailable */ }
  }, [user?.id, activeOrganisation?.id]);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    async function load() {
      if (!user || !activeOrganisation) return;
      const saved = await loadProgress();
      if (cancelled) return;
      let local: SavedProgress | null = null;
      try {
        const raw = window.localStorage.getItem('velqora-training:' + user.id + ':' + activeOrganisation.id);
        local = raw ? JSON.parse(raw) as SavedProgress : null;
      } catch { local = null; }
      const hasCurrentVersion = local?.tour_version === TRAINING_VERSION;
      const dbHasCurrentVersion = (saved?.current_step ?? 0) >= TRAINING_STEP_OFFSET;
      const dbCompletedCount = dbHasCurrentVersion
        ? Math.min(Math.max((saved?.current_step ?? TRAINING_STEP_OFFSET) - TRAINING_STEP_OFFSET, 0), lessons.length)
        : 0;
      // Legacy rows use small step numbers. They are deliberately ignored so an old
      // "completed" tour cannot bypass the new full workspace curriculum.
      const nextCompleted = hasCurrentVersion && Array.isArray(local?.completed_steps)
        ? local.completed_steps.filter((id) => lessons.some((item) => item.id === id))
        : dbHasCurrentVersion
          ? lessons.slice(0, dbCompletedCount).map((item) => item.id)
          : [];
      const allDone = lessons.length > 0 && nextCompleted.length === lessons.length &&
        (hasCurrentVersion || (dbHasCurrentVersion && saved?.status === 'completed'));
      const resumeIndex = hasCurrentVersion
        ? Math.min(Math.max(local?.current_step ?? dbCompletedCount, 0), Math.max(lessons.length - 1, 0))
        : Math.min(dbCompletedCount, Math.max(lessons.length - 1, 0));
      setCompleted(nextCompleted);
      setStatus(allDone ? 'completed' : nextCompleted.length > 0 ? 'in_progress' : 'not_started');
      setStep(resumeIndex);
      setOpen(!allDone);
      setReady(true);
    }
    void load();
    return () => { cancelled = true; };
  }, [user?.id, activeOrganisation?.id, lessons.length, loadProgress]);

  useEffect(() => {
    if (!open || !lessons[step]) return;
    const target = document.querySelector<HTMLElement>(`[data-tour="module-${lessons[step].module}"]`);
    target?.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2', 'relative', 'z-40');
    return () => target?.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2', 'relative', 'z-40');
  }, [open, step, lessons]);

  const current = lessons[step];
  const isCurrentDone = Boolean(current && completed.includes(current.id));
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return lessons;
    return lessons.filter((item) => [item.title, item.section, item.why, item.practice, getModuleTitle(item.module)]
      .join(' ').toLowerCase().includes(query));
  }, [lessons, search]);
  const doneCount = completed.length;
  const progressPercent = lessons.length ? Math.round(doneCount / lessons.length * 100) : 0;

  const goTo = (next: number) => {
    const bounded = Math.min(Math.max(next, 0), lessons.length - 1);
    if (bounded > completed.length) return;
    setStep(bounded);
    setShowContents(false);
    const module = lessons[bounded]?.module;
    if (module) onSelectModule(module);
    void persist(status === 'completed' ? 'completed' : 'in_progress', bounded, completed);
  };

  const markComplete = () => {
    if (!current || isCurrentDone) return;
    const nextCompleted = [...completed, current.id];
    setCompleted(nextCompleted);
    const allDone = lessons.every((item) => nextCompleted.includes(item.id));
    const nextStatus: TourStatus = allDone ? 'completed' : 'in_progress';
    setStatus(nextStatus);
    void persist(nextStatus, allDone ? lessons.length - 1 : step + 1, nextCompleted);
  };

  const start = (restart = false) => {
    const currentAlreadyDone = Boolean(lessons[step] && completed.includes(lessons[step].id));
    const nextStep = restart ? 0 : currentAlreadyDone ? Math.min(completed.length, lessons.length - 1) : step;
    if (restart) {
      setCompleted([]);
      setStatus('not_started');
      void persist('not_started', 0, []);
    }
    setStep(nextStep);
    setOpen(true);
    setShowContents(false);
    const module = lessons[nextStep]?.module;
    if (module) onSelectModule(module);
    const nextCompleted = restart ? [] : completed;
    const nextStatus: TourStatus = nextCompleted.length === lessons.length ? 'completed' : 'in_progress';
    setStatus(nextStatus);
    void persist(nextStatus, nextStep, nextCompleted);
  };

  const pause = () => {
    setOpen(false);
    setShowContents(false);
    const nextStatus: TourStatus = completed.length === lessons.length ? 'completed' : completed.length ? 'in_progress' : 'not_started';
    setStatus(nextStatus);
    void persist(nextStatus, step, completed);
  };

  if (!ready || !user || !activeOrganisation || lessons.length === 0) return null;

  return (
    <>
      <button type="button" onClick={() => start(false)} className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#10223c] px-4 py-3 text-xs font-semibold text-white shadow-xl shadow-slate-950/20 hover:bg-[#1b3557] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" aria-label="Open Velqora Training Centre">
        <HelpCircle className="h-4 w-4" /> Help &amp; Training
      </button>
      {open && current && (
        <section role="dialog" aria-modal="false" aria-labelledby="velqora-training-title" className="fixed bottom-20 right-3 z-[80] flex max-h-[min(82vh,760px)] w-[min(31rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:bottom-24 sm:right-5">
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-700"><BookOpen className="h-4 w-4 shrink-0 text-blue-700" /><span className="truncate">Velqora Training Centre · {activeOrganisation.business_type.replaceAll('_', ' ')}</span></div>
            <button type="button" onClick={pause} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Pause training"><Pause className="h-4 w-4" /></button>
          </header>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500"><span>{doneCount} of {lessons.length} lessons completed</span><span>{progressPercent}%</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: progressPercent + '%' }} /></div>
            </div>
            <button type="button" onClick={() => setShowContents((value) => !value)} className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-[11px] font-semibold text-slate-700">{showContents ? 'Lesson' : 'All lessons'}</button>
          </div>
          {showContents ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <label className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2"><Search className="h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search lessons and features…" className="w-full bg-transparent text-sm outline-none" /></label>
              <div className="space-y-1">
                {filtered.map((item) => {
                  const index = lessons.findIndex((candidate) => candidate.id === item.id);
                  const isDone = completed.includes(item.id);
                  return <button key={item.id} type="button" disabled={index > completed.length} onClick={() => goTo(index)} className={'flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 ' + (index === step ? 'bg-blue-50 ring-1 ring-blue-100' : '')}>
                    {isDone ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}
                    <span className="min-w-0"><span className="block text-xs font-semibold text-slate-800">{item.title}</span><span className="mt-1 block text-[11px] text-slate-500">{getModuleTitle(item.module)} · {item.section}</span></span>
                  </button>;
                })}
                {filtered.length === 0 && <p className="px-3 py-6 text-center text-xs text-slate-500">No lessons match that search.</p>}
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
              <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-slate-500"><span>Lesson {step + 1} of {lessons.length}</span><span>{getModuleTitle(current.module)}</span></div>
              <div className="mb-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-800">{current.section}</div>
              <h2 id="velqora-training-title" className="font-display text-xl font-bold tracking-tight text-[#10223c]">{current.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{current.why}</p>
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-800">Follow these steps</p>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-xs leading-5 text-slate-600">{current.instructions.map((instruction, index) => <li key={index}>{instruction}</li>)}</ol>
              </div>
              <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                <p className="text-xs font-semibold text-blue-900">Your task</p>
                <p className="mt-1 text-xs leading-5 text-blue-900">{current.practice}</p>
              </div>
              {current.safety && <div className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" /><p className="text-xs leading-5 text-amber-900">{current.safety}</p></div>}
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 p-3">
                <input id="training-confirm" type="checkbox" checked={isCurrentDone} onChange={markComplete} disabled={isCurrentDone} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                <label htmlFor="training-confirm" className="text-xs leading-5 text-slate-700">I have carried out this task or reviewed the full workflow as instructed. Mark this lesson complete.</label>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-slate-400">Progress is recorded for this user in this workspace. Some actions require a permitted role, a paid feature or a real business transaction; follow the safety notes and never create false records.</p>
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
            <button type="button" onClick={() => start(true)} className="text-[11px] font-semibold text-slate-500 hover:text-slate-900">Restart training</button>
            <div className="flex items-center gap-2">
              {step > 0 && <button type="button" onClick={() => goTo(step - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"><ArrowLeft className="h-3.5 w-3.5" /> Back</button>}
              {step < lessons.length - 1
                ? <button type="button" disabled={!isCurrentDone} onClick={() => goTo(step + 1)} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40">Next lesson <ArrowRight className="h-3.5 w-3.5" /></button>
                : <button type="button" disabled={doneCount !== lessons.length} onClick={() => { setStatus('completed'); setOpen(false); void persist('completed', step, completed); }} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5" /> Complete training</button>}
            </div>
          </footer>
        </section>
      )}
      {!open && status !== 'completed' && (
        <button type="button" onClick={() => start(false)} className="fixed bottom-20 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg hover:bg-slate-50"><Play className="h-3.5 w-3.5" /> Resume training · {doneCount}/{lessons.length}</button>
      )}
    </>
  );
}    try {
      window.localStorage.setItem('velqora-training:' + user.id + ':' + activeOrganisation.id, JSON.stringify({
        ...payload,
        completed_steps: nextCompleted,
        tour_version: TRAINING_VERSION,
      }));
    } catch { /* storage is optional */ }
    try {
      const db = getSupabaseClient() as any;
      if (db) {
        await db.from('onboarding_tour_progress').upsert({ ...payload, current_step: TRAINING_STEP_OFFSET + durableStep }, { onConflict: 'organization_id,user_id' });
      }
    } catch { /* local progress remains available if the network is unavailable */ }
  }, [user?.id, activeOrganisation?.id]);

  const persist = useCallback(async (nextStatus: TourStatus, nextStep: number, nextCompleted: string[]) => {
    if (!user || !activeOrganisation) return;
    const payload = {
      organization_id: activeOrganisation.id,
      user_id: user.id,
      status: nextStatus,
      current_step: nextStep,
      completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    try {
      const db = getSupabaseClient() as any;
      if (db) {
        const { error } = await db.from('onboarding_tour_progress').upsert(payload, { onConflict: 'organization_id,user_id' });
        if (!error) return;
      }
    } catch { /* local progress remains available if the network is unavailable */ }
    try {
      window.localStorage.setItem('velqora-training:' + user.id + ':' + activeOrganisation.id, JSON.stringify({
        ...payload,
        completed_steps: nextCompleted,
      }));
    } catch { /* storage is optional */ }
  }, [user?.id, activeOrganisation?.id]);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    async function load() {
      if (!user || !activeOrganisation) return;
      const saved = await loadProgress();
      if (cancelled) return;
      let local: SavedProgress | null = null;
      try {
        const raw = window.localStorage.getItem('velqora-training:' + user.id + ':' + activeOrganisation.id);
        local = raw ? JSON.parse(raw) as SavedProgress : null;
      } catch { local = null; }
      const hasCurrentVersion = local?.tour_version === TRAINING_VERSION;
      // The database row predates this full training centre. Its old "completed"
      // status must never silently mark the new curriculum as complete.
      const nextCompleted = hasCurrentVersion && Array.isArray(local?.completed_steps)
        ? local.completed_steps.filter((id) => lessons.some((item) => item.id === id))
        : saved?.status === 'in_progress'
          ? lessons.slice(0, Math.min(Math.max(saved.current_step ?? 0, 0), lessons.length)).map((item) => item.id)
          : [];
      const allDone = hasCurrentVersion && lessons.length > 0 && lessons.every((item) => nextCompleted.includes(item.id));
      const resumeIndex = hasCurrentVersion
        ? Math.min(Math.max(local?.current_step ?? saved?.current_step ?? 0, 0), Math.max(lessons.length - 1, 0))
        : Math.min(nextCompleted.length, Math.max(lessons.length - 1, 0));
      setCompleted(nextCompleted);
      setStatus(allDone ? 'completed' : nextCompleted.length > 0 ? 'in_progress' : 'not_started');
      setStep(resumeIndex);
      setOpen(!allDone);
      setReady(true);
    }
    void load();
    return () => { cancelled = true; };
  }, [user?.id, activeOrganisation?.id, lessons.length, loadProgress]);

  useEffect(() => {
    if (!open || !lessons[step]) return;
    const target = document.querySelector<HTMLElement>(`[data-tour="module-${lessons[step].module}"]`);
    target?.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2', 'relative', 'z-40');
    return () => target?.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2', 'relative', 'z-40');
  }, [open, step, lessons]);

  const current = lessons[step];
  const isCurrentDone = Boolean(current && completed.includes(current.id));
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return lessons;
    return lessons.filter((item) => [item.title, item.section, item.why, item.practice, getModuleTitle(item.module)]
      .join(' ').toLowerCase().includes(query));
  }, [lessons, search]);
  const doneCount = completed.length;
  const progressPercent = lessons.length ? Math.round(doneCount / lessons.length * 100) : 0;

  const goTo = (next: number) => {
    const bounded = Math.min(Math.max(next, 0), lessons.length - 1);
    setStep(bounded);
    setShowContents(false);
    const module = lessons[bounded]?.module;
    if (module) onSelectModule(module);
    void persist(status === 'completed' ? 'completed' : 'in_progress', bounded, completed);
  };

  const markComplete = () => {
    if (!current || isCurrentDone) return;
    const nextCompleted = [...completed, current.id];
    setCompleted(nextCompleted);
    const allDone = lessons.every((item) => nextCompleted.includes(item.id));
    const nextStatus: TourStatus = allDone ? 'completed' : 'in_progress';
    setStatus(nextStatus);
    void persist(nextStatus, allDone ? lessons.length - 1 : step + 1, nextCompleted);
  };

  const start = (restart = false) => {
    const nextStep = restart ? 0 : step;
    if (restart) {
      setCompleted([]);
      setStatus('not_started');
      void persist('not_started', 0, []);
    }
    setStep(nextStep);
    setOpen(true);
    setShowContents(false);
    const module = lessons[nextStep]?.module;
    if (module) onSelectModule(module);
    setStatus('in_progress');
    void persist('in_progress', nextStep, restart ? [] : completed);
  };

  const pause = () => {
    setOpen(false);
    setShowContents(false);
    setStatus(completed.length ? 'in_progress' : 'not_started');
    void persist(completed.length ? 'in_progress' : 'not_started', step, completed);
  };

  if (!ready || !user || !activeOrganisation || lessons.length === 0) return null;

  return (
    <>
      <button type="button" onClick={() => start(false)} className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#10223c] px-4 py-3 text-xs font-semibold text-white shadow-xl shadow-slate-950/20 hover:bg-[#1b3557] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" aria-label="Open Velqora Training Centre">
        <HelpCircle className="h-4 w-4" /> Help &amp; Training
      </button>
      {open && current && (
        <section role="dialog" aria-modal="false" aria-labelledby="velqora-training-title" className="fixed bottom-20 right-3 z-[80] flex max-h-[min(82vh,760px)] w-[min(31rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:bottom-24 sm:right-5">
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-700"><BookOpen className="h-4 w-4 shrink-0 text-blue-700" /><span className="truncate">Velqora Training Centre · {activeOrganisation.business_type.replaceAll('_', ' ')}</span></div>
            <button type="button" onClick={pause} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Pause training"><Pause className="h-4 w-4" /></button>
          </header>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500"><span>{doneCount} of {lessons.length} lessons completed</span><span>{progressPercent}%</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: progressPercent + '%' }} /></div>
            </div>
            <button type="button" onClick={() => setShowContents((value) => !value)} className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-[11px] font-semibold text-slate-700">{showContents ? 'Lesson' : 'All lessons'}</button>
          </div>
          {showContents ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <label className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2"><Search className="h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search lessons and features…" className="w-full bg-transparent text-sm outline-none" /></label>
              <div className="space-y-1">
                {filtered.map((item) => {
                  const index = lessons.findIndex((candidate) => candidate.id === item.id);
                  const isDone = completed.includes(item.id);
                  return <button key={item.id} type="button" onClick={() => goTo(index)} className={'flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-50 ' + (index === step ? 'bg-blue-50 ring-1 ring-blue-100' : '')}>
                    {isDone ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />}
                    <span className="min-w-0"><span className="block text-xs font-semibold text-slate-800">{item.title}</span><span className="mt-1 block text-[11px] text-slate-500">{getModuleTitle(item.module)} · {item.section}</span></span>
                  </button>;
                })}
                {filtered.length === 0 && <p className="px-3 py-6 text-center text-xs text-slate-500">No lessons match that search.</p>}
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
              <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-slate-500"><span>Lesson {step + 1} of {lessons.length}</span><span>{getModuleTitle(current.module)}</span></div>
              <div className="mb-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-800">{current.section}</div>
              <h2 id="velqora-training-title" className="font-display text-xl font-bold tracking-tight text-[#10223c]">{current.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{current.why}</p>
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-800">Follow these steps</p>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-xs leading-5 text-slate-600">{current.instructions.map((instruction, index) => <li key={index}>{instruction}</li>)}</ol>
              </div>
              <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                <p className="text-xs font-semibold text-blue-900">Your task</p>
                <p className="mt-1 text-xs leading-5 text-blue-900">{current.practice}</p>
              </div>
              {current.safety && <div className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" /><p className="text-xs leading-5 text-amber-900">{current.safety}</p></div>}
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 p-3">
                <input id="training-confirm" type="checkbox" checked={isCurrentDone} onChange={markComplete} disabled={isCurrentDone} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                <label htmlFor="training-confirm" className="text-xs leading-5 text-slate-700">I have carried out this task or reviewed the full workflow as instructed. Mark this lesson complete.</label>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-slate-400">Progress is recorded for this user in this workspace. Some actions require a permitted role, a paid feature or a real business transaction; follow the safety notes and never create false records.</p>
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
            <button type="button" onClick={() => start(true)} className="text-[11px] font-semibold text-slate-500 hover:text-slate-900">Restart training</button>
            <div className="flex items-center gap-2">
              {step > 0 && <button type="button" onClick={() => goTo(step - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"><ArrowLeft className="h-3.5 w-3.5" /> Back</button>}
              {step < lessons.length - 1
                ? <button type="button" disabled={!isCurrentDone} onClick={() => goTo(step + 1)} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40">Next lesson <ArrowRight className="h-3.5 w-3.5" /></button>
                : <button type="button" disabled={doneCount !== lessons.length} onClick={() => { setStatus('completed'); setOpen(false); void persist('completed', step, completed); }} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5" /> Complete training</button>}
            </div>
          </footer>
        </section>
      )}
      {!open && status !== 'completed' && (
        <button type="button" onClick={() => start(false)} className="fixed bottom-20 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg hover:bg-slate-50"><Play className="h-3.5 w-3.5" /> Resume training · {doneCount}/{lessons.length}</button>
      )}
    </>
  );
}
