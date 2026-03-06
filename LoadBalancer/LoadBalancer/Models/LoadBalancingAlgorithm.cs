namespace LoadBalancer.Models
{
    /// <summary>
    /// Enum representing the available load balancing algorithms.
    /// Matches the TypeScript enum in the frontend for consistency.
    /// </summary>
    public enum LoadBalancingAlgorithm
    {
        RoundRobin,
        LeastConnections,
        Random,
        WeightedRoundRobin
    }
}
