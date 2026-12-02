
IF DB_ID('BancoAyuda') IS NULL CREATE DATABASE BancoAyuda;
GO
USE BancoAyuda;
GO

/* $env:ConnectionStrings__Default = 'Host=dpg-dc7mmlm1egvs7393ubvg-a.oregon-postgres.render.com;Port=5432;Database=banco_ayuda_db;Username=banco_ayuda_db_user;Password=FFjiXKRllw8OOtIDu5kTULAYUO5EMSro;SSL Mode=Require;Trust Server Certificate=true' */

-- 1. usuarios: cuentas del sistema, con rol
CREATE TABLE usuarios (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nombre NVARCHAR(100) NOT NULL,
    correo NVARCHAR(150) NOT NULL UNIQUE,
    contrasena_hash NVARCHAR(200) NOT NULL,
    rol NVARCHAR(20)  NOT NULL
        CHECK (rol IN ('beneficiario','donante','repartidor','coordinador','admin')),
    creado_en DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- 2. beneficiarios: datos de quien recibe ayuda
CREATE TABLE beneficiarios (
    id INT IDENTITY(1,1) PRIMARY KEY,
    usuario_id INT NOT NULL UNIQUE REFERENCES usuarios(id),
    direccion NVARCHAR(200) NULL,
    latitud DECIMAL(9,6)  NULL,
    longitud DECIMAL(9,6)  NULL,
    necesidades_accesibilidad NVARCHAR(200) NULL, -- ej. 'adulto mayor', 'movilidad reducida'
    prioridad TINYINT NOT NULL DEFAULT 0 -- 0 normal, 1 alta (accesibilidad)
);

-- 3. centros_acopio
CREATE TABLE centros_acopio (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nombre NVARCHAR(100) NOT NULL,
    direccion NVARCHAR(200) NULL,
    latitud DECIMAL(9,6) NOT NULL,
    longitud DECIMAL(9,6) NOT NULL,
    coordinador_id INT NULL REFERENCES usuarios(id)
);

-- 4. categorias: alimentos / higiene
CREATE TABLE categorias (
    id INT IDENTITY(1,1) PRIMARY KEY,
    nombre NVARCHAR(50) NOT NULL UNIQUE
);

-- 5. insumos: inventario por centro
CREATE TABLE insumos (
    id INT IDENTITY(1,1) PRIMARY KEY,
    centro_id INT NOT NULL REFERENCES centros_acopio(id),
    categoria_id INT NOT NULL REFERENCES categorias(id),
    nombre NVARCHAR(100) NOT NULL,
    cantidad INT NOT NULL CHECK (cantidad >= 0),
    unidad NVARCHAR(20) NOT NULL DEFAULT 'pieza'
);

-- 6. envios: flujo Solicitado > Asignado > En ruta > Llego > Entregado
CREATE TABLE envios (
    id INT IDENTITY(1,1) PRIMARY KEY,
    beneficiario_id INT NOT NULL REFERENCES beneficiarios(id),
    centro_id INT NULL REFERENCES centros_acopio(id),
    repartidor_id INT NULL REFERENCES usuarios(id),
    estado NVARCHAR(20) NOT NULL DEFAULT 'Solicitado'
        CHECK (estado IN ('Solicitado','Asignado','En ruta','Llego','Entregado','Incidencia','Cancelado')),
    fecha_solicitud DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    fecha_entrega DATETIME2 NULL
);

-- 7. envio_detalle: que insumos y cuantos lleva cada envio
CREATE TABLE envio_detalle (
    id INT IDENTITY(1,1) PRIMARY KEY,
    envio_id  INT NOT NULL REFERENCES envios(id) ON DELETE CASCADE,
    insumo_id INT NOT NULL REFERENCES insumos(id),
    cantidad  INT NOT NULL CHECK (cantidad > 0)
);

-- 8. puntos_trayectoria: un punto GPS cada 10-15 s
CREATE TABLE puntos_trayectoria (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    envio_id INT NOT NULL REFERENCES envios(id) ON DELETE CASCADE,
    latitud  DECIMAL(9,6) NOT NULL,
    longitud DECIMAL(9,6) NOT NULL,
    fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX ix_puntos_envio_fecha ON puntos_trayectoria(envio_id, fecha);

-- Opcional: incidencias
CREATE TABLE incidencias (
    id INT IDENTITY(1,1) PRIMARY KEY,
    envio_id INT NOT NULL REFERENCES envios(id) ON DELETE CASCADE,
    descripcion NVARCHAR(300) NOT NULL,
    fecha DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- Datos base
INSERT INTO categorias (nombre) VALUES (N'Alimentos no perecederos'), (N'Higiene');
GO
