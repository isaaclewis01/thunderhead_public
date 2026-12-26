# GENESIS 005: FIRST LIGHT

**Status:** Experimental cellular automaton. Built as a new version; GENESIS 001–004 remain unchanged.

## Design principle

“Kids come first” becomes a concrete, testable rule: newborn cells have two generations of protected survival. The metaphor is a design choice for simulated cells, not a claim about real children, biology, consciousness, or an ethical conclusion from the model.

## Inherited baseline

100 × 60 toroidal grid; synchronous updates; deterministic moving 65% light mask; two ordinary light energy units or three mutant units, minus one metabolism per tick, with energy clamped to 0–8. Ordinary survival needs 1–5 neighbors; mutant survival 1–7. Empty sites with exactly three neighbors can reproduce when an eligible neighbor sponsors them, at most once per parent per generation, in row-major target order. Ordinary parents need 3 energy and pay 2, mutant parents need 5 and pay 4; children start with 2 or 3 energy respectively. One mutant is seeded near the center. Mutant status passes to offspring.

## New law: juvenile protection

- Newborns start at **age 0**. Initial seeded and manually painted cells start at **age 3**.
- At ages **0 and 1**, living cells survive regardless of neighbor count or remaining metabolic energy. Energy is floored at **1** during protection. This lasts two update ticks after birth.
- Age increments only on survival, saturating at 65,535. At age 2, standard neighbor and energy survival rules apply.
- Juveniles can sponsor births if they meet the same energy threshold as other cells of their lineage. Protection does not exempt reproduction costs; it only prevents death and maintains a minimum reserve of 1.
- Juveniles are visually highlighted in pale yellow-green (ordinary) or pale pink (mutant).
- The dashboard shows **current juveniles**, current mutants, cumulative births, cumulative mutant births, cumulative deaths, and stored energy.

## Experiment protocol

1. Run GENESIS 004 and 005 from their deterministic seeded states, at equal generation counts.
2. Record population, mutant fraction, and birth/death counts at generations 100, 500, and 1000.
3. Compare the fraction of juveniles, lineage expansion, and whether populations stabilize or fluctuate.
4. Do not infer ecological advantage or genuine evolution from a single run. This is a rule-based model without biological validation.

## Reproducibility and caveats

The seeded layout uses the same pseudorandom generator as GENESIS 004. The new survival rule changes trajectories, so populations need not match. Birth/death counters count simulation transitions, not manual editing. This version is a foundation for further work on age-dependent costs, resources, and measured lineage fitness.
