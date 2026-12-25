import { File } from 'expo-file-system';
import type { CameraCapturedPicture, PictureRef } from 'expo-camera';
import { ImageManipulator, ImageRef, SaveFormat } from 'expo-image-manipulator';
import { AUTO } from '../config';
import { Box, centerBox, inside, Size, WHOLE } from './framing';

/** Foto na memória. Na web a câmera devolve um endereço (`uri`) em vez da referência. */
export type Photo = PictureRef | ImageRef | CameraCapturedPicture;

/** Uma foto e a parte dela que foi para a IA. */
export interface Frame {
  photo: Photo;
  view: Box; // em 0..1 da foto
  image: string; // base64 enviado
}

/** Apaga uma imagem temporária. O modo automático gera várias por segundo e elas encheriam o cache do celular. */
function discard(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    /* se não der para apagar, o sistema limpa o cache depois */
  }
}

/** Libera a memória da foto na hora, sem esperar o coletor de lixo (cada uma ocupa uns 8 MB). */
export function release(photo: Photo) {
  if ('release' in photo) photo.release();
}

/** Recorta `area` da foto, sem passar de `maxWidth` pixels de largura. */
async function cut(photo: Photo, area: Box, maxWidth: number): Promise<ImageRef> {
  const originX = Math.floor(area.x * photo.width);
  const originY = Math.floor(area.y * photo.height);
  const width = Math.max(1, Math.min(Math.round(area.w * photo.width), photo.width - originX));
  const height = Math.max(1, Math.min(Math.round(area.h * photo.height), photo.height - originY));
  const task = ImageManipulator.manipulate('uri' in photo ? photo.uri : photo).crop({ originX, originY, width, height });
  if (width > maxWidth) task.resize({ width: maxWidth });
  try {
    return await task.renderAsync();
  } finally {
    task.release();
  }
}

async function toBase64(photo: Photo, area: Box, maxWidth: number, compress: number): Promise<string> {
  const ref = await cut(photo, area, maxWidth);
  try {
    const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
    discard(out.uri); // só o base64 interessa
    if (!out.base64) throw new Error('Não consegui preparar a imagem.');
    return out.base64;
  } finally {
    ref.release();
  }
}

export async function toFile(photo: Photo, area: Box): Promise<string> {
  const ref = await cut(photo, area, 1200);
  try {
    return (await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 })).uri;
  } finally {
    ref.release();
  }
}

/** Abre uma imagem salva (galeria ou foto manual). */
export async function open(uri: string): Promise<Photo> {
  const task = ImageManipulator.manipulate(uri);
  try {
    return await task.renderAsync();
  } finally {
    task.release();
  }
}

/** Reduz a parte visível da foto para enviar: a IA não precisa de mais do que isso. */
export async function toFrame(photo: Photo, view: Box = WHOLE): Promise<Frame> {
  return { photo, view, image: await toBase64(photo, view, AUTO.frameWidth, 0.6) };
}

/**
 * O pedaço da foto que a IA analisou: `uri` para mostrar, `image` (base64) para o Acertou/Errou.
 * `crop` vem da resposta da IA: null = não achou o Pokémon e olhou o meio; undefined = API antiga, que olha tudo.
 */
export async function cutOut(frame: Frame, crop: Box | null | undefined): Promise<{ uri: string; image: string }> {
  const { photo, view } = frame;
  const size: Size = { width: photo.width * view.w, height: photo.height * view.h };
  const area = inside(view, crop === undefined ? WHOLE : (crop ?? centerBox(size)));
  const [uri, image] = await Promise.all([toFile(photo, area), toBase64(photo, area, 384, 0.7)]);
  return { uri, image };
}
