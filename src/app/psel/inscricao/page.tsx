import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ApplicationForm } from '@/features/selection-process/components/inscription/application-form';
import {
  ApplicationsClosed,
  formatApplicationsDeadline
} from '@/features/selection-process/components/inscription/applications-closed';
import { NoActiveProcess } from '@/features/selection-process/components/inscription/no-active-process';
import { areApplicationsOpen, getActiveProcess } from '@/features/selection-process/lib/api-public';

export const metadata: Metadata = {
  title: 'Inscrição — Watt Consultoria',
  description: 'Candidate-se ao processo seletivo da Watt Consultoria'
};

export default async function PselInscricaoPage() {
  // Render on every request so the page closes as soon as the deadline passes.
  await connection();
  const result = await getActiveProcess();

  if (result.status === 'none') {
    return (
      <div className='mx-auto max-w-2xl px-4 py-8'>
        <NoActiveProcess />
      </div>
    );
  }

  const activeProcess = result.status === 'active' ? result.process : null;

  if (activeProcess && !areApplicationsOpen(activeProcess)) {
    return (
      <div className='mx-auto max-w-2xl px-4 py-8'>
        <ApplicationsClosed deadline={activeProcess.applications_end_at} />
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-2xl px-4 py-8 space-y-6'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Processo Seletivo</h1>
        <p className='text-muted-foreground mt-1 text-sm'>
          Preencha o formulário abaixo para se candidatar. Todos os campos marcados com * são
          obrigatórios.
        </p>
        {activeProcess?.applications_end_at && (
          <p className='mt-2 text-sm font-medium'>
            Inscrições abertas até {formatApplicationsDeadline(activeProcess.applications_end_at)}.
          </p>
        )}
      </div>
      <Alert>
        <AlertTitle>Atenção</AlertTitle>
        <AlertDescription className='text-sm space-y-3 mt-1'>
          <p>Leia atentamente as seguintes informações</p>
          <p>
            O nosso Processo Seletivo será realizado através dessa plataforma experimental que ainda
            está em fase de desenvolvimento e por isso pode apresentar instabilidades, caso encontre
            algum problema, envie um email para o seguinte endereço:{' '}
            <a href='mailto:psel@wattconsultoria.com.br' className='underline font-medium'>
              psel@wattconsultoria.com.br
            </a>
          </p>
          {activeProcess?.edital_url && (
            <p>
              Todas as regras e orientações do nosso Processo Seletivo estão documentadas e podem
              ser consultadas no seguinte edital:{' '}
              <a
                href={activeProcess.edital_url}
                target='_blank'
                rel='noopener noreferrer'
                className='underline font-medium'
              >
                Edital — {activeProcess.title}
              </a>
            </p>
          )}
        </AlertDescription>
      </Alert>
      <ApplicationForm />
    </div>
  );
}
