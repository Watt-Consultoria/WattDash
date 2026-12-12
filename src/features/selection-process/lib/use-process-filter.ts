'use client';

import { useMemo, useState } from 'react';
import { SelectionProcessRepository } from '@/repositories/selection-process.repository';
import type { SelectionProcess } from '@/types/selection-process';

export const ALL_PROCESSES = '__all__';

/**
 * The process to show by default: the most recent one that has already started
 * (it may still be running interviews after applications close). Falls back to
 * the newest process when none has started yet.
 */
export function getDefaultProcessId(processes: SelectionProcess[]): string | undefined {
  if (processes.length === 0) return undefined;
  const byStartDesc = processes.toSorted(
    (a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()
  );
  const now = Date.now();
  const started = byStartDesc.find((p) => new Date(p.starts_at).getTime() <= now);
  return (started ?? byStartDesc[0]).id;
}

/**
 * Process filter that starts on the current process instead of "all processes",
 * so opening a tab doesn't load every candidate photo from past processes.
 * `ready` stays false until the process list arrives: gate list queries on it.
 */
export function useProcessFilter() {
  const { data: processes, isError } = SelectionProcessRepository.useProcesses();
  const [choice, setChoice] = useState<string | null>(null);

  const defaultId = useMemo(() => getDefaultProcessId(processes ?? []), [processes]);

  const value = choice ?? defaultId ?? ALL_PROCESSES;
  const processId = value === ALL_PROCESSES ? undefined : value;

  return {
    processes,
    value,
    processId,
    setValue: setChoice,
    ready: processes !== undefined || isError
  };
}
