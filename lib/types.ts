export type Slot = "morning" | "afternoon" | "evening";

export type Range = { start: string; end: string }; // ISO yyyy-mm-dd, inclusive

export type WishItem = {
  id: string; // catalog id or custom-<slug>
  label: string;
  area: string;
  slot: Slot;
  slots: Slot[];
  cost: number; // per person, USD
  fullDay?: boolean;
  tags: string[];
  blurb?: string;
  custom?: boolean;
};

export type Member = {
  id: string;
  name: string;
  availability: Range[];
  budget: number; // total per person for the trip, excluding flights
  wishlist: WishItem[]; // ordered: index 0 is the top pick
  dealbreakers: string[]; // ids from DEALBREAKERS
  updatedAt: number;
};

export type Trip = {
  id: string;
  name: string;
  destination: string;
  days: number;
  windowStart: string;
  windowEnd: string;
  lodgingPerNight: number;
  foodPerDay: number;
  createdAt: number;
};

export type TripBundle = { trip: Trip; members: Member[] };

export type WindowResult = {
  start: string;
  end: string;
  freeIds: string[]; // free for every day of the trip
  partial: { id: string; days: number }[];
  missingIds: string[]; // not free for the whole trip
  weekendDays: number;
  score: number;
};

export type PlacedItem = {
  item: WishItem;
  wantedBy: string[]; // member ids
  guaranteedFor: string[]; // member ids whose top allowed pick this protects
  filler: boolean;
  why: string[];
};

export type PlanDay = {
  index: number;
  date: string;
  area: string;
  morning?: PlacedItem;
  afternoon?: PlacedItem;
  evening?: PlacedItem;
  fullDay?: PlacedItem;
};

export type Dropped = {
  item: WishItem;
  wantedBy: string[];
  reason: "dealbreaker" | "budget" | "room";
  objectors: string[]; // member ids (dealbreaker only)
  detail: string;
};

export type Fairness = {
  memberId: string;
  attending: boolean;
  included: number;
  total: number;
  topPickIncluded: boolean;
  score: number; // 0..100
};

export type BudgetInfo = {
  groupBudget: number;
  limitingId: string | null;
  headroom: { id: string; extra: number }[];
  baseline: number; // lodging + food per person
  activities: number;
  total: number;
  tooTight: boolean;
};

export type Plan = {
  window: WindowResult;
  attendees: string[];
  days: PlanDay[];
  dropped: Dropped[];
  splitOff: Dropped[]; // blocked by someone's dealbreaker but wanted by others
  fairness: Fairness[];
  budget: BudgetInfo;
  decisions: string[]; // plain-language trade-offs, scripted
};
