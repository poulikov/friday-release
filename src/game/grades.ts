/**
 * Incident-grade registry for «Глубокий релиз» (#67).
 * Difficulty still owns multipliers; a grade adds one campaign rule.
 */

export type GradeId = 'sev4' | 'sev3' | 'sev2' | 'sev1';

export const GRADE_IDS: readonly GradeId[] = ['sev4', 'sev3', 'sev2', 'sev1'];

export const DEFAULT_GRADE: GradeId = 'sev4';

export interface GradeSpec {
  id: GradeId;
  sev: string;
  name: string;
  rule: string;
  unlockHint: string;
  medalId: string;
  medalTitle: string;
  medalDesc: string;
  rewardXp: number;
  /** Previous grade that must be won in campaign to unlock this one. */
  unlockedBy: GradeId | null;
}

export const GRADES: readonly GradeSpec[] = [
  {
    id: 'sev4',
    sev: 'SEV-4',
    name: 'Плановый релиз',
    rule: 'Без дополнительных правил',
    unlockHint: 'Открыт сразу',
    medalId: 'win1',
    medalTitle: 'Выживший релиз',
    medalDesc: 'Переживи все 20 волн и победи Техдолг Продакшна',
    rewardXp: 1000,
    unlockedBy: null,
  },
  {
    id: 'sev3',
    sev: 'SEV-3',
    name: 'Эскалация',
    rule: 'С волны 3 на обычных волнах появляется на 1 элитного врага больше',
    unlockHint: 'Победи кампанию на SEV-4',
    medalId: 'winSev3',
    medalTitle: 'Эскалация',
    medalDesc: 'Победи кампанию на грейде SEV-3 «Эскалация»',
    rewardXp: 1200,
    unlockedBy: 'sev4',
  },
  {
    id: 'sev2',
    sev: 'SEV-2',
    name: 'Ночной дежурный',
    rule: 'Боссы атакуют на 15% чаще и в третьей фазе выпускают прицельный веер',
    unlockHint: 'Победи кампанию на SEV-3',
    medalId: 'winSev2',
    medalTitle: 'Ночной дежурный',
    medalDesc: 'Победи кампанию на грейде SEV-2 «Ночной дежурный»',
    rewardXp: 1500,
    unlockedBy: 'sev3',
  },
  {
    id: 'sev1',
    sev: 'SEV-1',
    name: 'Релиз без QA',
    rule: 'Лечение от кофе и апгрейдов −30%, опасности среды наносят на 20% больше урона',
    unlockHint: 'Победи кампанию на SEV-2',
    medalId: 'winSev1',
    medalTitle: 'Релиз без QA',
    medalDesc: 'Победи кампанию на грейде SEV-1 «Релиз без QA»',
    rewardXp: 2000,
    unlockedBy: 'sev2',
  },
];

const GRADE_BY_ID = new Map<GradeId, GradeSpec>(GRADES.map((grade) => [grade.id, grade]));

export const GRADE_ID_SET = new Set<string>(GRADE_IDS);

/** Extra champion on regular SEV-3 waves, starting from this wave. */
export const SEV3_ELITE_FROM_WAVE = 3;
export const SEV3_EXTRA_ELITES = 1;

/** SEV-2 bosses attack this much more often. */
export const SEV2_BOSS_ATTACK_RATE_MUL = 1.15;

/** SEV-1 coffee and upgrade healing multiplier. */
export const SEV1_HEAL_MUL = 0.7;

/** SEV-1 scanner, sector, and overheat damage multiplier. */
export const SEV1_ENV_DAMAGE_MUL = 1.2;

export function isGradeId(value: unknown): value is GradeId {
  return typeof value === 'string' && GRADE_ID_SET.has(value);
}

export function getGrade(id: GradeId): GradeSpec {
  return GRADE_BY_ID.get(id) ?? GRADES[0];
}

export function gradeRank(id: GradeId): number {
  return GRADE_IDS.indexOf(id);
}

export function nextGradeId(id: GradeId): GradeId | null {
  const idx = gradeRank(id);
  return idx >= 0 && idx < GRADE_IDS.length - 1 ? GRADE_IDS[idx + 1] : null;
}

export function isGradeUnlocked(id: GradeId, maxUnlocked: GradeId): boolean {
  return gradeRank(id) <= gradeRank(maxUnlocked);
}

export function unlockedGrades(maxUnlocked: GradeId): GradeId[] {
  return GRADE_IDS.filter((id) => isGradeUnlocked(id, maxUnlocked));
}

export function harderGrade(a: GradeId, b: GradeId): GradeId {
  return gradeRank(a) >= gradeRank(b) ? a : b;
}

export interface VictoryGoalView {
  kind: 'unlocked' | 'next' | 'complete';
  title: string;
  detail: string;
}

const CYCLE_GOAL_TITLE = 'Новый цикл: Релиз v2.0';
const CYCLE_GOAL_DETAIL = 'Продолжи смену: пайплайн начнётся заново на Dev / Local, волны 21+.';

export function buildVictoryGoal(
  newlyUnlocked: GradeId | null,
  medals: readonly string[],
  playedGrade: GradeId = DEFAULT_GRADE,
  gradeAlreadyCleared = false,
): VictoryGoalView {
  if (newlyUnlocked) {
    const grade = getGrade(newlyUnlocked);
    return {
      kind: 'unlocked',
      title: `Открыт грейд ${grade.sev}: ${grade.name}`,
      detail: grade.rule,
    };
  }
  const allCleared = playedGrade === 'sev1' || GRADES.every((grade) => medals.includes(grade.id));
  if (allCleared) {
    return {
      kind: 'complete',
      title: 'Все грейды пройдены',
      detail: CYCLE_GOAL_TITLE,
    };
  }
  if (gradeAlreadyCleared) {
    return {
      kind: 'next',
      title: CYCLE_GOAL_TITLE,
      detail: CYCLE_GOAL_DETAIL,
    };
  }
  const next = GRADES.find((grade) => !medals.includes(grade.id));
  if (next) {
    return {
      kind: 'next',
      title: `Следующая цель: ${next.sev} · ${next.name}`,
      detail: next.rule,
    };
  }
  return {
    kind: 'complete',
    title: 'Все грейды пройдены',
    detail: CYCLE_GOAL_TITLE,
  };
}
