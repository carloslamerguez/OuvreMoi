/**
 * Sur le web (et dans l'aperçu hébergé, où alert/confirm sont bloqués),
 * les dialogues sont dessinés par l'appli elle-même (DialogHost).
 */
import type { DialogOption } from './dialog';
import { showDialog } from './dialogBus';

export type { DialogOption } from './dialog';

export function notify(title: string, message?: string): void {
  showDialog({ title, message, buttons: [{ label: 'OK', cancel: true }] });
}

export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void): void {
  showDialog({
    title,
    message,
    buttons: [
      { label: confirmLabel, destructive: true, onPress: onConfirm },
      { label: 'Annuler', cancel: true },
    ],
  });
}

export function chooseAction(title: string, options: DialogOption[]): void {
  showDialog({
    title,
    buttons: [...options.map((o) => ({ label: o.label, destructive: o.destructive, onPress: o.onPress })), { label: 'Annuler', cancel: true }],
  });
}
