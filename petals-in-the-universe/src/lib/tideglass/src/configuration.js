export const defaults = Object.freeze({
  glassSize: 100, glassTint: '#438d78', sandColor: '#e6d4ad', sunlight: 100, speed: 100,
});

const size = { key: 'glassSize', label: 'Glass size', min: 65, max: 135, editorCategory: 'layout' };
const light = { key: 'sunlight', label: 'Sunlight strength', min: 0, max: 160,
  hint: 'Adjust the traveling crest highlight and the refracted light in the shallows.' };
const speed = { key: 'speed', label: 'Drift speed', min: 0, max: 200,
  hint: 'Zero holds the incoming swells and sunlight. The pointer still stirs the water.' };
const ranges = [size, light, speed].map(field => Object.freeze({
  ...field, type: 'range', unit: '%', step: 1, numberInput: true,
}));
const colors = [
  { key: 'glassTint', label: 'Glass tint' },
  { key: 'sandColor', label: 'Sand color' },
].map(field => Object.freeze({ ...field, type: 'color', editorCategory: 'colors' }));

export function normalize(input) {
  const result = { ...defaults };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result;
  for (const { key, min, max } of ranges) {
    const raw = input[key];
    if (typeof raw !== 'number' && !(typeof raw === 'string' && raw.trim())) continue;
    const number = Number(raw);
    if (Number.isFinite(number)) result[key] = Math.max(min, Math.min(max, Math.round(number)));
  }
  for (const { key } of colors) {
    if (typeof input[key] === 'string' && /^#[0-9a-f]{6}$/i.test(input[key])) result[key] = input[key].toLowerCase();
  }
  return result;
}

export const configurationContract = Object.freeze({
  schemaVersion: 1, templateId: 'tideglass', title: 'Tideglass', defaults, normalize, toRuntimeOptions: normalize,
  presets: Object.freeze([]), actions: Object.freeze([]),
  groups: Object.freeze([
    { id: 'layout', title: 'Size & layout', level: 'simple', fields: [ranges[0]] },
    { id: 'colors', title: 'Colors', level: 'simple', fields: colors },
    { id: 'water', title: 'Water & light', level: 'simple', fields: ranges.slice(1) },
  ]),
});
