namespace LoadBalancer.Utilities.Algorithms
{
    /// <summary>
    /// Weighted Round Robin algorithm - routes based on server weights.
    /// Servers with higher weights receive more requests.
    /// </summary>
    public class WeightedRoundRobin : ILoadBalancerAlgorithm
    {
        // Server ports with their weights (higher = more traffic)
        // Example: 3001 has weight 3, so it gets 3x more requests than 3005
        private readonly (int Port, int Weight)[] _servers =
        [
            (3001, 3),
            (3002, 2),
            (3003, 2),
            (3004, 1),
            (3005, 1)
        ];

        private readonly int[] _weightedPorts;
        private int _currentIndex = -1;
        private readonly object _lock = new();

        public WeightedRoundRobin()
        {
            // Build weighted list: [3001, 3001, 3001, 3002, 3002, 3003, 3003, 3004, 3005]
            var ports = new List<int>();
            foreach (var (port, weight) in _servers)
            {
                for (int i = 0; i < weight; i++)
                {
                    ports.Add(port);
                }
            }
            _weightedPorts = ports.ToArray();
        }

        public int GetNextServer()
        {
            lock (_lock)
            {
                _currentIndex = (_currentIndex + 1) % _weightedPorts.Length;
                return _weightedPorts[_currentIndex];
            }
        }
    }
}
