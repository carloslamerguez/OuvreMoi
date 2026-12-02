import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import type { SQLiteDatabase } from 'expo-sqlite';

import { insertPhoto, type PhotoOwner } from '@/db/repos/photos';
import { newId } from '@/lib/id';

const MAX_SIDE = 2048;
const PHOTO_DIR = 'photos';

/**
 * Les chemins absolus du bac à sable iOS changent d'une installation à l'autre :
 * on stocke donc un chemin RELATIF ('photos/xxx.jpg') et on le résout à l'affichage.
 */
export function photoUri(relative: string): string {
  return new File(Paths.document, relative).uri;
}

function photoDir(): Directory {
  const dir = new Directory(Paths.document, PHOTO_DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/**
 * Copie locale redimensionnée. Le ré-encodage JPEG par ImageManipulator
 * ne recopie AUCUNE métadonnée EXIF (donc pas de GPS dans le fichier).
 */
async function importImage(
  sourceUri: string,
  width: number,
  height: number,
): Promise<{ relative: string; width: number; height: number }> {
  const ctx = ImageManipulator.manipulate(sourceUri);
  const longest = Math.max(width, height);
  if (longest > MAX_SIDE) {
    ctx.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const img = await ctx.renderAsync();
  const saved = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  const name = `${newId()}.jpg`;
  const dest = new File(photoDir(), name);
  await new File(saved.uri).move(dest);
  return { relative: `${PHOTO_DIR}/${name}`, width: saved.width, height: saved.height };
}

export type PhotoSource = 'camera' | 'library';

/** Ouvre l'appareil photo ou la pellicule, importe la photo, l'enregistre en base. */
export async function addPhoto(
  db: SQLiteDatabase,
  source: PhotoSource,
  owner: { type: PhotoOwner; id: string },
): Promise<string | null> {
  const perm =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(source === 'camera' ? 'Accès à l’appareil photo refusé.' : 'Accès aux photos refusé.');
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };
  const res =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  const imported = await importImage(asset.uri, asset.width, asset.height);
  return insertPhoto(db, { ownerType: owner.type, ownerId: owner.id, uri: imported.relative, ...imported });
}

export function deletePhotoFile(relative: string): void {
  try {
    const f = new File(Paths.document, relative);
    if (f.exists) f.delete();
  } catch {
    // fichier déjà absent : rien à faire
  }
}
