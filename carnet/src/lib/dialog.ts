import { Alert } from 'react-native';

export interface DialogOption {
  label: string;
  destructive?: boolean;
  onPress: () => void;
}

export function notify(title: string, message?: string): void {
  Alert.alert(title, message);
}

/** Confirmation (bouton destructif + Annuler). */
export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void): void {
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

/** Menu d'actions. */
export function chooseAction(title: string, options: DialogOption[]): void {
  Alert.alert(title, undefined, [
    ...options.map((o) => ({ text: o.label, style: o.destructive ? ('destructive' as const) : ('default' as const), onPress: o.onPress })),
    { text: 'Annuler', style: 'cancel' as const },
  ]);
}
