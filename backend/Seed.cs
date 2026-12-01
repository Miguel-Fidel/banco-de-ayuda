using Dapper;
using Microsoft.Data.SqlClient;

public static class Seed
{
    public static async Task EjecutarAsync(string cs)
    {
        if (string.IsNullOrWhiteSpace(cs)) return;

        try
        {
            await using var db = new SqlConnection(cs);
            await db.OpenAsync();
            var centros = await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM centros_acopio");
            if (centros > 0) return;

            await using var tx = await db.BeginTransactionAsync();

            async Task<int> Usuario(string nombre, string correo, string clave, string rol) =>
                await db.ExecuteScalarAsync<int>(
                    @"INSERT INTO usuarios (nombre, correo, contrasena_hash, rol)
                      OUTPUT INSERTED.id VALUES (@nombre, @correo, @hash, @rol)",
                    new { nombre, correo, hash = BCrypt.Net.BCrypt.HashPassword(clave), rol }, tx);

            await Usuario("Administrador", "admin@banco.com", "Admin123", "admin");
            var coordId = await Usuario("Coordinador Demo", "coord@banco.com", "Coord123", "coordinador");
            await Usuario("Repartidor Demo", "repartidor@banco.com", "Repar123", "repartidor");
            await Usuario("Donante Demo", "donante@banco.com", "Donan123", "donante");

            var catAlimentos = await db.ExecuteScalarAsync<int>(
                "SELECT id FROM categorias WHERE nombre = N'Alimentos no perecederos'", transaction: tx);
            var catHigiene = await db.ExecuteScalarAsync<int>(
                "SELECT id FROM categorias WHERE nombre = N'Higiene'", transaction: tx);

            var listaCentros = new[]
            {
                (Nombre: "Centro Comunitario Centro", Dir: "Zona Centro, Teziutlán", Lat: 19.8175m, Lng: -97.3590m),
                (Nombre: "Centro de Acopio Norte", Dir: "Zona Norte, Teziutlán", Lat: 19.8330m, Lng: -97.3560m),
                (Nombre: "Centro de Acopio Sur", Dir: "Zona Sur, Teziutlán", Lat: 19.8010m, Lng: -97.3650m),
            };

            var insumos = new (string Nombre, int Cat, string Unidad)[]
            {
                ("Arroz", catAlimentos, "kg"),
                ("Frijol", catAlimentos, "kg"),
                ("Atún en lata", catAlimentos, "pieza"),
                ("Aceite", catAlimentos, "litro"),
                ("Pasta para sopa", catAlimentos, "paquete"),
                ("Jabón de barra", catHigiene, "pieza"),
                ("Pasta dental", catHigiene, "pieza"),
                ("Papel higiénico", catHigiene, "rollo"),
                ("Shampoo", catHigiene, "pieza"),
            };

            for (int i = 0; i < listaCentros.Length; i++)
            {
                var c = listaCentros[i];
                var centroId = await db.ExecuteScalarAsync<int>(
                    @"INSERT INTO centros_acopio (nombre, direccion, latitud, longitud, coordinador_id)
                      OUTPUT INSERTED.id VALUES (@Nombre, @Dir, @Lat, @Lng, @coordId)",
                    new { c.Nombre, c.Dir, c.Lat, c.Lng, coordId }, tx);

                foreach (var ins in insumos)
                {
                    // el centro Norte no tiene papel higiénico, sirve para probar el reparto por inventario
                    if (i == 1 && ins.Nombre == "Papel higiénico") continue;

                    await db.ExecuteAsync(
                        @"INSERT INTO insumos (centro_id, categoria_id, nombre, cantidad, unidad)
                          VALUES (@centroId, @cat, @nombre, 40, @unidad)",
                        new { centroId, cat = ins.Cat, nombre = ins.Nombre, unidad = ins.Unidad }, tx);
                }
            }

            await tx.CommitAsync();
            Console.WriteLine("Datos de demostración creados.");
        }
        catch (Exception ex)
        {
            // Si la base no esta disponible la app arranca igual
            Console.WriteLine("No se pudo sembrar la base: " + ex.Message);
        }
    }
}