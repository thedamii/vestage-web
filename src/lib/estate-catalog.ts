export type EstateMedia = { url: string; alt: string; srcSet?: string; placeholder?: boolean };

type EstatePreset = {
  id: string;
  title: string;
  summary: string;
  type: string;
  location?: string;
  availability: "available" | "sold-out";
  concept?: boolean;
  cover: EstateMedia;
  heroMark?: EstateMedia;
  gallery: EstateMedia[];
  prototypes?: EstateMedia[];
  features: string[];
  sizes?: string[];
};

function asset(folder: string, file: string, alt: string): EstateMedia {
  return { url: "/estates/" + [folder, file].map(encodeURIComponent).join("/"), alt };
}

function amber(file: string, alt: string) {
  return asset("Amber Hills Asokoro Extension", file, alt);
}

const eversteadModels = [
  { file: "3 Bedroom Block of Flats 750SQM", name: "Three-bedroom block of flats", size: "750 m²", views: 2 },
  { file: "3 Bedroom terrace block with attached bq 180sqm", name: "Three-bedroom terrace with attached BQ", size: "180 m²", views: 2 },
  { file: "4 Bedroom fully detached duplex with attached bq 350sqm", name: "Four-bedroom detached duplex with attached BQ", size: "350 m²", views: 3 },
  { file: "5 Bedroom fully detached duplex with attached bq 400sqm", name: "Five-bedroom detached duplex with attached BQ", size: "400 m²", views: 3 },
  { file: "6 Bedroom Fully Detached Duplex with attached BQ 500SQM", name: "Six-bedroom detached duplex with attached BQ", size: "500 m²", views: 2 },
];

const eversteadViews = eversteadModels.map(model =>
  Array.from({ length: model.views }, (_, index) => {
    const view = index + 1;
    const suffix = model.file.startsWith("4 Bedroom") ? "..jpg.jpeg" : ".jpg.jpeg";
    return asset("Everstead Estate II", model.file + " 3D view " + view + suffix, model.name + " · " + model.size + " · view " + view);
  }),
);

function conceptImage(name: string, alt: string): EstateMedia {
  return { url: "/homepage/" + name + "-placeholder.webp", alt, placeholder: true };
}

const courtyard = conceptImage("courtyard", "Illustrative courtyard residence");
const terraces = conceptImage("terraces", "Illustrative garden terrace homes");
const grove = conceptImage("intro", "Illustrative landscaped residential architecture");

export const estateCatalog: EstatePreset[] = [
  {
    id: "amber-hills", title: "Amber Hills Asoroko Extension", location: "Asokoro Extension, Abuja",
    availability: "available", type: "Terraces and detached homes",
    summary: "Explore a collection of contemporary residences in Asokoro Extension. The architectural views show shaded balconies, planted frontages and a choice of terrace and detached designs.",
    cover: amber("IMG_0694.JPEG", "Amber Hills Estate wordmark on gold"),
    heroMark: amber("IMG_0692.PNG", "Amber Hills Estate"),
    gallery: [
      amber("IMG_0687.JPEG", "Terrace homes along the Amber Hills frontage"),
      amber("IMG_0689.JPEG", "Detached home with a shaded upper balcony"),
      amber("IMG_0690.JPEG", "Front elevation of a detached residence"),
    ],
    prototypes: [
      amber("IMG_0741.JPEG", "Detached residence · front approach"),
      amber("IMG_0742.JPEG", "Detached residence · garden elevation"),
    ],
    features: ["Terraced residences", "Detached home designs", "Sheltered balconies", "Landscaped frontages"],
  },
  {
    id: "everstead-estate-ii", title: "Everstead Estate II", availability: "available",
    type: "Flats, terraces and duplexes",
    summary: "Everstead Estate II brings several ways of living into one collection. Compare the three-bedroom flats and terraces with detached duplexes of four, five and six bedrooms.",
    cover: eversteadViews[4][1],
    gallery: eversteadViews.flatMap(views => views.slice(1)),
    prototypes: eversteadViews.map(views => views[0]),
    features: ["Three-bedroom flats", "Three-bedroom terraces", "Detached duplexes", "Attached BQ on selected designs"],
    sizes: eversteadModels.map(model => model.size + " | " + model.name),
  },
  {
    id: "palm-court", title: "Palm Court", availability: "available", concept: true, type: "Courtyard houses",
    summary: "A concept collection of courtyard homes with shaded rooms opening onto small planted gardens.",
    cover: courtyard,
    gallery: [
      { url: "/homepage/about-courtyard.webp", alt: "The garden walk · shade beneath a curved courtyard wall", placeholder: true },
      { url: "/homepage/vestage-courtyard-at-dusk.webp", alt: "At dusk · warm light along the garden-facing rooms", placeholder: true },
    ],
    features: ["Private planted courts", "Sheltered garden walks", "Living rooms opening outdoors"],
  },
  {
    id: "arbour-walk", title: "Arbour Walk", availability: "available", concept: true, type: "Garden terraces",
    summary: "A preview of terrace homes arranged around a shared garden walk, with space for neighbours to meet outdoors.",
    cover: terraces, gallery: [terraces], features: ["Terrace home concept", "Shared garden walk"],
  },
  {
    id: "the-grove", title: "The Grove", availability: "sold-out", concept: true, type: "Detached residences",
    summary: "A concept estate of detached residences where shaded entrances connect the interiors to the landscape.",
    cover: grove, gallery: [grove], features: ["Detached home concept", "Planted entrances"],
  },
];
