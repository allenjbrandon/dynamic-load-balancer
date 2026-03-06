using LoadBalancer.Models;

namespace LoadBalancer.Utilities.Algorithms
{
    /// <summary>
    /// Provides the current load balancing algorithm and allows dynamic swapping at runtime.
    /// This is a singleton that the polling service updates when configuration changes.
    /// </summary>
    public class AlgorithmProvider
    {
        private readonly object _lock = new();
        private ILoadBalancerAlgorithm _currentAlgorithm;
        private LoadBalancingAlgorithm _currentAlgorithmType;

        public AlgorithmProvider()
        {
            // Default to RoundRobin on startup
            _currentAlgorithmType = LoadBalancingAlgorithm.RoundRobin;
            _currentAlgorithm = new RoundRobin();
        }

        /// <summary>
        /// Gets the currently active algorithm for routing requests.
        /// </summary>
        public ILoadBalancerAlgorithm CurrentAlgorithm
        {
            get
            {
                lock (_lock)
                {
                    return _currentAlgorithm;
                }
            }
        }

        /// <summary>
        /// Gets the current algorithm type (for health checks and logging).
        /// </summary>
        public LoadBalancingAlgorithm CurrentAlgorithmType
        {
            get
            {
                lock (_lock)
                {
                    return _currentAlgorithmType;
                }
            }
        }

        /// <summary>
        /// Switches to a new algorithm if it's different from the current one.
        /// Returns true if the algorithm was changed, false if it was already set.
        /// </summary>
        public bool TrySwapAlgorithm(LoadBalancingAlgorithm newAlgorithmType)
        {
            lock (_lock)
            {
                if (_currentAlgorithmType == newAlgorithmType)
                {
                    return false;
                }

                _currentAlgorithm = CreateAlgorithm(newAlgorithmType);
                _currentAlgorithmType = newAlgorithmType;


                return true;
            }
        }

        /// <summary>
        /// Factory method to create algorithm instances by type.
        /// </summary>
        private static ILoadBalancerAlgorithm CreateAlgorithm(LoadBalancingAlgorithm algorithmType)
        {
            switch (algorithmType)
            {
                case LoadBalancingAlgorithm.RoundRobin:
                    return new RoundRobin();
                case LoadBalancingAlgorithm.LeastConnections:
                    return new LeastConnection();
                case LoadBalancingAlgorithm.Random:
                    return new Random();
                case LoadBalancingAlgorithm.WeightedRoundRobin:
                    return new WeightedRoundRobin();
                default:
                    throw new ArgumentOutOfRangeException(nameof(algorithmType), $"Unknown algorithm: {algorithmType}");
            }
        }
    }
}
