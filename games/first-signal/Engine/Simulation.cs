namespace FirstSignal.Engine;

public abstract record GameCommand;
public sealed record Move(Direction Direction) : GameCommand;
public sealed record Transform : GameCommand;
public sealed record Pulse(Frequency Frequency) : GameCommand;
public sealed record Wait : GameCommand;

public enum EventKind { Moved, Transformed, PulseEmitted, GateOpened, Waited, Rejected, Won }
public sealed record GameEvent(EventKind Kind, string Message);
public sealed record Snapshot(Cell Position, Form Form, int Energy, int Turn, bool Won, IReadOnlyList<string> OpenGates)
{
    // Stable, comparison-friendly state for deterministic replay checks.
    public string Fingerprint() =>
        $"{Position.X},{Position.Y}|{Form}|{Energy}|{Turn}|{Won}|" +
        string.Join(",", OpenGates.Select(id => $"{id.Length}:{id}"));
}

public sealed record StepResult(bool Accepted, Snapshot State, IReadOnlyList<GameEvent> Events, IReadOnlyList<Cell> PulseReach);

/// <summary>Turn-based deterministic game rules, independent of input, rendering and I/O.</summary>
public sealed class Simulation
{
    public const int MaxEnergy = 6;
    public const int TransformCost = 1;
    public const int PulseCost = 2;

    private static readonly (int dx, int dy)[] Cardinal = { (0, -1), (1, 0), (0, 1), (-1, 0) };
    private readonly HashSet<string> _open = new(StringComparer.Ordinal);
    private Cell _position;
    private Form _form = Form.Rover;
    private int _energy = MaxEnergy;
    private int _turn;
    private bool _won;

    public World World { get; }
    public Simulation(World world)
    {
        World = world ?? throw new ArgumentNullException(nameof(world));
        _position = world.Start;
    }

    public Snapshot State => new(_position, _form, _energy, _turn, _won,
        Array.AsReadOnly(_open.OrderBy(id => id, StringComparer.Ordinal).ToArray()));

    public bool IsGateOpen(string id) => _open.Contains(id);

    public StepResult Step(GameCommand command)
    {
        if (_won) return Reject("The room is complete.");
        var events = new List<GameEvent>();
        var reached = new List<Cell>();
        switch (command)
        {
            case Move move:
                if (!Enum.IsDefined(move.Direction))
                    return Reject("Unknown movement direction.");
                var (dx, dy) = Cardinal[(int)move.Direction];
                Cell destination = _position.Offset(dx, dy);
                if (!CanEnter(destination, _form))
                    return Reject("Movement blocked.");
                _position = destination;
                events.Add(new(EventKind.Moved, $"Moved to {destination.X},{destination.Y}."));
                break;

            case Transform:
                if (_energy < TransformCost) return Reject("Insufficient energy to transform.");
                Form newForm = _form == Form.Rover ? Form.Walker : Form.Rover;
                if (!CanEnter(_position, newForm))
                    return Reject("Not enough clearance for that form.");
                _form = newForm;
                _energy -= TransformCost;
                events.Add(new(EventKind.Transformed, $"Changed to {_form}."));
                break;

            case Pulse pulse:
                if (!Enum.IsDefined(pulse.Frequency)) return Reject("Unknown frequency.");
                if (_energy < PulseCost) return Reject("Insufficient energy to emit a pulse.");
                // Calculate propagation before changing gates. A gate that opens now
                // cannot affect this pulse's reach, only future actions.
                reached = CalculatePulse(_form == Form.Rover ? 3 : 4);
                _energy -= PulseCost;
                events.Add(new(EventKind.PulseEmitted, $"{pulse.Frequency} pulse reached {reached.Count} cells."));
                foreach (Cell p in reached)
                {
                    Resonator? relay = World.ResonatorAt(p);
                    if (relay is not null && relay.Frequency == pulse.Frequency && _open.Add(relay.GateId))
                        events.Add(new(EventKind.GateOpened, $"Gate {relay.GateId} opened."));
                }
                break;

            case Wait:
                int gain = World.At(_position) == Terrain.Charger ? 3 : 1;
                int previous = _energy;
                _energy = Math.Min(MaxEnergy, _energy + gain);
                events.Add(new(EventKind.Waited, $"Recovered {_energy - previous} energy."));
                break;

            default:
                return Reject("Unknown action.");
        }

        _turn++;
        if (_position == World.Exit)
        {
            _won = true;
            events.Add(new(EventKind.Won, "First signal restored."));
        }
        return new(true, State, events.AsReadOnly(), reached.AsReadOnly());
    }

    private StepResult Reject(string message) => new(false, State,
        Array.AsReadOnly(new[] { new GameEvent(EventKind.Rejected, message) }),
        Array.Empty<Cell>());

    private bool BlocksSignal(Cell p)
    {
        if (!World.Contains(p) || World.At(p) == Terrain.Wall) return true;
        Gate? gate = World.GateAt(p);
        return gate is not null && !_open.Contains(gate.Id);
    }

    private bool CanEnter(Cell p, Form form)
    {
        if (BlocksSignal(p)) return false;
        return World.At(p) switch
        {
            Terrain.Rough => form == Form.Walker,
            Terrain.Duct => form == Form.Rover,
            _ => true
        };
    }

    // Breadth-first propagation along traversable acoustic paths.
    // In this prototype every non-blocking cell costs one unit of range.
    // Movement restrictions do not block sound: pulses travel through both ducts and rough terrain.
    private List<Cell> CalculatePulse(int range)
    {
        var seen = new HashSet<Cell> { _position };
        var queue = new Queue<(Cell p, int distance)>();
        var result = new List<Cell>();
        queue.Enqueue((_position, 0));
        while (queue.Count > 0)
        {
            var (p, distance) = queue.Dequeue();
            result.Add(p);
            if (distance == range) continue;
            foreach (var (dx, dy) in Cardinal)
            {
                Cell next = p.Offset(dx, dy);
                if (!BlocksSignal(next) && seen.Add(next))
                    queue.Enqueue((next, distance + 1));
            }
        }
        return result;
    }

    public static IReadOnlyList<StepResult> Replay(World world, IEnumerable<GameCommand> commands)
    {
        ArgumentNullException.ThrowIfNull(commands);
        var sim = new Simulation(world);
        return Array.AsReadOnly(commands.Select(sim.Step).ToArray());
    }
}
