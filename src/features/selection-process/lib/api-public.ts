import type {
  SelectionProcess,
  CreateApplicationPayload,
  AvailableInterviewSlot,
  InterviewBooking,
  BookInterviewPayload
} from '@/types/selection-process';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  if (res.status >= 500) return fallback;
  try {
    const json = await res.json();
    if (typeof json.message === 'string') return json.message;
    if (Array.isArray(json.message)) return json.message.join(', ');
  } catch {}
  return fallback;
}

export const NO_ACTIVE_PROCESS_MESSAGE = 'Não há processo seletivo ativo no momento.';
export const APPLICATIONS_CLOSED_MESSAGE =
  'As inscrições para este processo seletivo estão encerradas.';

export type ActiveProcessResult =
  | { status: 'active'; process: SelectionProcess }
  /** The API answered that no process is running right now. */
  | { status: 'none' }
  /** The API couldn't be reached: the page still renders and the form reports errors. */
  | { status: 'unknown' };

/**
 * The process currently running, if any.
 * Server-side: cached for 5 minutes so every visit doesn't hit the API.
 */
export async function getActiveProcess(): Promise<ActiveProcessResult> {
  try {
    const res = await fetch(`${BASE_URL}/selection-process/active`, {
      next: { revalidate: 300 }
    });
    if (res.status === 404) return { status: 'none' };
    if (!res.ok) return { status: 'unknown' };
    return { status: 'active', process: (await res.json()) as SelectionProcess };
  } catch {
    return { status: 'unknown' };
  }
}

/**
 * Whether applications are still accepted. Rechecks the deadline against the
 * current time because the process data may be cached for a few minutes.
 */
export function areApplicationsOpen(process: SelectionProcess, now = Date.now()): boolean {
  if (!process.applications_open) return false;
  return !process.applications_end_at || now <= Date.parse(process.applications_end_at);
}

export async function submitApplication(
  payload: CreateApplicationPayload
): Promise<{ id: string; created_at: string }> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/selection-process/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente mais tarde.');
  }

  if (!res.ok) {
    // Fixed messages: the form shows a dedicated screen for each of them.
    if (res.status === 404) throw new Error(NO_ACTIVE_PROCESS_MESSAGE);
    if (res.status === 403) throw new Error(APPLICATIONS_CLOSED_MESSAGE);
    let message = 'Ocorreu um erro inesperado. Tente novamente.';
    if (res.status === 409)
      message = 'Já existe uma candidatura com este e-mail neste processo seletivo.';
    message = await parseErrorMessage(res, message);
    throw new Error(message);
  }

  return res.json() as Promise<{ id: string; created_at: string }>;
}

export async function getAvailableInterviewSlots(): Promise<AvailableInterviewSlot[]> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/selection-process/interviews`);
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente mais tarde.');
  }

  if (!res.ok) {
    throw new Error('Não foi possível carregar os horários disponíveis.');
  }

  return res.json() as Promise<AvailableInterviewSlot[]>;
}

export async function bookInterview(payload: BookInterviewPayload): Promise<InterviewBooking> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/selection-process/interviews`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente mais tarde.');
  }

  if (!res.ok) {
    let message = 'Ocorreu um erro inesperado. Tente novamente.';
    if (res.status === 401) message = 'Link inválido ou expirado.';
    if (res.status === 409)
      message = 'Você já possui uma entrevista agendada ou o horário não está mais disponível.';
    message = await parseErrorMessage(res, message);
    throw new Error(message);
  }

  return res.json() as Promise<InterviewBooking>;
}
