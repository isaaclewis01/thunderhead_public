using FirstSignal.Engine;

var sim = new Simulation(FirstRoom.Create());
Console.WriteLine("FIRST SIGNAL — console prototype");
Console.WriteLine("You awaken in a machine. Test what it can do.");
Console.WriteLine("Commands: n/e/s/w, transform, low/mid/high, wait, quit");
Console.WriteLine("Legend: @ you, + closed gate, / open gate, L/M/H relays, r rough, d duct, c charger, X exit");
Console.WriteLine(TextMap.Render(sim.World, sim.State));
while (!sim.State.Won)
{
    Console.Write("> ");
    string? input = Console.ReadLine()?.Trim().ToLowerInvariant();
    if (input is null or "quit" or "q") break;
    GameCommand? command = input switch
    {
        "n" => new Move(Direction.North),
        "e" => new Move(Direction.East),
        "s" => new Move(Direction.South),
        "w" => new Move(Direction.West),
        "transform" => new Transform(),
        "low" => new Pulse(Frequency.Low),
        "mid" => new Pulse(Frequency.Mid),
        "high" => new Pulse(Frequency.High),
        "wait" => new Wait(),
        _ => null
    };
    if (command is null)
    {
        Console.WriteLine("Unknown command.");
        continue;
    }
    StepResult result = sim.Step(command);
    foreach (GameEvent item in result.Events) Console.WriteLine(item.Message);
    Console.WriteLine(TextMap.Render(sim.World, result.State, result.PulseReach));
}
