namespace LoadBalancer.Utilities.Algorithms
{
    /// <summary>
    /// Least Connections algorithm - routes to the server with fewest active connections.
    /// Tracks active connection count per server and always selects the one with the least.
    /// </summary>
    public class LeastConnection : ILoadBalancerAlgorithm
    {
        private readonly int[] _serverPorts = [3001, 3002, 3003, 3004, 3005];
        private readonly Dictionary<int, int> _connectionCounts = new();
        private readonly object _lock = new();

        public LeastConnection()
        {
            // Initialize connection counts for all servers to 0
            foreach (int port in _serverPorts)
            {
                _connectionCounts[port] = 0;
            }
        }

        public int GetNextServer()
        {
            lock (_lock)
            {
                // Find the server with the least connections
                int selectedPort = _serverPorts[0];
                int minConnections = _connectionCounts[selectedPort];

                foreach (int port in _serverPorts)
                {
                    if (_connectionCounts[port] < minConnections)
                    {
                        minConnections = _connectionCounts[port];
                        selectedPort = port;
                    }
                }

                // Increment the connection count for the selected server
                _connectionCounts[selectedPort]++;

                return selectedPort;
            }
        }

        public void OnRequestCompleted(int port)
        {
            lock (_lock)
            {
                if (_connectionCounts.ContainsKey(port) && _connectionCounts[port] > 0)
                {
                    _connectionCounts[port]--;
                }
            }
        }
    }
}
