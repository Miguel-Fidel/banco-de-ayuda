using Microsoft.AspNetCore.SignalR;

var builder = WebApplication.CreateBuilder(args);

// En el servidor (Render) el puerto viene en la variable PORT.
var port = Environment.GetEnvironmentVariable("PORT") ?? "5000";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddSignalR();

var app = builder.Build();

app.UseDefaultFiles();   // sirve index.html
app.UseStaticFiles();    // sirve lo que haya en wwwroot (Angular)

// Ruta de prueba para saber que el servidor vive
app.MapGet("/api/salud", () => new { ok = true, hora = DateTime.UtcNow });

// Hub de SignalR (el "canal" de tiempo real)
app.MapHub<EnviosHub>("/hub/envios");

// Si la ruta no existe, devuelve Angular (necesario para el Router)
app.MapFallbackToFile("index.html");

app.Run();

public class EnviosHub : Hub
{
    // El cliente llama a este metodo y todos reciben el mensaje.
    public async Task EnviarPrueba(string mensaje)
    {
        await Clients.All.SendAsync("mensaje_prueba", mensaje);
    }
}