import type {
  CanvasShape,
  CompositionLayer,
  IconKitConfig,
  LayerPresentation,
} from './index.js';

function backgroundLayer(config: IconKitConfig) {
  const first = config.layers[0];
  return first?.type === 'background' ? first : undefined;
}

export function compositionBackground(config: IconKitConfig) {
  return backgroundLayer(config)?.paint ?? config.canvas.background;
}

function hasTransform({
  x = 0,
  y = 0,
  scale = 1,
  rotation = 0,
}: LayerPresentation) {
  return x !== 0 || y !== 0 || scale !== 1 || rotation % 360 !== 0;
}

function applyPresentation(
  content: string,
  presentation: LayerPresentation = {},
): string {
  const {
    x = 0,
    y = 0,
    scale = 1,
    rotation = 0,
    opacity = 1,
    visible = true,
  } = presentation;
  if (!content || !visible || opacity === 0) return '';
  const transform = hasTransform(presentation)
    ? ` transform="translate(${x} ${y}) translate(0.5 0.5) rotate(${rotation}) scale(${scale}) translate(-0.5 -0.5)"`
    : '';
  const alpha = opacity === 1 ? '' : ` opacity="${opacity}"`;
  return transform || alpha ? `<g${transform}${alpha}>${content}</g>` : content;
}

export function backgroundNeedsWhite(config: IconKitConfig): boolean {
  const presentation = backgroundLayer(config)?.presentation ?? {};
  return (
    compositionBackground(config).type === 'transparent' ||
    presentation.visible === false ||
    (presentation.opacity ?? 1) < 1 ||
    hasTransform(presentation)
  );
}

export function arrangeBackground(
  config: IconKitConfig,
  content: string,
  opaque: boolean,
): string {
  const backdrop =
    opaque && backgroundNeedsWhite(config)
      ? '<rect width="1" height="1" fill="#FFFFFF"/>'
      : '';
  return (
    backdrop + applyPresentation(content, backgroundLayer(config)?.presentation)
  );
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
  const content = (layer: CompositionLayer) => {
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
        return border(shape, layer.color, layer.width, insetBorder ? 0.24 : 0);
    }
  };
  return layers
    .map((layer) => applyPresentation(content(layer), layer.presentation))
    .join('');
}
