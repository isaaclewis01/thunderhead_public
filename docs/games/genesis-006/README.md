# GENESIS 006: THE GRID — Implemented prototype

This version preserves Genesis 001–005 and extends Genesis 005's age, inheritance, and juvenile protection mechanics.

## Implemented

- 100×60 toroidal cellular grid, 10×6 districts of 10×10 cells.
- Each district has a deterministic light offset: illuminated if `(37*x + 61*y + floor(generation/12)*7 + ((floor(x/10)*17 + floor(y/10)*29)%100)) % 100 < 65`.
- The center district (district 5,3) can be blacked out for 48 ticks via a button. Blackout overrides illumination until the target generation.
- Living neighboring cells exchange 1 energy unit when the donor has at least 3 more energy than the receiver. Only right and down pairs are considered, in row-major order; each cell participates at most once per tick. No transfer if the recipient is at maximum energy 8. Energy transfers are conservative, and happen after light collection and metabolism, before reproduction.
- District overlay draws stylized towers whose height is proportional to actual live cell count per district (0–100). Tower outline changes to violet when mutants exceed half the district's living cells. This is a data visualization, not an additional simulated structure.
- Birth, death, mutant, juvenile, energy, and transfer counters remain visible. Overlay can be disabled.

## Limitations and test plan

No browser execution test has been performed yet. Verify play/pause, seed, step, blackout, overlay toggle, mobile drawing, and population counts. Compare Genesis 005 and 006 at matching generations, and check that energy exchange alone preserves the sum of energy. The deterministic seed is inherited, but local light and transfers intentionally alter trajectories. Future work: real component connectivity, historical charts, CSV export, and performance profiling.
