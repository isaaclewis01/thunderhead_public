namespace FirstSignal.Engine;

public readonly record struct Cell(int X, int Y)
{
    public Cell Offset(int dx, int dy) => new(X + dx, Y + dy);
}

public enum Terrain { Floor, Wall, Rough, Duct, Charger, Exit }
public enum Form { Rover, Walker }
public enum Frequency { Low, Mid, High }
public enum Direction { North, East, South, West }

public sealed record Gate(string Id, Cell Position);
public sealed record Resonator(string Id, Cell Position, Frequency Frequency, string GateId);

/// <summary>Immutable level topology. All changing state belongs to Simulation.</summary>
public sealed class World
{
    private readonly Terrain[,] _terrain;
    private readonly Dictionary<Cell, Gate> _gates;
    private readonly Dictionary<Cell, Resonator> _resonators;
    private readonly IReadOnlyList<Gate> _gateList;

    public int Width { get; }
    public int Height { get; }
    public Cell Start { get; }
    public Cell Exit { get; }
    public IReadOnlyList<Gate> Gates => _gateList;

    public World(IReadOnlyList<string> rows, IEnumerable<Gate> gates, IEnumerable<Resonator> resonators)
    {
        ArgumentNullException.ThrowIfNull(rows);
        ArgumentNullException.ThrowIfNull(gates);
        ArgumentNullException.ThrowIfNull(resonators);
        if (rows.Count == 0 || rows[0].Length == 0)
            throw new ArgumentException("World must not be empty.", nameof(rows));
        Width = rows[0].Length;
        Height = rows.Count;
        _terrain = new Terrain[Width, Height];
        Cell? start = null, exit = null;
        for (int y = 0; y < Height; y++)
        {
            if (rows[y].Length != Width)
                throw new ArgumentException("World rows must be rectangular.", nameof(rows));
            for (int x = 0; x < Width; x++)
            {
                Cell p = new(x, y);
                char symbol = rows[y][x];
                _terrain[x, y] = symbol switch
                {
                    '#' => Terrain.Wall, '.' or 'S' => Terrain.Floor,
                    'r' => Terrain.Rough, 'd' => Terrain.Duct,
                    'c' => Terrain.Charger, 'X' => Terrain.Exit,
                    _ => throw new ArgumentException($"Invalid terrain '{symbol}'.", nameof(rows))
                };
                if (symbol == 'S')
                {
                    if (start is not null) throw new ArgumentException("Multiple starts.");
                    start = p;
                }
                if (symbol == 'X')
                {
                    if (exit is not null) throw new ArgumentException("Multiple exits.");
                    exit = p;
                }
            }
        }
        Start = start ?? throw new ArgumentException("Missing start.");
        Exit = exit ?? throw new ArgumentException("Missing exit.");

        _gates = new();
        _resonators = new();
        var gateIds = new HashSet<string>(StringComparer.Ordinal);
        var resonatorIds = new HashSet<string>(StringComparer.Ordinal);
        foreach (Gate gate in gates)
        {
            if (string.IsNullOrWhiteSpace(gate.Id) || !gateIds.Add(gate.Id) ||
                !FixtureAllowed(gate.Position) || !_gates.TryAdd(gate.Position, gate))
                throw new ArgumentException("Invalid or duplicate gate.", nameof(gates));
        }
        foreach (Resonator resonator in resonators)
        {
            if (string.IsNullOrWhiteSpace(resonator.Id) || !resonatorIds.Add(resonator.Id) ||
                !FixtureAllowed(resonator.Position) || _gates.ContainsKey(resonator.Position) ||
                !gateIds.Contains(resonator.GateId) || !Enum.IsDefined(resonator.Frequency) ||
                !_resonators.TryAdd(resonator.Position, resonator))
                throw new ArgumentException("Invalid or duplicate resonator.", nameof(resonators));
        }

        _gateList = Array.AsReadOnly(_gates.Values.OrderBy(g => g.Id, StringComparer.Ordinal).ToArray());
    }

    private bool FixtureAllowed(Cell p) => Contains(p) && p != Start && At(p) == Terrain.Floor;

    public bool Contains(Cell p) => p.X >= 0 && p.X < Width && p.Y >= 0 && p.Y < Height;

    public Terrain At(Cell p) => Contains(p)
        ? _terrain[p.X, p.Y]
        : throw new ArgumentOutOfRangeException(nameof(p));

    public Gate? GateAt(Cell p) => _gates.TryGetValue(p, out Gate? value) ? value : null;
    public Resonator? ResonatorAt(Cell p) => _resonators.TryGetValue(p, out Resonator? value) ? value : null;
}

/// <summary>A new, small engineering playground, not a recreation of another game's level.</summary>
public static class FirstRoom
{
    public static World Create() => new(
        new[]
        {
            "###########",
            "#S.......X#",
            "#..#..#...#",
            "#..#..#...#",
            "#..r..#...#",
            "#..d.c#...#",
            "###########"
        },
        new[] { new Gate("first-gate", new Cell(6, 1)) },
        new[] { new Resonator("low-relay", new Cell(4, 1), Frequency.Low, "first-gate") }
    );
}
