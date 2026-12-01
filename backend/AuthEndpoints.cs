using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Data.SqlClient;

public record RegistroDto(string? Nombre, string? Correo, string? Contrasena,
                          string? Rol, string? Direccion, string? NecesidadesAccesibilidad);
public record LoginDto(string? Correo, string? Contrasena);

public class UsuarioFila
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string Rol { get; set; } = "";
    public string Hash { get; set; } = "";
}

public static class AuthEndpoints
{
    // Roles que una persona puede elegir al registrarse por su cuenta.
    // coordinador y admin los asigna un administrador, para que nadie se de permisos solo.
    static readonly string[] RolesPublicos = { "beneficiario", "donante", "repartidor" };

    public static void MapAuthEndpoints(this WebApplication app, string cs)
    {
        var grupo = app.MapGroup("/api/auth");

        // registro
        grupo.MapPost("/registro", async (RegistroDto d) =>
        {
            if (string.IsNullOrWhiteSpace(d.Nombre) || string.IsNullOrWhiteSpace(d.Correo)
                || !d.Correo.Contains('@') || string.IsNullOrWhiteSpace(d.Contrasena)
                || d.Contrasena.Length < 6)
                return Results.BadRequest(new { error = "Revisa nombre, correo y contraseña (mínimo 6 caracteres)." });

            var rol = (d.Rol ?? "beneficiario").ToLowerInvariant();
            if (!RolesPublicos.Contains(rol))
                return Results.BadRequest(new { error = "Rol no permitido." });

            var correo = d.Correo.Trim().ToLowerInvariant();

            await using var db = new SqlConnection(cs);
            await db.OpenAsync();

            var existe = await db.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM usuarios WHERE correo = @correo", new { correo });
            if (existe > 0)
                return Results.Conflict(new { error = "Ese correo ya está registrado." });

            // para cifrar la contraseña
            var hash = BCrypt.Net.BCrypt.HashPassword(d.Contrasena);

            // transaccion, aquí o se guardan las dos tablas o no se guarda ninguna.
            await using var tx = await db.BeginTransactionAsync();

            var idUsuario = await db.ExecuteScalarAsync<int>(
                @"INSERT INTO usuarios (nombre, correo, contrasena_hash, rol)
                  OUTPUT INSERTED.id
                  VALUES (@nombre, @correo, @hash, @rol)",
                new { nombre = d.Nombre.Trim(), correo, hash, rol }, tx);

            if (rol == "beneficiario")
            {
                // Si declara una necesidad de accesibilidad, su solicitud tendra prioridad alta
                var necesidades = string.IsNullOrWhiteSpace(d.NecesidadesAccesibilidad)
                    ? null : d.NecesidadesAccesibilidad.Trim();
                var prioridad = necesidades is null ? 0 : 1;

                await db.ExecuteAsync(
                    @"INSERT INTO beneficiarios (usuario_id, direccion, necesidades_accesibilidad, prioridad)
                      VALUES (@idUsuario, @direccion, @necesidades, @prioridad)",
                    new { idUsuario, direccion = d.Direccion, necesidades, prioridad }, tx);
            }

            await tx.CommitAsync();
            return Results.Created($"/api/usuarios/{idUsuario}", new { id = idUsuario, nombre = d.Nombre, rol });
        });

        // login
        grupo.MapPost("/login", async (LoginDto d, HttpContext ctx) =>
        {
            if (string.IsNullOrWhiteSpace(d.Correo) || string.IsNullOrWhiteSpace(d.Contrasena))
                return Results.BadRequest(new { error = "Escribe correo y contraseña." });

            await using var db = new SqlConnection(cs);
            var u = await db.QuerySingleOrDefaultAsync<UsuarioFila>(
                @"SELECT id AS Id, nombre AS Nombre, rol AS Rol, contrasena_hash AS Hash
                  FROM usuarios WHERE correo = @correo",
                new { correo = d.Correo.Trim().ToLowerInvariant() });

            if (u is null || !BCrypt.Net.BCrypt.Verify(d.Contrasena, u.Hash))
                return Results.Json(new { error = "Correo o contraseña incorrectos." }, statusCode: 401);

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, u.Id.ToString()),
                new(ClaimTypes.Name, u.Nombre),
                new(ClaimTypes.Role, u.Rol)
            };
            var identidad = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
            await ctx.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
                                  new ClaimsPrincipal(identidad));

            return Results.Ok(new { id = u.Id, nombre = u.Nombre, rol = u.Rol });
        });

        grupo.MapPost("/logout", async (HttpContext ctx) =>
        {
            await ctx.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.Ok(new { ok = true });
        });

        // quien soy xd
        grupo.MapGet("/yo", (ClaimsPrincipal user) => Results.Ok(new
        {
            id = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!),
            nombre = user.Identity!.Name,
            rol = user.FindFirstValue(ClaimTypes.Role)
        })).RequireAuthorization();
    }
}