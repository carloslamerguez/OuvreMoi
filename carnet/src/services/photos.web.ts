/**
 * Aperçu navigateur : la photo est réduite (1024 px) puis gardée en data URI dans la base,
 * car le web n'a pas de système de fichiers. Le ré-encodage supprime aussi l'EXIF.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { insertPhoto, type PhotoOwner } from '@/db/repos/photos';

export type PhotoSource = 'camera' | 'library';

export function photoUri(stored: string): string {
  return stored;
}

export async function addPhoto(
  db: SQLiteDatabase,
  source: PhotoSource,
  owner: { type: PhotoOwner; id: string },
): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const res =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 1024) {
    ctx.resize(asset.width >= asset.height ? { width: 1024 } : { height: 1024 });
  }
  const img = await ctx.renderAsync();
  const saved = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.6, base64: true });
  const uri = saved.base64 ? `data:image/jpeg;base64,${saved.base64}` : saved.uri;
  return insertPhoto(db, { ownerType: owner.type, ownerId: owner.id, uri, width: saved.width, height: saved.height });
}

export function deletePhotoFile(_stored: string): void {
  // rien à supprimer : la photo vit dans la base
}
