namespace LoadBalancer.Utilities.Algorithms
{
    /// <summary>
    /// Round Robin algorithm
    /// Cycles through servers sequentially.
    /// Each request goes to the next server in the list.
    /// The lock ensures thread safety for concurrent requests.
    /// </summary>
    public class RoundRobin : ILoadBalancerAlgorithm
    {
        private readonly int[] _serverPorts = [3001, 3002, 3003, 3004, 3005];
        private int _currentIndex = -1;
        private readonly object _lock = new();


        public int GetNextServer()
        {
            lock (_lock)
            {
                _currentIndex = (_currentIndex + 1) % _serverPorts.Length;
                return _serverPorts[_currentIndex];
            }
        }
    }
}
