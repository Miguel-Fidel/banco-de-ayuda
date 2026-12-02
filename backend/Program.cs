using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.SignalR;

var builder = WebApplication.CreateBuilder(args);
var port = Environment.GetEnvironmentVariable("PORT") ?? "5000";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddSignalR();

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "banco_sesion";
        o.Cookie.HttpOnly = true;    
        o.Cookie.SameSite = SameSiteMode.Lax;
        o.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;     
        o.ExpireTimeSpan = TimeSpan.FromHours(8);
        o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
        o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
    });
builder.Services.AddAuthorization();
var app = builder.Build();
var cs = builder.Configuration.GetConnectionString("Default") ?? "";
await Seed.EjecutarAsync(cs);

await Esquema.CrearAsync(cs);
await Seed.EjecutarAsync(cs);

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();  
app.UseAuthorization();   

app.MapGet("/api/salud", () => new { ok = true, hora = DateTime.UtcNow });

app.MapAuthEndpoints(cs);
app.MapCentrosEndpoints(cs);
app.MapEnviosEndpoints(cs);
app.MapEstadisticasEndpoints(cs);

app.MapHub<EnviosHub>("/hub/envios");

app.MapFallbackToFile("index.html");

app.Run();

public class EnviosHub : Hub
{
    public async Task EnviarPrueba(string mensaje)
    {
        await Clients.All.SendAsync("mensaje_prueba", mensaje);
    }
}