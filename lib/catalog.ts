import type { Slot, WishItem } from "./types";

export type Dealbreaker = { id: string; label: string; excludes: string[] };

// A dealbreaker excludes any activity carrying one of its tags.
export const DEALBREAKERS: Dealbreaker[] = [
  { id: "nightlife", label: "No nightlife", excludes: ["nightlife"] },
  { id: "early", label: "No early mornings", excludes: ["early"] },
  { id: "hiking", label: "No long walks or hikes", excludes: ["hiking", "walking"] },
  { id: "seafood", label: "No seafood", excludes: ["seafood"] },
  { id: "crowds", label: "No big crowds", excludes: ["crowds"] },
  { id: "pricey", label: "Nothing pricey ($60+)", excludes: ["pricey"] },
  { id: "museum", label: "No museums", excludes: ["museum"] },
  { id: "alcohol", label: "No drinking-focused plans", excludes: ["alcohol"] },
];

export const PRICEY_AT = 60;

type Raw = {
  id: string;
  label: string;
  area: string;
  slot: Slot;
  alt?: Slot[];
  cost: number;
  fullDay?: boolean;
  tags: string[];
  blurb: string;
  pop: number; // popularity, used only for fillers
  aliases?: string[];
};

const RAW: Raw[] = [
  { id: "castelo", label: "Castelo de São Jorge", area: "Alfama", slot: "morning", alt: ["afternoon"], cost: 13, tags: ["sights", "history", "crowds"], blurb: "Hilltop castle with the best first view of the city.", pop: 9, aliases: ["castle", "sao jorge", "são jorge"] },
  { id: "fado", label: "Fado dinner in Alfama", area: "Alfama", slot: "evening", cost: 55, tags: ["food", "music"], blurb: "Live fado over a Portuguese dinner.", pop: 8, aliases: ["fado", "live music"] },
  { id: "tram28", label: "Tram 28 ride", area: "Baixa", slot: "morning", alt: ["afternoon"], cost: 4, tags: ["sights", "crowds"], blurb: "The classic yellow tram through the old hills.", pop: 7, aliases: ["tram", "yellow tram"] },
  { id: "belem", label: "Belém Tower and Jerónimos Monastery", area: "Belém", slot: "morning", cost: 18, tags: ["sights", "history", "crowds"], blurb: "Two landmarks side by side on the river.", pop: 9, aliases: ["belem", "belém", "jeronimos", "jerónimos", "tower"] },
  { id: "pasteis", label: "Pastéis de Belém tasting", area: "Belém", slot: "afternoon", alt: ["morning"], cost: 7, tags: ["food"], blurb: "Custard tarts from the original bakery.", pop: 8, aliases: ["pastel", "pasteis", "pastéis", "custard tart", "pastry"] },
  { id: "maat", label: "MAAT museum", area: "Belém", slot: "afternoon", cost: 11, tags: ["museum", "art"], blurb: "Riverside art and technology museum with a walkable roof.", pop: 5, aliases: ["maat", "art museum"] },
  { id: "lx", label: "LX Factory and market", area: "Alcântara", slot: "afternoon", cost: 12, tags: ["shopping", "food", "art"], blurb: "Converted factory with shops, studios and cafes.", pop: 7, aliases: ["lx", "lx factory", "market shopping", "shopping"] },
  { id: "timeout", label: "Time Out Market", area: "Baixa", slot: "evening", alt: ["afternoon"], cost: 26, tags: ["food", "crowds"], blurb: "Dozens of food stalls under one roof.", pop: 8, aliases: ["time out", "food hall", "food market"] },
  { id: "barcrawl", label: "Bairro Alto bar crawl", area: "Bairro Alto", slot: "evening", cost: 36, tags: ["nightlife", "alcohol"], blurb: "Street-side bars in the city's late-night district.", pop: 6, aliases: ["bar crawl", "bars", "nightlife", "bairro alto", "pub crawl"] },
  { id: "pinkstreet", label: "Pink Street night out", area: "Baixa", slot: "evening", cost: 40, tags: ["nightlife", "alcohol"], blurb: "Clubs and cocktail bars on the pink-painted street.", pop: 5, aliases: ["pink street", "club", "clubbing", "dancing"] },
  { id: "sunrise", label: "Sunrise at Miradouro da Senhora do Monte", area: "Alfama", slot: "morning", cost: 0, tags: ["views", "early"], blurb: "The highest viewpoint in the city, at first light.", pop: 4, aliases: ["sunrise", "viewpoint at dawn"] },
  { id: "miradouros", label: "Viewpoint hop (miradouros)", area: "Alfama", slot: "afternoon", alt: ["evening"], cost: 6, tags: ["views", "walking"], blurb: "Three viewpoints, one pastry stop, golden-hour light.", pop: 6, aliases: ["viewpoint", "miradouro", "views"] },
  { id: "sintra", label: "Sintra day trip: Pena Palace and Regaleira", area: "Sintra", slot: "morning", fullDay: true, cost: 48, tags: ["sights", "history", "crowds", "walking"], blurb: "Fairytale palaces in the hills, a full day out.", pop: 9, aliases: ["sintra", "pena palace", "pena"] },
  { id: "cascais", label: "Cascais and Boca do Inferno coast day", area: "Cascais", slot: "morning", fullDay: true, cost: 34, tags: ["beach", "views"], blurb: "Seaside town, cliff walks and lunch by the water.", pop: 7, aliases: ["cascais", "boca do inferno", "coast day"] },
  { id: "arrabida", label: "Arrábida hike and kayaking", area: "Arrábida", slot: "morning", fullDay: true, cost: 65, tags: ["hiking", "outdoors", "pricey"], blurb: "Coastal trails and a guided kayak paddle.", pop: 4, aliases: ["arrabida", "arrábida", "hike", "hiking", "kayak", "kayaking"] },
  { id: "beach", label: "Beach afternoon at Costa da Caparica", area: "Costa da Caparica", slot: "afternoon", cost: 16, tags: ["beach"], blurb: "Long sandy beach a short ferry and bus ride away.", pop: 6, aliases: ["beach", "costa da caparica", "caparica", "swim"] },
  { id: "oceanario", label: "Oceanário de Lisboa", area: "Parque das Nações", slot: "morning", cost: 24, tags: ["sights", "crowds"], blurb: "One of Europe's largest aquariums.", pop: 5, aliases: ["aquarium", "oceanario", "oceanário"] },
  { id: "cooking", label: "Bacalhau cooking class", area: "Baixa", slot: "afternoon", cost: 72, tags: ["food", "pricey", "seafood"], blurb: "Hands-on class cooking a Portuguese classic.", pop: 4, aliases: ["cooking class", "cooking", "bacalhau"] },
  { id: "bookshops", label: "Chiado bookshops and coffee", area: "Baixa", slot: "morning", cost: 6, tags: ["shopping", "culture"], blurb: "Historic bookshops and a slow coffee.", pop: 4, aliases: ["bookshop", "books", "chiado", "coffee"] },
  { id: "streetart", label: "Street-art walking tour", area: "Alfama", slot: "morning", alt: ["afternoon"], cost: 16, tags: ["art", "walking"], blurb: "Murals across the old neighborhoods with a local guide.", pop: 6, aliases: ["street art", "murals", "walking tour", "graffiti"] },
  { id: "ramiro", label: "Seafood feast at Cervejaria Ramiro", area: "Baixa", slot: "evening", cost: 52, tags: ["seafood", "food"], blurb: "The city's famous seafood hall, order the prawns.", pop: 8, aliases: ["ramiro", "seafood", "prawns"] },
  { id: "sailing", label: "Sunset sailing on the Tagus", area: "Belém", slot: "evening", cost: 46, tags: ["views", "water"], blurb: "Two hours on the river at golden hour.", pop: 7, aliases: ["sailing", "boat", "sunset cruise", "cruise"] },
  { id: "rooftop", label: "Rooftop sunset drinks", area: "Bairro Alto", slot: "evening", cost: 22, tags: ["views", "alcohol"], blurb: "A rooftop bar with a view over the rooftops.", pop: 7, aliases: ["rooftop", "sunset drinks", "rooftop bar"] },
  { id: "azulejo", label: "National Tile Museum", area: "Alfama", slot: "morning", alt: ["afternoon"], cost: 9, tags: ["museum", "art", "culture"], blurb: "Five centuries of Portuguese tilework.", pop: 4, aliases: ["tile", "tiles", "azulejo", "azulejos"] },
  { id: "cristorei", label: "Cristo Rei ferry and viewpoint", area: "Almada", slot: "afternoon", cost: 11, tags: ["views"], blurb: "Ferry across the river for a skyline view.", pop: 4, aliases: ["cristo rei", "ferry"] },
];

export const LISBON: WishItem[] = RAW.map((r) => {
  const slots = Array.from(new Set<Slot>([r.slot, ...(r.alt ?? [])]));
  const tags = r.cost >= PRICEY_AT && !r.tags.includes("pricey") ? [...r.tags, "pricey"] : r.tags;
  return {
    id: r.id,
    label: r.label,
    area: r.area,
    slot: r.slot,
    slots,
    cost: r.cost,
    fullDay: r.fullDay,
    tags,
    blurb: r.blurb,
  };
});

export const ALIASES: Record<string, string[]> = Object.fromEntries(
  RAW.map((r) => [r.id, [r.label.toLowerCase(), ...(r.aliases ?? [])]]),
);

export const POPULARITY: Record<string, number> = Object.fromEntries(RAW.map((r) => [r.id, r.pop]));

export function catalogFor(destination: string): WishItem[] {
  return /lisbon|lisboa|portugal/i.test(destination) ? LISBON : [];
}

export function allCatalog(): WishItem[] {
  return LISBON;
}
