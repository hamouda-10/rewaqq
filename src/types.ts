export interface CropTarget {
  cx: number; // 0..1 normalized horizontal center inside 16:9 image
  cy: number; // 0..1 normalized vertical center inside 16:9 image
  zoom: number; // scale multiplier relative to box width
}

export interface Hotspot {
  id: string;
  label: string;
  x: number; // 0..1 inside 16:9 photo
  y: number; // 0..1 inside 16:9 photo
  crop: CropTarget;
  note: string;
}

export type RegionKey =
  | 'all'
  | 'egypt'
  | 'mesopotamia'
  | 'europe'
  | 'islamic'
  | 'asia'
  | 'americas';

export interface Artifact {
  id: string;
  index: number;
  title: string;
  civilization: string;
  era: string;
  yearNumeric: number; // negative for BCE, for timeline sorting
  material: string;
  dimensions: string;
  region: Exclude<RegionKey, 'all'>;
  regionLabel: string;
  originPlace: string;
  discoveryYear: string;
  currentMuseum: string;
  currentCity: string;
  country: string;
  hallWing: string;
  summary: string;
  history: string;
  significance: string;
  image: string;
  focalX: number; // 0..1 position of vitrine inside the 16:9 scene
  focalY: number;
  thumbCrop: CropTarget;
  cardCrop: CropTarget;
  mapPos: {
    x: number; // 0..400 SVG world map coords
    y: number; // 0..190 SVG world map coords
    labelOffsetX?: number;
    labelOffsetY?: number;
    groupWith?: string;
  };
  hotspots: Hotspot[];
}

export type PopoverKind =
  | null
  | 'gallery'
  | 'map'
  | 'timeline'
  | 'quiz'
  | 'saved'
  | 'settings'
  | 'help';

export interface AppSettings {
  hotspots: boolean;
  autoTour: boolean;
  depthParallax: boolean;
  fullRuqaa: boolean;
  glassOpacity: number; // 12..70
}
