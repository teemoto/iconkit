import type { Diagnostic, IconKitConfig, ValidationResult } from './index.js';

export const PRESET_IDS = [
  'web-favicon',
  'pwa',
  'ios-app-icon',
  'android-app-icon',
  'chrome-extension',
] as const;
export const CURRENT_CONFIG_VERSION = 2 as const;

function hasControlCharacter(value: string): boolean {
  return Array.from(value).some((character) => character.charCodeAt(0) < 32);
}

/** Validates unknown JSON at the adapter boundary; never coerces input values. */
export function validateConfig(
  input: unknown,
): ValidationResult<IconKitConfig> {
  const diagnostics: Diagnostic[] = [];
  const fail = (path: (string | number)[], message: string) =>
    diagnostics.push({
      severity: 'error',
      code: 'CONFIG_INVALID',
      path,
      message,
      suggestion: `Use the version-${CURRENT_CONFIG_VERSION} config reference and correct this field.`,
    });
  const object = (
    value: unknown,
    path: (string | number)[],
    allowed: string[],
  ): Record<string, unknown> => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      fail(path, 'Expected an object.');
      return {};
    }
    const result = value as Record<string, unknown>;
    for (const key of Object.keys(result))
      if (!allowed.includes(key)) fail([...path, key], 'Unknown property.');
    return result;
  };
  const text = (value: unknown, path: (string | number)[]) => {
    if (typeof value !== 'string' || !value.trim())
      fail(path, 'Expected a non-empty string.');
  };
  const color = (value: unknown, path: (string | number)[]) => {
    if (typeof value !== 'string' || !/^#[a-f\d]{6}$/i.test(value))
      fail(path, 'Expected an opaque #RRGGBB color.');
  };
  const range = (value: unknown, path: (string | number)[], max: number) => {
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > max
    )
      fail(path, `Expected a number from 0 to ${max}.`);
  };
  const config = object(
    input,
    [],
    [
      '$schema',
      'version',
      'source',
      'canvas',
      'layers',
      'targets',
      'vectorOutput',
    ],
  );
  if (config.version !== CURRENT_CONFIG_VERSION)
    fail(
      ['version'],
      `Only config version ${CURRENT_CONFIG_VERSION} is supported.`,
    );
  if (
    config.$schema !== undefined &&
    config.$schema !== 'https://iconkit.dev/schemas/iconkit.config.schema.json'
  )
    fail(['$schema'], 'Unrecognized schema URL.');
  const sourceValue = config.source as Record<string, unknown> | undefined;
  const catalog = sourceValue?.kind === 'catalog-icon';
  const source = object(
    config.source,
    ['source'],
    catalog
      ? ['kind', 'catalog', 'catalogVersion', 'id']
      : ['kind', 'path', 'format', 'sha256'],
  );
  if (catalog) {
    if (source.catalog !== 'lucide')
      fail(['source', 'catalog'], 'Only the Lucide catalog is supported.');
    text(source.catalogVersion, ['source', 'catalogVersion']);
    if (
      typeof source.id !== 'string' ||
      !/^lucide:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source.id)
    )
      fail(['source', 'id'], 'Expected a lucide:icon-name identifier.');
  } else {
    if (source.kind !== 'file')
      fail(['source', 'kind'], 'Expected file or catalog-icon.');
    text(source.path, ['source', 'path']);
    if (
      typeof source.path === 'string' &&
      (/^[a-z]:|^[/\\]/i.test(source.path) ||
        source.path.includes('\\') ||
        source.path
          .split('/')
          .some((part) => !part || part === '..' || part === '.') ||
        hasControlCharacter(source.path))
    )
      fail(
        ['source', 'path'],
        'Use a relative path without parent traversal or backslashes.',
      );
    if (source.format !== 'svg' && source.format !== 'png')
      fail(['source', 'format'], 'Expected svg or png.');
    if (
      source.sha256 !== undefined &&
      (typeof source.sha256 !== 'string' ||
        !/^[a-f\d]{64}$/i.test(source.sha256))
    )
      fail(['source', 'sha256'], 'Expected a SHA-256 hex digest.');
  }
  const canvas = object(
    config.canvas,
    ['canvas'],
    ['padding', 'background', 'shape', 'iconColor'],
  );
  range(canvas.padding, ['canvas', 'padding'], 0.4);
  if (canvas.iconColor !== undefined)
    color(canvas.iconColor, ['canvas', 'iconColor']);
  const validateBackground = (value: unknown, path: (string | number)[]) => {
    const type = (value as Record<string, unknown> | undefined)?.type;
    const bg = object(
      value,
      path,
      type === 'solid'
        ? ['type', 'color']
        : type === 'linear-gradient'
          ? ['type', 'from', 'to', 'angle']
          : ['type'],
    );
    if (bg.type === 'solid') color(bg.color, [...path, 'color']);
    else if (bg.type === 'linear-gradient') {
      color(bg.from, [...path, 'from']);
      color(bg.to, [...path, 'to']);
      range(bg.angle, [...path, 'angle'], 359);
      if (!Number.isInteger(bg.angle))
        fail([...path, 'angle'], 'Expected an integer angle.');
    } else if (bg.type !== 'transparent')
      fail([...path, 'type'], 'Unknown background type.');
  };
  validateBackground(canvas.background, ['canvas', 'background']);
  const shapeType = (canvas.shape as Record<string, unknown> | undefined)?.type;
  const shape = object(
    canvas.shape,
    ['canvas', 'shape'],
    shapeType === 'rounded-square' ? ['type', 'cornerRadius'] : ['type'],
  );
  if (shape.type === 'rounded-square')
    range(shape.cornerRadius, ['canvas', 'shape', 'cornerRadius'], 0.5);
  else if (shape.type !== 'square' && shape.type !== 'circle')
    fail(['canvas', 'shape', 'type'], 'Unknown shape.');
  if (
    !Array.isArray(config.layers) ||
    config.layers.length < 1 ||
    config.layers.length > 16
  ) {
    fail(['layers'], 'Use one to 16 composition layers.');
  } else {
    const ids = new Set<string>();
    let artworkCount = 0;
    for (const [index, value] of config.layers.entries()) {
      const path = ['layers', index];
      const type = (value as Record<string, unknown> | undefined)?.type;
      const fields = ['version', 'id', 'type', 'presentation'];
      if (type === 'background') fields.push('paint');
      if (type === 'accent' || type === 'shadow' || type === 'border')
        fields.push('color');
      if (type === 'border') fields.push('width');
      const layer = object(value, path, fields);
      if (layer.presentation !== undefined) {
        const stylePath = [...path, 'presentation'];
        const presentation = object(layer.presentation, stylePath, [
          'x',
          'y',
          'scale',
          'rotation',
          'opacity',
          'visible',
        ]);
        for (const [key, min, max] of [
          ['x', -1, 1],
          ['y', -1, 1],
          ['scale', 0.01, 4],
          ['rotation', -360, 360],
          ['opacity', 0, 1],
        ] as const) {
          const field = presentation[key];
          if (
            field !== undefined &&
            (typeof field !== 'number' ||
              !Number.isFinite(field) ||
              field < min ||
              field > max)
          )
            fail(
              [...stylePath, key],
              `Expected a number from ${min} to ${max}.`,
            );
        }
        if (
          presentation.visible !== undefined &&
          typeof presentation.visible !== 'boolean'
        )
          fail([...stylePath, 'visible'], 'Expected a boolean.');
      }
      if (layer.version !== 1)
        fail([...path, 'version'], 'Only layer version 1 is supported.');
      if (
        typeof layer.id !== 'string' ||
        !/^[a-z][a-z0-9-]{0,31}$/.test(layer.id)
      )
        fail(
          [...path, 'id'],
          'Expected a lowercase layer identifier of up to 32 characters.',
        );
      else if (ids.has(layer.id))
        fail([...path, 'id'], 'Layer identifiers must be unique.');
      else ids.add(layer.id);
      switch (type) {
        case 'mark':
          if (layer.id !== 'mark')
            fail([...path, 'id'], 'Expected the identity mark layer ID.');
          artworkCount += 1;
          break;
        case 'icon':
          artworkCount += 1;
          break;
        case 'background':
          if (index !== 0) fail(path, 'The background layer must be first.');
          validateBackground(layer.paint, [...path, 'paint']);
          break;
        case 'border':
          range(layer.width, [...path, 'width'], 0.2);
          if (layer.width === 0)
            fail([...path, 'width'], 'Border width must be positive.');
          color(layer.color, [...path, 'color']);
          break;
        case 'accent':
        case 'shadow':
          color(layer.color, [...path, 'color']);
          break;
        default:
          fail([...path, 'type'], 'Unknown layer type.');
      }
    }
    if (artworkCount !== 1)
      fail(['layers'], 'Use exactly one icon or identity mark layer.');
  }
  if (
    !Array.isArray(config.targets) ||
    !config.targets.length ||
    config.targets.some((id) => !PRESET_IDS.includes(id)) ||
    new Set(config.targets).size !== config.targets.length
  )
    fail(['targets'], 'Select one or more distinct supported presets.');
  if (
    config.vectorOutput !== undefined &&
    config.vectorOutput !== 'never' &&
    config.vectorOutput !== 'when-vector-safe'
  )
    fail(['vectorOutput'], 'Expected never or when-vector-safe.');
  if (diagnostics.length) return { valid: false, diagnostics };
  return {
    valid: true,
    value: structuredClone(input) as IconKitConfig,
    diagnostics,
  };
}
