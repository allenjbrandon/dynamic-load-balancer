namespace LoadBalancer.Utilities.Algorithms
{
    /// <summary>
    /// Random algorithm - routes to a randomly selected server.
    /// Simple and provides good distribution under high load.
    /// </summary>
    public class Random : ILoadBalancerAlgorithm
    {
        private readonly int[] _serverPorts = [3001, 3002, 3003, 3004, 3005];
        private readonly System.Random _random = new();

        public int GetNextServer()
        {
            int index = _random.Next(_serverPorts.Length);
            return _serverPorts[index];
        }
    }
}
