/**
 * Shared deal registry for «Сделка с техдолгом» (#26 / #44).
 * Gameplay effects, card offers, rerolls, and HUD land in later issues.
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
