'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import { SelectionProcessRepository } from '@/repositories/selection-process.repository';
import { toUserMessage } from '@/lib/api-client';
import type { SelectionProcess } from '@/types/selection-process';

// Same rule as the API: only http(s) links (the link becomes an <a href>).
const EDITAL_URL_REGEX = /^https?:\/\/\S+$/i;

/** ISO timestamp → yyyy-mm-dd in the browser's timezone (for <input type='date'>). */
function toLocalDate(iso: string): string {
  const d = new Date(iso);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
}

interface ProcessFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  process?: SelectionProcess;
}

export function ProcessFormDialog({ open, onOpenChange, process }: ProcessFormDialogProps) {
  const isEdit = !!process;
  const createMutation = SelectionProcessRepository.useCreateProcess();
  const updateMutation = SelectionProcessRepository.useUpdateProcess();

  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [applicationsEndAt, setApplicationsEndAt] = useState('');
  const [dateError, setDateError] = useState('');
  const [editalUrl, setEditalUrl] = useState('');
  const [showEdital, setShowEdital] = useState(false);
  const [editalError, setEditalError] = useState('');

  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      setTitle(process?.title ?? '');
      setStartsAt(process ? toLocalDate(process.starts_at) : '');
      setEndsAt(process ? toLocalDate(process.ends_at) : '');
      setApplicationsEndAt(
        process?.applications_end_at ? toLocalDate(process.applications_end_at) : ''
      );
      setDateError('');
      setEditalUrl(process?.edital_url ?? '');
      setShowEdital(!!process?.edital_url);
      setEditalError('');
    }
  }, [open, process]);

  function validate(): boolean {
    let valid = true;
    if (!title.trim() || !startsAt || !endsAt) {
      setDateError('Preencha todos os campos obrigatórios.');
      valid = false;
    } else if (new Date(endsAt) <= new Date(startsAt)) {
      setDateError('A data de término deve ser posterior à data de início.');
      valid = false;
    } else if (applicationsEndAt && (applicationsEndAt < startsAt || applicationsEndAt > endsAt)) {
      setDateError('O fim das inscrições deve estar entre o início e o término do processo.');
      valid = false;
    } else {
      setDateError('');
    }
    if (editalUrl.trim() && !EDITAL_URL_REGEX.test(editalUrl.trim())) {
      setEditalError('Informe um link válido, começando com http:// ou https://');
      valid = false;
    } else {
      setEditalError('');
    }
    return valid;
  }

  function handleRemoveEdital() {
    setEditalUrl('');
    setEditalError('');
    setShowEdital(false);
  }

  function handleClose() {
    if (!isPending) onOpenChange(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      title: title.trim(),
      starts_at: new Date(`${startsAt}T00:00:00`).toISOString(),
      ends_at: new Date(`${endsAt}T23:59:59`).toISOString()
    };
    // Inclusive: applications close at the end of the chosen day.
    const applicationsEnd = applicationsEndAt
      ? new Date(`${applicationsEndAt}T23:59:59`).toISOString()
      : null;
    const edital = editalUrl.trim();

    if (isEdit && process) {
      updateMutation.mutate(
        // null removes a link that was cleared in the form
        {
          processId: process.id,
          // null removes a deadline that was cleared in the form
          payload: { ...payload, applications_end_at: applicationsEnd, edital_url: edital || null }
        },
        {
          onSuccess: () => {
            toast.success('Processo atualizado!');
            onOpenChange(false);
          },
          onError: (err) => {
            const msg = toUserMessage(err);
            if (msg.toLowerCase().includes('conflita') || msg.toLowerCase().includes('overlap')) {
              setDateError('O período informado conflita com outro processo seletivo existente.');
            } else {
              toast.error(msg);
            }
          }
        }
      );
    } else {
      const createPayload = {
        ...payload,
        ...(applicationsEnd && { applications_end_at: applicationsEnd }),
        ...(edital && { edital_url: edital })
      };
      createMutation.mutate(createPayload, {
        onSuccess: () => {
          toast.success('Processo criado!');
          onOpenChange(false);
        },
        onError: (err) => {
          const msg = toUserMessage(err);
          if (msg.toLowerCase().includes('conflita') || msg.toLowerCase().includes('overlap')) {
            setDateError('O período informado conflita com outro processo seletivo existente.');
          } else {
            toast.error(msg);
          }
        }
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='w-[min(92vw,480px)]' aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar Processo' : 'Novo Processo Seletivo'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className='space-y-4 pt-1'>
          <div className='space-y-1.5'>
            <Label htmlFor='ps-title'>Título *</Label>
            <Input
              id='ps-title'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='Ex.: Processo Seletivo 2026.2'
            />
          </div>
          <div className='grid grid-cols-2 gap-3'>
            <div className='space-y-1.5'>
              <Label htmlFor='ps-starts'>Início *</Label>
              <Input
                id='ps-starts'
                type='date'
                value={startsAt}
                onChange={(e) => {
                  setStartsAt(e.target.value);
                  setDateError('');
                }}
              />
            </div>
            <div className='space-y-1.5'>
              <Label htmlFor='ps-ends'>Término *</Label>
              <Input
                id='ps-ends'
                type='date'
                value={endsAt}
                onChange={(e) => {
                  setEndsAt(e.target.value);
                  setDateError('');
                }}
              />
            </div>
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='ps-applications-end'>Fim das inscrições</Label>
            <Input
              id='ps-applications-end'
              type='date'
              value={applicationsEndAt}
              min={startsAt || undefined}
              max={endsAt || undefined}
              onChange={(e) => {
                setApplicationsEndAt(e.target.value);
                setDateError('');
              }}
            />
            <p className='text-muted-foreground text-xs'>
              Depois deste dia a página de inscrição fica fechada. Se ficar em branco, as inscrições
              ficam abertas até o término do processo.
            </p>
          </div>
          {dateError && <p className='text-destructive text-sm'>{dateError}</p>}
          {showEdital ? (
            <div className='space-y-1.5'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='ps-edital'>Link do edital</Label>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='text-muted-foreground h-7 px-2 text-xs'
                  onClick={handleRemoveEdital}
                >
                  <Icons.close className='mr-1 size-3.5' />
                  Remover
                </Button>
              </div>
              <Input
                id='ps-edital'
                inputMode='url'
                value={editalUrl}
                onChange={(e) => {
                  setEditalUrl(e.target.value);
                  setEditalError('');
                }}
                placeholder='https://drive.google.com/...'
              />
              {editalError ? (
                <p className='text-destructive text-xs'>{editalError}</p>
              ) : (
                <p className='text-muted-foreground text-xs'>
                  Aparece para os candidatos na página de inscrição. Se for um arquivo do Drive,
                  deixe o compartilhamento como &quot;qualquer pessoa com o link&quot;.
                </p>
              )}
            </div>
          ) : (
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='w-full border-dashed'
              onClick={() => setShowEdital(true)}
            >
              <Icons.link className='mr-2 size-4' />
              Adicionar link do edital
            </Button>
          )}
          <div className='flex justify-end gap-2 pt-1'>
            <Button type='button' variant='outline' disabled={isPending} onClick={handleClose}>
              Cancelar
            </Button>
            <Button type='submit' disabled={isPending}>
              {isPending && <Icons.spinner className='mr-2 size-4 animate-spin' />}
              {isEdit ? 'Salvar' : 'Criar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
