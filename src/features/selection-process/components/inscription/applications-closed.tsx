import { Icons } from '@/components/icons';

/** Deadline in Brasília time, e.g. "15/03/2027, 23:59". */
export function formatApplicationsDeadline(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo'
  });
}

export function ApplicationsClosed({ deadline }: { deadline?: string | null }) {
  return (
    <div className='flex flex-col items-center justify-center gap-6 py-12 text-center'>
      <div className='flex size-20 items-center justify-center rounded-full bg-muted'>
        <Icons.lock className='size-10 text-muted-foreground' />
      </div>
      <div className='space-y-2'>
        <h2 className='text-2xl font-bold'>Inscrições encerradas</h2>
        <p className='text-muted-foreground max-w-sm text-base'>
          {deadline
            ? `O período de inscrições terminou em ${formatApplicationsDeadline(deadline)}.`
            : 'O período de inscrições deste processo seletivo terminou.'}{' '}
          Fique atento às nossas redes sociais para os próximos processos!
        </p>
      </div>
    </div>
  );
}
