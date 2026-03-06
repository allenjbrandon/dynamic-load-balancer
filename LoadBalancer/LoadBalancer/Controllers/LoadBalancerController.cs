using LoadBalancer.Utilities.Algorithms;
using Microsoft.AspNetCore.Mvc;

namespace LoadBalancer.Controllers
{
    /// <summary>
    /// Main entry point for the load balancer.
    /// Receives requests from the Angular frontend and forwards them to Node.js API servers (Or wherever you have them running on).
    /// 
    /// The GetNextServer() method will leverage the GetNextServer() from the configured algorithm
    /// It will then decide the server(port in our case) to send it to
    /// The rest of the logic is just to handle as a transparent proxy and propogate responses accordingly
    /// </summary>
    [ApiController]
    public class LoadBalancerController : ControllerBase
    {
        private readonly AlgorithmProvider _algorithmProvider;
        private readonly HttpClient _httpClient;

        public LoadBalancerController(AlgorithmProvider algorithmProvider, HttpClient httpClient)
        {
            _algorithmProvider = algorithmProvider;
            _httpClient = httpClient;
        }

        [HttpGet("api/{**path}")]
        public async Task<IActionResult> ForwardGet(string path)
        {
            var algorithm = _algorithmProvider.CurrentAlgorithm;
            int port = algorithm.GetNextServer();
            string targetUrl = $"http://localhost:{port}/api/{path}";

            try
            {
                var response = await _httpClient.GetAsync(targetUrl);
                var content = await response.Content.ReadAsStringAsync();

                return StatusCode((int)response.StatusCode, content);
            }
            catch (HttpRequestException ex)
            {
                return StatusCode(503, $"Backend server on port {port} is unavailable: {ex.Message}");
            }
            finally
            {
                // Notify algorithm that request completed (used by LeastConnections)
                algorithm.OnRequestCompleted(port);
            }
        }

        [HttpPost("api/{**path}")]
        public async Task<IActionResult> ForwardPost(string path, [FromBody] object? body = null)
        {
            var algorithm = _algorithmProvider.CurrentAlgorithm;
            int port = algorithm.GetNextServer();
            string targetUrl = $"http://localhost:{port}/api/{path}";

            try
            {
                var jsonBody = body != null ? System.Text.Json.JsonSerializer.Serialize(body) : "";
                var content = new StringContent(jsonBody, System.Text.Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync(targetUrl, content);
                var responseContent = await response.Content.ReadAsStringAsync();

                return StatusCode((int)response.StatusCode, responseContent);
            }
            catch (HttpRequestException ex)
            {
                return StatusCode(503, $"Backend server on port {port} is unavailable: {ex.Message}");
            }
            finally
            {
                // Notify algorithm that request completed (used by LeastConnections)
                algorithm.OnRequestCompleted(port);
            }
        }

        /// <summary>
        /// Health check endpoint - shows current algorithm and status.
        /// </summary>
        [HttpGet("health")]
        public IActionResult HealthCheck()
        {
            return Ok(new
            {
                Status = "Healthy",
                Algorithm = _algorithmProvider.CurrentAlgorithmType.ToString(),
                NextServerPort = _algorithmProvider.CurrentAlgorithm.GetNextServer()
            });
        }
    }
}
