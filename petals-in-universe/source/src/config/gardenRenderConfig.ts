export const GARDEN_RENDER_CONFIG = {
  camera: { near: 0.05, far: 300 },
  pixelRatio: { story: 1, low: 1.25, max: 1.5 },
  flowerLod: { nearDistance: 24, farGeometryScale: 0.25, updateDistance: 0.7, chunkCount: 2 },
  quality: {
    low: { terrainSegments: 64, grassCount: 30000, grassSegments: 1, photoCardSegments: { x: 1, y: 1 }, photoStemSegments: 1, farFlowerScale: 0.1 },
    medium: { terrainSegments: 196, grassCount: 100000, grassSegments: 2, photoCardSegments: { x: 2, y: 4 }, photoStemSegments: 6, farFlowerScale: 0.2 },
    high: { terrainSegments: 260, grassCount: 140000, grassSegments: 4, photoCardSegments: { x: 2, y: 6 }, photoStemSegments: 10, farFlowerScale: 0.25 },
  },
} as const;