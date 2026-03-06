using System.Text.Json;
using LoadBalancer.Models;
using LoadBalancer.Utilities.Algorithms;

namespace LoadBalancer.Services
{
    /// <summary>
    /// Background service that polls the algorithm configuration endpoint every 30 seconds.
    /// When the configuration changes, it updates the AlgorithmProvider to use the new algorithm.
    /// </summary>
    public class AlgorithmPollingService : BackgroundService
    {
        private readonly AlgorithmProvider _algorithmProvider;
        private readonly HttpClient _httpClient;
        private readonly ILogger<AlgorithmPollingService> _logger;

        // Polling interval in seconds
        private const int PollingIntervalSeconds = 30;

        // Port to poll for configuration
        private const int ConfigurationPort = 3001;

        public AlgorithmPollingService(
            AlgorithmProvider algorithmProvider,
            HttpClient httpClient,
            ILogger<AlgorithmPollingService> logger)
        {
            _algorithmProvider = algorithmProvider;
            _httpClient = httpClient;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Algorithm polling service started. Polling every {Interval} seconds.", PollingIntervalSeconds);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await PollAndUpdateConfigurationAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error polling algorithm configuration");
                }

                await Task.Delay(TimeSpan.FromSeconds(PollingIntervalSeconds), stoppingToken);
            }
        }

        private async Task PollAndUpdateConfigurationAsync()
        {
            try
            {
                string url = $"http://localhost:{ConfigurationPort}/api/algorithm-configuration";
                var response = await _httpClient.GetAsync(url);

                if (response.IsSuccessStatusCode)
                {
                    var json = await response.Content.ReadAsStringAsync();
                    var config = JsonSerializer.Deserialize<AlgorithmConfigurationResponse>(json);

                    if (config != null)
                    {
                        UpdateAlgorithmIfChanged(config);
                    }
                }
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning("Could not reach backend server for algorithm configuration: {Message}", ex.Message);
            }
        }

        private void UpdateAlgorithmIfChanged(AlgorithmConfigurationResponse config)
        {
            // Parse the algorithm name from the response
            if (Enum.TryParse<LoadBalancingAlgorithm>(config.Name, ignoreCase: true, out var newAlgorithm))
            {
                bool wasChanged = _algorithmProvider.TrySwapAlgorithm(newAlgorithm);

                if (wasChanged)
                {
                    _logger.LogInformation(
                        "Algorithm changed to {Algorithm} (config id: {Id}, datetime: {Datetime})",
                        newAlgorithm,
                        config.Id,
                        config.Datetime);
                }
            }
            else
            {
                _logger.LogWarning("Unknown algorithm name in configuration: {Name}", config.Name);
            }
        }
    }
}
