// Contas do enquadramento: que parte da foto vai para a IA e onde ela aparece na tela.

/** Área em 0..1 de uma imagem, ou em pontos da tela. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Size {
  width: number;
  height: number;
}

export const FRAME = 0.8; // mira parada, em relação à largura da tela (CENTER em pokeIA/src/app.py)
export const WHOLE: Box = { x: 0, y: 0, w: 1, h: 1 };

/** Parte da tela que a IA enxerga: a largura toda, sem as pontas de cima e de baixo, onde ficam o aviso e os botões. */
export function viewOnScreen(screen: Size): Box {
  const h = Math.min(screen.height, (screen.width * 4) / 3);
  return { x: 0, y: (screen.height - h) / 2, w: screen.width, h };
}

/** A mesma parte, em 0..1 da foto. A câmera preenche a tela cortando as sobras, então a foto mostra mais do que se vê. */
export function viewInPhoto(photo: Size, screen: Size): Box {
  if (!screen.width || !screen.height) return WHOLE;
  // celular deitado: a foto sai deitada, mas a tela continua em pé
  const turned = photo.width > photo.height !== screen.width > screen.height;
  const view = viewOnScreen(screen);
  const scale = Math.max((turned ? screen.height : screen.width) / photo.width, (turned ? screen.width : screen.height) / photo.height); // pontos da tela por pixel
  const w = Math.min(1, (turned ? view.h : view.w) / scale / photo.width);
  const h = Math.min(1, (turned ? view.w : view.h) / scale / photo.height);
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** Mira parada no meio de uma área com essas medidas, em 0..1 dela. */
export function centerBox(area: Size): Box {
  const side = Math.min(area.width, area.height) * FRAME;
  const w = side / area.width;
  const h = side / area.height;
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** `inner`, que está em 0..1 de `outer`, nas unidades de `outer`. */
export function inside(outer: Box, inner: Box): Box {
  return { x: outer.x + inner.x * outer.w, y: outer.y + inner.y * outer.h, w: inner.w * outer.w, h: inner.h * outer.h };
}
