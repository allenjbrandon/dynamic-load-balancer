using LoadBalancer.Services;
using LoadBalancer.Utilities.Algorithms;


//Most of what is in here is boilerplate.  The only real added things were the pieces you see associated with Algorithms, and cors that was causing issues from local.
var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Register the AlgorithmProvider as a singleton - manages current algorithm and allows dynamic swapping
builder.Services.AddSingleton<AlgorithmProvider>();

// Register HttpClient for forwarding requests to Node.js servers
builder.Services.AddHttpClient();
builder.Services.AddTransient<HttpClient>();

// Register the background polling service that checks for algorithm configuration changes every 30 seconds
builder.Services.AddHostedService<AlgorithmPollingService>();

// Configure CORS to allow Angular frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// CORS must be FIRST - before any middleware that might redirect or short-circuit
app.UseCors("AllowAngular");

// Only redirect to HTTPS in production (Angular dev server uses HTTP)
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthorization();

app.MapControllers();

app.Run();
