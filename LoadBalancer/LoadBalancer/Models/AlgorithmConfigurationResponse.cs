using System.Text.Json.Serialization;

namespace LoadBalancer.Models
{
    /// <summary>
    /// Response model for the algorithm configuration endpoint.
    /// Matches the JSON response from: GET /api/algorithm-configuration
    /// 
    /// Example response:
    /// {
    ///     "id": "4EEEA677-C079-4EFA-A24F-809399CA0141",
    ///     "name": "LeastConnections",
    ///     "datetime": "2026-01-31T11:23:53.607Z"
    /// }
    /// </summary>
    public class AlgorithmConfigurationResponse
    {
        [JsonPropertyName("id")]
        public string Id { get; set; } = string.Empty;

        [JsonPropertyName("name")]
        public string Name { get; set; } = string.Empty;

        [JsonPropertyName("datetime")]
        public DateTime Datetime { get; set; }
    }
}
