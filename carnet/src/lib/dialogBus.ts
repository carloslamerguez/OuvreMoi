/** Canal entre les fonctions de dialogue (web) et le composant DialogHost qui les affiche. */
export interface DialogButton {
  label: string;
  destructive?: boolean;
  cancel?: boolean;
  onPress?: () => void;
}

export interface DialogRequest {
  title: string;
  message?: string;
  buttons: DialogButton[];
}

type Listener = (r: DialogRequest) => void;
let listener: Listener | null = null;

export function setDialogListener(l: Listener | null): void {
  listener = l;
}

export function showDialog(r: DialogRequest): void {
  if (listener) listener(r);
}
