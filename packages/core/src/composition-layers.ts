import type { CanvasShape, CompositionLayer, IconKitConfig } from './index.js';

export function compositionBackground(config: IconKitConfig) {
  const first = config.layers[0];
  return first?.type === 'background' ? first.paint : config.canvas.background;
}

function border(
  shape: CanvasShape,
  color: string,
  width: number,
  inset: number,
) {
  const edge = inset + width / 2;
  const size = 1 - 2 * edge;
  const stroke = `fill="none" stroke="${color}" stroke-width="${width}"`;
  if (shape.type === 'circle')
    return `<circle cx="0.5" cy="0.5" r="${size / 2}" ${stroke}/>`;
  const radius =
    shape.type === 'rounded-square'
      ? Math.max(0, shape.cornerRadius - edge)
      : 0;
  return `<rect x="${edge}" y="${edge}" width="${size}" height="${size}" rx="${radius}" ${stroke}/>`;
}

/** Used only after config validation. The background is rendered separately for platform modes. */
export function composeLayerStack(
  layers: readonly CompositionLayer[],
  artwork: string,
  shape: CanvasShape,
  insetBorder: boolean,
): string {
  return layers
    .map((layer) => {
      switch (layer.type) {
        case 'background':
          return '';
        case 'mark':
        case 'icon':
          return artwork;
        case 'accent':
          return `<circle cx="0.68" cy="0.32" r="0.08" fill="${layer.color}"/>`;
        case 'shadow':
          return `<ellipse cx="0.5" cy="0.69" rx="0.24" ry="0.065" fill="${layer.color}" fill-opacity="0.3"/>`;
        case 'border':
          return border(
            shape,
            layer.color,
            layer.width,
            insetBorder ? 0.24 : 0,
          );
      }
    })
    .join('');
}
