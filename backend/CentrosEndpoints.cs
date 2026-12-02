using Dapper;
using Npgsql;

public class CentroFila
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public string? Direccion { get; set; }
    public decimal Latitud { get; set; }
    public decimal Longitud { get; set; }
}

public class InsumoFila
{
    public int Id { get; set; }
    public string Nombre { get; set; } = "";
    public int Cantidad { get; set; }
    public string? Unidad { get; set; }
    public string? Categoria { get; set; }
}

public static class CentrosEndpoints
{
    public static void MapCentrosEndpoints(this WebApplication app, string cs)
    {
        // RequireAuthorization() porque hay que haber iniciado sesion
        var grupo = app.MapGroup("/api").RequireAuthorization();

        // lista de centros de acopio
        grupo.MapGet("/centros", async () =>
        {
            await using var db = new NpgsqlConnection(cs);
            var filas = await db.QueryAsync<CentroFila>(
                @"SELECT id AS Id, nombre AS Nombre, direccion AS Direccion,
                         latitud AS Latitud, longitud AS Longitud
                  FROM centros_acopio ORDER BY nombre");
            return Results.Ok(filas);
        });

        // Inventario de un centro
        grupo.MapGet("/centros/{id:int}/insumos", async (int id) =>
        {
            await using var db = new NpgsqlConnection(cs);
            var filas = await db.QueryAsync<InsumoFila>(
                @"SELECT i.id AS Id, i.nombre AS Nombre, i.cantidad AS Cantidad,
                         i.unidad AS Unidad, c.nombre AS Categoria
                  FROM insumos i JOIN categorias c ON c.id = i.categoria_id
                  WHERE i.centro_id = @id
                  ORDER BY c.nombre, i.nombre", new { id });
            return Results.Ok(filas);
        });

        // Catalogo
        grupo.MapGet("/catalogo", async () =>
        {
            await using var db = new NpgsqlConnection(cs);
            var filas = await db.QueryAsync<InsumoFila>(
                @"SELECT MIN(i.nombre) AS Nombre, c.nombre AS Categoria,
                         MIN(i.unidad) AS Unidad, CAST(SUM(i.cantidad) AS INT) AS Cantidad
                  FROM insumos i JOIN categorias c ON c.id = i.categoria_id
                  GROUP BY LOWER(i.nombre), c.nombre
                  ORDER BY c.nombre, MIN(i.nombre)");
            return Results.Ok(filas);
        });
    }
}