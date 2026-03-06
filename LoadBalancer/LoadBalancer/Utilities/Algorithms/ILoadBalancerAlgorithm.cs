namespace LoadBalancer.Utilities.Algorithms
{
    /// <summary>
    /// Interface for load balancing algorithms.
    /// Implement this to create a new algorithm that can be easily swapped in.
    /// </summary>
    public interface ILoadBalancerAlgorithm
    {
        /// <summary>
        /// Gets the next server port to route the request to.
        /// For connection-tracking algorithms, this also increments the connection count.
        /// </summary>
        int GetNextServer();

        /// <summary>
        /// Called when a request to a server has completed.
        /// Used by connection-tracking algorithms like LeastConnections to decrement the count.
        /// Default implementation does nothing (for algorithms that don't track connections).
        /// </summary>
        void OnRequestCompleted(int port) { }
    }
}
