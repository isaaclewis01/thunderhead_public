using FirstSignal.Engine;

var tests = new (string Name, Action Run)[]
{
    ("Movement and boundaries", Movement),
    ("Resonance and energy", Resonance),
    ("Form restrictions", Forms),
    ("Occluded pulse and propagation snapshot", Occlusion),
    ("Energy bounds and recharge", Energy),
    ("Invalid actions are atomic", Invalid),
    ("Deterministic replay", Replay),
    ("Exit and terminal state", Finish),
    ("World validation", Validation)
};

int failures = 0;
foreach (var test in tests)
{
    try { test.Run(); Console.WriteLine($"PASS: {test.Name}"); }
    catch (Exception e) { failures++; Console.Error.WriteLine($"FAIL: {test.Name}: {e.Message}"); }
}
Console.WriteLine($"{tests.Length - failures}/{tests.Length} passed.");
return failures == 0 ? 0 : 1;

static void Assert(bool value, string message)
{
    if (!value) throw new InvalidOperationException(message);
}
static void MoveTo(Simulation sim, params Direction[] moves)
{
    foreach (Direction direction in moves)
        Assert(sim.Step(new Move(direction)).Accepted, $"Could not move {direction}");
}
static void Movement()
{
    var s = new Simulation(FirstRoom.Create());
    string before = s.State.Fingerprint();
    Assert(!s.Step(new Move(Direction.North)).Accepted, "Walls must block");
    Assert(s.State.Fingerprint() == before, "Rejected move mutated state");
    MoveTo(s, Direction.East, Direction.East);
    Assert(s.State.Position == new Cell(3, 1) && s.State.Turn == 2, "Unexpected position or turn");
}
static void Resonance()
{
    var s = new Simulation(FirstRoom.Create());
    Assert(s.Step(new Pulse(Frequency.High)).Accepted, "Wrong pulse is still valid");
    Assert(!s.IsGateOpen("first-gate"), "Wrong frequency opened gate");
    StepResult good = s.Step(new Pulse(Frequency.Low));
    Assert(s.IsGateOpen("first-gate"), "Correct frequency did not open gate");
    Assert(good.Events.Any(e => e.Kind == EventKind.GateOpened), "Missing gate event");
    Assert(s.State.Energy == 2 && s.State.Turn == 2, "Energy accounting wrong");
    Assert(!s.Step(new Pulse(Frequency.Low)).Events.Any(e => e.Kind == EventKind.GateOpened),
        "Already-open gate produced duplicate opening event");
}
static void Forms()
{
    var s = new Simulation(FirstRoom.Create());
    MoveTo(s, Direction.South, Direction.South, Direction.South, Direction.East);
    Assert(!s.Step(new Move(Direction.East)).Accepted, "Rover entered rough terrain");
    Assert(s.Step(new Transform()).Accepted, "Failed to transform");
    MoveTo(s, Direction.East);
    Assert(!s.Step(new Transform()).Accepted, "Transformed into rover on rough terrain");
    Assert(!s.Step(new Move(Direction.South)).Accepted, "Walker entered duct");
    MoveTo(s, Direction.West, Direction.South);
    Assert(s.Step(new Transform()).Accepted, "Failed to return to rover");
    MoveTo(s, Direction.East);
    Assert(!s.Step(new Transform()).Accepted, "Walker transformation in duct should fail");
}
static void Occlusion()
{
    var world = new World(new[] { "########", "#S....X#", "########" },
        new[] { new Gate("g", new Cell(3, 1)), new Gate("g2", new Cell(5, 1)) },
        new[] { new Resonator("a", new Cell(2, 1), Frequency.Low, "g"),
                new Resonator("b", new Cell(4, 1), Frequency.Low, "g2") });
    var s = new Simulation(world);
    StepResult first = s.Step(new Pulse(Frequency.Low));
    Assert(s.IsGateOpen("g"), "First gate not opened");
    Assert(!s.IsGateOpen("g2") && !first.PulseReach.Contains(new Cell(4, 1)), "Pulse crossed closed gate");
    MoveTo(s, Direction.East);
    Assert(s.Step(new Pulse(Frequency.Low)).Accepted && s.IsGateOpen("g2"), "Second pulse did not reach relay");
}
static void Energy()
{
    var s = new Simulation(FirstRoom.Create());
    for (int i = 0; i < 3; i++) Assert(s.Step(new Pulse(Frequency.High)).Accepted, "Expected pulse");
    Assert(s.State.Energy == 0, "Energy not exhausted");
    Assert(!s.Step(new Pulse(Frequency.Low)).Accepted, "Pulse with no energy");
    Assert(!s.Step(new Transform()).Accepted, "Transform with no energy");
    Assert(s.Step(new Wait()).Accepted && s.State.Energy == 1, "Wait did not recharge one unit");
    MoveTo(s, Direction.South, Direction.South, Direction.South, Direction.South,
        Direction.East, Direction.East, Direction.East, Direction.East);
    Assert(s.Step(new Wait()).State.Energy == 4, "Charger should restore three units");
    Assert(s.Step(new Wait()).State.Energy == Simulation.MaxEnergy, "Energy exceeded cap");
}
static void Invalid()
{
    var s = new Simulation(FirstRoom.Create());
    string before = s.State.Fingerprint();
    Assert(!s.Step(new Move((Direction)99)).Accepted, "Invalid direction accepted");
    Assert(!s.Step(new Pulse((Frequency)99)).Accepted, "Invalid frequency accepted");
    Assert(s.State.Fingerprint() == before, "Invalid action changed state");
}
static void Replay()
{
    GameCommand[] commands = { new Pulse(Frequency.Low), new Move(Direction.East),
        new Transform(), new Wait(), new Pulse(Frequency.Mid), new Move(Direction.South) };
    var a = Simulation.Replay(FirstRoom.Create(), commands);
    var b = Simulation.Replay(FirstRoom.Create(), commands);
    Assert(a.Select(s => s.State.Fingerprint()).SequenceEqual(b.Select(s => s.State.Fingerprint())), "Replay diverged");
    Assert(a.SelectMany(s => s.Events).SequenceEqual(b.SelectMany(s => s.Events)), "Event sequence diverged");
    Assert(a.SelectMany(s => s.PulseReach).SequenceEqual(b.SelectMany(s => s.PulseReach)), "Pulse sequence diverged");
}
static void Finish()
{
    var s = new Simulation(FirstRoom.Create());
    for (int i = 0; i < 4; i++) MoveTo(s, Direction.East);
    Assert(!s.Step(new Move(Direction.East)).Accepted, "Closed gate allowed movement");
    Assert(s.Step(new Pulse(Frequency.Low)).Accepted, "Pulse failed");
    for (int i = 0; i < 4; i++) MoveTo(s, Direction.East);
    Assert(s.State.Won, "Exit did not complete the room");
    string finished = s.State.Fingerprint();
    Assert(!s.Step(new Wait()).Accepted && s.State.Fingerprint() == finished, "Terminal state changed");
}
static void Validation()
{
    bool rejected = false;
    try { _ = new World(new[] { "S.X", "##" }, Array.Empty<Gate>(), Array.Empty<Resonator>()); }
    catch (ArgumentException) { rejected = true; }
    Assert(rejected, "Nonrectangular world accepted");
    rejected = false;
    try { _ = new World(new[] { "S.X" }, Array.Empty<Gate>(), new[] { new Resonator("a", new Cell(1, 0), Frequency.Mid, "missing") }); }
    catch (ArgumentException) { rejected = true; }
    Assert(rejected, "Dangling gate reference accepted");
}
