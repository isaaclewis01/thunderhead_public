# First Signal — simulation core

An original game prototype about an unfamiliar intelligence waking inside a machine. Its mechanics are transformation, acoustic resonance, and experimentation. The project borrows broad immersive-sim design principles, not characters, levels, artwork, or code from existing games.

## Run locally

Install a .NET SDK capable of building the .NET 8 target. From this directory:

```sh
dotnet run --project Demo/FirstSignal.Demo.csproj
dotnet run --project Tests/FirstSignal.Tests.csproj
```

No additional NuGet packages, online service, Unity installation, or Thunderhead AI runtime is needed. A first SDK/package restore may require the user's normal local SDK setup; the game itself does not network. The test executable returns a nonzero exit code on failure.

## Design

- **World:** immutable grid terrain, gates, and frequency-specific resonators.
- **Simulation:** deterministic turn-based state machine; validated commands produce state snapshots and events.
- **Resonance:** breadth-first pulse propagation through acoustically connected cells; matching relays latch linked gates open.
- **Forms:** rover enters ducts; walker crosses rough terrain and has longer pulse range.
- **Energy:** bounded resource; pulse and transformation have a cost; waiting recharges, with a bonus at chargers.
- **Presentation:** console debug renderer; input and graphics are independent of the engine.
- **Testing:** dependency-free executable exercising movement, gating, propagation, energy, transformation, replay, and completion.

This is a small discrete simulation, not a full 3D rendering or physics engine. Progression, discovery UI, sound synthesis, save formats, accessibility, and richer simulation rules remain future work. A later graphical client can consume `World`, `Snapshot`, and `StepResult` without rewriting the rules.

## Architectural boundaries

```text
Console / future graphical input
         |
      GameCommand
         |
    Simulation  <-------- World (immutable level data)
         |
      StepResult
       /      \
 Snapshot    Events + pulse reach
       \      /
   Console / future graphical renderer
```

The public Thunderhead prototype can eventually provide an optional hint interface that sees explicitly chosen game state. It does not control deterministic game rules or automatically receive player data.
