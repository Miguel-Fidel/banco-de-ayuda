using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

using Dapper;
using Npgsql;

public static class Esquema
{
    const string Sql = @"
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    contrasena_hash VARCHAR(200) NOT NULL,
    rol VARCHAR(20)  NOT NULL CHECK (rol IN ('beneficiario','donante','repartidor','coordinador','admin')),
    creado_en TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS beneficiarios (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL UNIQUE REFERENCES usuarios(id),
    direccion VARCHAR(200) NULL,
    latitud NUMERIC(9,6) NULL,
    longitud NUMERIC(9,6) NULL,
    necesidades_accesibilidad VARCHAR(200) NULL,
    prioridad SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS centros_acopio (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    direccion VARCHAR(200) NULL,
    latitud NUMERIC(9,6) NOT NULL,
    longitud NUMERIC(9,6) NOT NULL,
    coordinador_id INT NULL REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS insumos (
    id SERIAL PRIMARY KEY,
    centro_id INT NOT NULL REFERENCES centros_acopio(id),
    categoria_id INT NOT NULL REFERENCES categorias(id),
    nombre VARCHAR(100) NOT NULL,
    cantidad INT NOT NULL CHECK (cantidad >= 0),
    unidad VARCHAR(20) NOT NULL DEFAULT 'pieza'
);

CREATE TABLE IF NOT EXISTS envios (
    id SERIAL PRIMARY KEY,
    beneficiario_id INT NOT NULL REFERENCES beneficiarios(id),
    centro_id INT NULL REFERENCES centros_acopio(id),
    repartidor_id INT NULL REFERENCES usuarios(id),
    estado VARCHAR(20) NOT NULL DEFAULT 'Solicitado' CHECK (estado IN ('Solicitado','Asignado','En ruta','Llego','Entregado','Incidencia','Cancelado')),
    fecha_solicitud TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc'),
    fecha_entrega TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS envio_detalle (
    id SERIAL PRIMARY KEY,
    envio_id INT NOT NULL REFERENCES envios(id) ON DELETE CASCADE,
    insumo_id INT NOT NULL REFERENCES insumos(id),
    cantidad INT NOT NULL CHECK (cantidad > 0)
);

CREATE TABLE IF NOT EXISTS puntos_trayectoria (
    id BIGSERIAL PRIMARY KEY,
    envio_id INT NOT NULL REFERENCES envios(id) ON DELETE CASCADE,
    latitud NUMERIC(9,6) NOT NULL,
    longitud NUMERIC(9,6) NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')
);
CREATE INDEX IF NOT EXISTS ix_puntos_envio_fecha ON puntos_trayectoria(envio_id, fecha);

CREATE TABLE IF NOT EXISTS incidencias (
    id SERIAL PRIMARY KEY,
    envio_id INT NOT NULL REFERENCES envios(id) ON DELETE CASCADE,
    descripcion VARCHAR(300) NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT (NOW() AT TIME ZONE 'utc')
);

INSERT INTO categorias (nombre) VALUES ('Alimentos no perecederos'), ('Higiene')
ON CONFLICT (nombre) DO NOTHING;
";

    public static async Task CrearAsync(string cs)
    {
        if (string.IsNullOrWhiteSpace(cs)) return;
        try
        {
            await using var db = new NpgsqlConnection(cs);
            await db.OpenAsync();
            await db.ExecuteAsync(Sql);
            Console.WriteLine("Esquema verificado.");
        }
        catch (Exception ex)
        {
            Console.WriteLine("No se pudo crear el esquema: " + ex.Message);
        }
    }
}