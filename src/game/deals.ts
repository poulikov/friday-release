/**
 * Shared deal registry for «Сделка с техдолгом» (#26 / #44 / #45).
 * Card styling, HUD widgets, and audio land in later issues.
 */

export type DealId = 'untested' | 'legacyCrutch' | 'fridayEvening' | 'prodCredit';

export type DealCostKind = 'permanent' | 'deferred';

export interface DealDefinition {
  id: DealId;
  name: string;
  /** Immediate boost granted when the deal is taken. */
  benefit: string;
  /** Price paid for the boost. */
  cost: string;
  costKind: DealCostKind;
}

export const DEALS: readonly DealDefinition[] = [
  {
    id: 'untested',
    name: 'Задеплоить без тестов',
    benefit: '+40% урона',
    cost: '-20 к максимальному HP',
    costKind: 'permanent',
  },
  {
    id: 'legacyCrutch',
    name: 'Легаси-костыль',
    benefit: 'дополнительный рывок',
    cost: '+1 элитный враг на каждой 5-й волне',
    costKind: 'permanent',
  },
  {
    id: 'fridayEvening',
    name: 'Выкатить в пятницу вечером',
    benefit: 'удвоенный дроп токенов',
    cost: 'перегревы стоек появляются вдвое чаще',
    costKind: 'permanent',
  },
  {
    id: 'prodCredit',
    name: 'Кредит у прода',
    benefit: 'сразу 2 апгрейда',
    cost: 'через 2 волны приходит усиленная волна «Проценты по долгу»',
    costKind: 'deferred',
  },
];

/** A deal card is offered after every even-numbered wave (2, 4, 6, ...). */
export const DEAL_SPAWN_CADENCE = 2;

/** Token cost of the first card reroll on an upgrade screen. */
export const DEAL_REROLL_BASE_COST = 15;

/** Extra tokens added to the reroll cost after each reroll on the same screen. */
export const DEAL_REROLL_COST_STEP = 10;

/** «Задеплоить без тестов»: player projectile damage multiplier. */
export const UNTESTED_DAMAGE_MUL = 1.4;

/** «Задеплоить без тестов»: max HP reduction. */
export const UNTESTED_MAX_HP_PENALTY = 20;

/** Max HP never drops below this after the untested deal. */
export const UNTESTED_MIN_MAX_HP = 1;

/** Current HP never drops below this from the untested deal itself. */
export const UNTESTED_MIN_HP = 1;

/** «Легаси-костыль»: total dash charges while the deal is active. */
export const LEGACY_CRUTCH_DASH_CHARGES = 2;

/** Default dash charges without «Легаси-костыль». */
export const DEFAULT_DASH_CHARGES = 1;

/** «Легаси-костыль»: extra champion spawned at the start of waves divisible by this. */
export const LEGACY_CRUTCH_ELITE_WAVE_MOD = 5;

export const LEGACY_CRUTCH_ELITE_COUNT = 1;

/** «Выкатить в пятницу вечером»: shard drop count multiplier. */
export const FRIDAY_EVENING_SHARD_MUL = 2;

/** «Выкатить в пятницу вечером»: overheat spawn interval multiplier. */
export const FRIDAY_EVENING_VENT_INTERVAL_MUL = 0.5;

/** «Кредит у прода»: consecutive regular upgrade picks granted immediately. */
export const PROD_CREDIT_EXTRA_PICKS = 2;

/** «Кредит у прода»: payback arrives this many waves after the cleared wave. */
export const PROD_CREDIT_PAYBACK_DELAY = 2;

/** Regular payback wave: kill quota multiplier. */
export const PROD_CREDIT_QUOTA_MUL = 1.3;

/** Regular payback wave: extra champions at wave start. */
export const PROD_CREDIT_REGULAR_ELITES = 2;

/** Boss payback wave: boss HP multiplier. */
export const PROD_CREDIT_BOSS_HP_MUL = 1.25;

/** Boss payback wave: extra champion minions at wave start. */
export const PROD_CREDIT_BOSS_ELITES = 1;

/** Heal applied when any upgrade or deal card is picked. */
export const DEAL_PICK_HEAL = 12;

const DEAL_BY_ID = new Map<DealId, DealDefinition>(DEALS.map((deal) => [deal.id, deal]));

export function getDealById(id: DealId): DealDefinition | undefined {
  return DEAL_BY_ID.get(id);
}

export function getDealDescription(id: DealId): DealDefinition | undefined {
  return getDealById(id);
}

export function listRemainingDeals(taken: ReadonlySet<DealId> | readonly DealId[]): DealDefinition[] {
  const takenIds = taken instanceof Set ? taken : new Set(taken);
  return DEALS.filter((deal) => !takenIds.has(deal.id));
}

export function pickDealToOffer(
  taken: ReadonlySet<DealId> | readonly DealId[],
  rand: () => number,
): DealDefinition | undefined {
  const remaining = listRemainingDeals(taken);
  if (remaining.length === 0) return undefined;
  const idx = Math.min(remaining.length - 1, Math.floor(rand() * remaining.length));
  return remaining[idx];
}

/** Offer a deal on the regular upgrade screen after clearing an even wave. */
export function shouldOfferDealAfterWave(clearedWave: number): boolean {
  return clearedWave > 0 && clearedWave % DEAL_SPAWN_CADENCE === 0;
}

/** Token cost of the next reroll after `rerollsAlreadyDone` rerolls on this screen. */
export function rerollCostForCount(rerollsAlreadyDone: number): number {
  const count = Math.max(0, Math.floor(rerollsAlreadyDone));
  return DEAL_REROLL_BASE_COST + DEAL_REROLL_COST_STEP * count;
}

/** Wave number of «Проценты по долгу» after taking «Кредит у прода» on cleared wave N. */
export function prodCreditPaybackWave(clearedWave: number): number {
  return Math.max(0, Math.floor(clearedWave)) + PROD_CREDIT_PAYBACK_DELAY;
}

export function isLegacyCrutchEliteWave(wave: number): boolean {
  return wave > 0 && wave % LEGACY_CRUTCH_ELITE_WAVE_MOD === 0;
}
