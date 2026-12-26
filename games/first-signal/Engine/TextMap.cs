using System.Text;

namespace FirstSignal.Engine;

/// <summary>Debug renderer only. A graphical front end can consume World and Snapshot separately.</summary>
public static class TextMap
{
    public static string Render(World world, Snapshot state, IReadOnlyList<Cell>? reached = null)
    {
        var pulse = reached is null ? null : reached.ToHashSet();
        var output = new StringBuilder();
        for (int y = 0; y < world.Height; y++)
        {
            for (int x = 0; x < world.Width; x++)
            {
                Cell p = new(x, y);
                char ch;
                Gate? gate = world.GateAt(p);
                Resonator? relay = world.ResonatorAt(p);
                if (p == state.Position) ch = '@';
                else if (gate is not null) ch = state.OpenGates.Contains(gate.Id) ? '/' : '+';
                else if (relay is not null) ch = relay.Frequency switch
                {
                    Frequency.Low => 'L', Frequency.Mid => 'M', _ => 'H'
                };
                else if (pulse?.Contains(p) == true && world.At(p) == Terrain.Floor) ch = '*';
                else ch = world.At(p) switch
                {
                    Terrain.Wall => '#', Terrain.Rough => 'r', Terrain.Duct => 'd',
                    Terrain.Charger => 'c', Terrain.Exit => 'X', _ => '.'
                };
                output.Append(ch);
            }
            output.AppendLine();
        }
        output.Append($"Turn {state.Turn} | {state.Form} | Energy {state.Energy}/{Simulation.MaxEnergy}");
        return output.ToString();
    }
}
