using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Data.SqlClient;

public record ItemSolicitud(string? Nombre, int Cantidad);
public record SolicitudDto(decimal? Latitud, decimal? Longitud, string? Direccion, List<ItemSolicitud>? Items);

public class EnvioLista
{
    public int Id { get; set; }
    public string Estado { get; set; } = "";
    public DateTime FechaSolicitud { get; set; }
    public DateTime? FechaEntrega { get; set; }
    public string? Centro { get; set; }
    public string Beneficiario { get; set; } = "";
    public int Prioridad { get; set; }
    public string? Repartidor { get; set; }
}

public class EnvioDetalleFila : EnvioLista
{
    public decimal? CentroLat { get; set; }
    public decimal? CentroLng { get; set; }
    public string? Direccion { get; set; }
    public decimal? DestinoLat { get; set; }
    public decimal? DestinoLng { get; set; }
    public string? Necesidades { get; set; }
}

public class ItemFila
{
    public string Nombre { get; set; } = "";
    public int Cantidad { get; set; }
    public string? Unidad { get; set; }
}

public class PuntoFila
{
    public decimal Latitud { get; set; }
    public decimal Longitud { get; set; }
    public DateTime Fecha { get; set; }
}

public static class EnviosEndpoints
{
    // Quien puede ver cada envio, segun su rol, se reutiliza en la lista y en el detalle.
    const string Visible = @"( @rol IN ('admin','donante')
        OR (@rol = 'beneficiario' AND u.id = @uid)
        OR (@rol = 'repartidor' AND e.repartidor_id = @uid)
        OR (@rol = 'coordinador' AND c.coordinador_id = @uid) )";

    // Distancia en km entre dos coordenadas (formula de Haversine)
    static double Km(double lat1, double lon1, double lat2, double lon2)
    {
        const double R = 6371;
        double dLat = (lat2 - lat1) * Math.PI / 180;
        double dLon = (lon2 - lon1) * Math.PI / 180;
        double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                   Math.Cos(lat1 * Math.PI / 180) * Math.Cos(lat2 * Math.PI / 180) *
                   Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        return 2 * R * Math.Asin(Math.Sqrt(a));
    }

    public static void MapEnviosEndpoints(this WebApplication app, string cs)
    {
        var grupo = app.MapGroup("/api/envios").RequireAuthorization();

        // Solicitar solo para los beneficiarios
        grupo.MapPost("", async (SolicitudDto d, ClaimsPrincipal user, IHubContext<EnviosHub> hub) =>
        {
            if (d.Latitud is null || d.Longitud is null || d.Items is null || d.Items.Count == 0
                || d.Items.Any(i => string.IsNullOrWhiteSpace(i.Nombre) || i.Cantidad <= 0))
                return Results.BadRequest(new { error = "Indica tu ubicación y al menos un insumo con cantidad." });

            var uid = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

            await using var db = new SqlConnection(cs);
            await db.OpenAsync();

            var benId = await db.ExecuteScalarAsync<int?>(
                "SELECT id FROM beneficiarios WHERE usuario_id = @uid", new { uid });
            if (benId is null)
                return Results.BadRequest(new { error = "Tu cuenta no tiene perfil de beneficiario." });

            // Lo pedido, agrupado por nombre
            var pedidos = d.Items
                .GroupBy(i => i.Nombre!.Trim().ToLowerInvariant())
                .ToDictionary(g => g.Key, g => g.Sum(i => i.Cantidad));

            // Centros ordenados del mas cercano al mas lejano
            var lat = (double)d.Latitud.Value;
            var lng = (double)d.Longitud.Value;
            var centros = (await db.QueryAsync<CentroFila>(
                @"SELECT id AS Id, nombre AS Nombre, latitud AS Latitud, longitud AS Longitud
                  FROM centros_acopio"))
                .OrderBy(c => Km(lat, lng, (double)c.Latitud, (double)c.Longitud))
                .ToList();

            // Primer centro (el mas cercano) que tenga TODO lo pedido
            CentroFila? elegido = null;
            var plan = new List<(int InsumoId, int Cantidad)>();
            foreach (var c in centros)
            {
                var inventario = (await db.QueryAsync<InsumoFila>(
                    "SELECT id AS Id, nombre AS Nombre, cantidad AS Cantidad FROM insumos WHERE centro_id = @id",
                    new { id = c.Id })).ToList();

                var candidato = new List<(int, int)>();
                var completo = true;
                foreach (var p in pedidos)
                {
                    var ins = inventario.FirstOrDefault(x => x.Nombre.ToLowerInvariant() == p.Key);
                    if (ins is null || ins.Cantidad < p.Value) { completo = false; break; }
                    candidato.Add((ins.Id, p.Value));
                }
                if (completo) { elegido = c; plan = candidato; break; }
            }

            if (elegido is null)
                return Results.Conflict(new { error = "Ningún centro tiene todo lo solicitado. Intenta con menos cantidad o menos productos." });

            await using var tx = await db.BeginTransactionAsync();

            // Guardamos la ubicacion del beneficiario
            await db.ExecuteAsync(
                @"UPDATE beneficiarios SET latitud = @lat, longitud = @lng,
                         direccion = COALESCE(@dir, direccion) WHERE id = @benId",
                new { lat = d.Latitud, lng = d.Longitud, dir = d.Direccion, benId }, tx);

            var envioId = await db.ExecuteScalarAsync<int>(
                @"INSERT INTO envios (beneficiario_id, centro_id, estado)
                  OUTPUT INSERTED.id VALUES (@benId, @centroId, 'Solicitado')",
                new { benId, centroId = elegido.Id }, tx);

            foreach (var (insumoId, cantidad) in plan)
                await db.ExecuteAsync(
                    "INSERT INTO envio_detalle (envio_id, insumo_id, cantidad) VALUES (@envioId, @insumoId, @cantidad)",
                    new { envioId, insumoId, cantidad }, tx);

            await tx.CommitAsync();

            // Aviso en tiempo real a quien este conectado
            await hub.Clients.All.SendAsync("envio_nuevo", new { id = envioId, centro = elegido.Nombre });

            return Results.Created($"/api/envios/{envioId}",
                new { id = envioId, centro = elegido.Nombre, estado = "Solicitado" });
        }).RequireAuthorization(p => p.RequireRole("beneficiario"));

        // Listar, está filtrado por rol
        grupo.MapGet("", async (string? estado, ClaimsPrincipal user) =>
        {
            var uid = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var rol = user.FindFirstValue(ClaimTypes.Role)!;

            await using var db = new SqlConnection(cs);
            var filas = await db.QueryAsync<EnvioLista>(
                @"SELECT e.id AS Id, e.estado AS Estado, e.fecha_solicitud AS FechaSolicitud,
                         e.fecha_entrega AS FechaEntrega, c.nombre AS Centro,
                         u.nombre AS Beneficiario, CAST(b.prioridad AS INT) AS Prioridad,
                         r.nombre AS Repartidor
                  FROM envios e
                  JOIN beneficiarios b ON b.id = e.beneficiario_id
                  JOIN usuarios u ON u.id = b.usuario_id
                  LEFT JOIN centros_acopio c ON c.id = e.centro_id
                  LEFT JOIN usuarios r ON r.id = e.repartidor_id
                  WHERE (@estado IS NULL OR e.estado = @estado) AND " + Visible + @"
                  ORDER BY b.prioridad DESC, e.fecha_solicitud DESC",
                new { estado, uid, rol });
            return Results.Ok(filas);
        });

        // Detalle y la trazabilidad
        grupo.MapGet("/{id:int}", async (int id, ClaimsPrincipal user) =>
        {
            var uid = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var rol = user.FindFirstValue(ClaimTypes.Role)!;

            await using var db = new SqlConnection(cs);
            var envio = await db.QuerySingleOrDefaultAsync<EnvioDetalleFila>(
                @"SELECT e.id AS Id, e.estado AS Estado, e.fecha_solicitud AS FechaSolicitud,
                         e.fecha_entrega AS FechaEntrega, c.nombre AS Centro,
                         c.latitud AS CentroLat, c.longitud AS CentroLng,
                         u.nombre AS Beneficiario, b.direccion AS Direccion,
                         b.latitud AS DestinoLat, b.longitud AS DestinoLng,
                         b.necesidades_accesibilidad AS Necesidades,
                         CAST(b.prioridad AS INT) AS Prioridad, r.nombre AS Repartidor
                  FROM envios e
                  JOIN beneficiarios b ON b.id = e.beneficiario_id
                  JOIN usuarios u ON u.id = b.usuario_id
                  LEFT JOIN centros_acopio c ON c.id = e.centro_id
                  LEFT JOIN usuarios r ON r.id = e.repartidor_id
                  WHERE e.id = @id AND " + Visible,
                new { id, uid, rol });

            if (envio is null) return Results.NotFound(new { error = "Envío no encontrado." });

            var items = await db.QueryAsync<ItemFila>(
                @"SELECT i.nombre AS Nombre, d.cantidad AS Cantidad, i.unidad AS Unidad
                  FROM envio_detalle d JOIN insumos i ON i.id = d.insumo_id
                  WHERE d.envio_id = @id", new { id });

            var puntos = await db.QueryAsync<PuntoFila>(
                @"SELECT latitud AS Latitud, longitud AS Longitud, fecha AS Fecha
                  FROM puntos_trayectoria WHERE envio_id = @id ORDER BY fecha", new { id });

            return Results.Ok(new { envio, items, trayectoria = puntos });
        });
    }
}