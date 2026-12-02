using Dapper;
using Npgsql;

public class ConteoFila
{
    public string Etiqueta { get; set; } = "";
    public int Total { get; set; }
}

public static class EstadisticasEndpoints
{
    public static void MapEstadisticasEndpoints(this WebApplication app, string cs)
    {
        // datos agregados, basta con haber iniciado sesión
        var grupo = app.MapGroup("/api/estadisticas").RequireAuthorization();

        // cuantos envios hay en cada estado
        grupo.MapGet("/por-estado", async () =>
        {
            await using var db = new NpgsqlConnection(cs);
            var filas = await db.QueryAsync<ConteoFila>(
                @"SELECT estado AS Etiqueta, COUNT(*)::int AS Total
                  FROM envios GROUP BY estado ORDER BY estado");
            return Results.Ok(filas);
        });

        // cuantas unidades de cada categoría se han pedido
        grupo.MapGet("/por-categoria", async () =>
        {
            await using var db = new NpgsqlConnection(cs);
            var filas = await db.QueryAsync<ConteoFila>(
                @"SELECT c.nombre AS Etiqueta, COALESCE(SUM(d.cantidad), 0)::int AS Total
                  FROM categorias c
                  LEFT JOIN insumos i ON i.categoria_id = c.id
                  LEFT JOIN envio_detalle d ON d.insumo_id = i.id
                  GROUP BY c.nombre ORDER BY c.nombre");
            return Results.Ok(filas);
        });

        // cuantos envíos atiende cada centro
        grupo.MapGet("/por-centro", async () =>
        {
            await using var db = new NpgsqlConnection(cs);
            var filas = await db.QueryAsync<ConteoFila>(
                @"SELECT ca.nombre AS Etiqueta, COUNT(e.id)::int AS Total
                  FROM centros_acopio ca
                  LEFT JOIN envios e ON e.centro_id = ca.id
                  GROUP BY ca.nombre ORDER BY ca.nombre");
            return Results.Ok(filas);
        });
    }
}