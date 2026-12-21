BEGIN;
CREATE TABLE public.usuarios (
  id_usuario SERIAL PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  usuario varchar(50) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  activo boolean NOT NULL DEFAULT true
);

CREATE TABLE public.reservas (
  id_reserva SERIAL PRIMARY KEY,
  nombre_contacto varchar(100) NOT NULL,
  telefono varchar(15) NOT NULL,
  fecha date NOT NULL,
  hora time(6) NOT NULL,
  cantidad_personas integer NOT NULL CHECK (cantidad_personas BETWEEN 1 AND 10),
  estado varchar(20) NOT NULL DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente','Confirmada','Cancelada')),
  fecha_registro timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_usuario integer REFERENCES public.usuarios(id_usuario) ON DELETE SET NULL ON UPDATE NO ACTION
);

CREATE TABLE public.productos (
  id_producto SERIAL PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  descripcion text,
  categoria varchar(30) NOT NULL CHECK (categoria IN (
    'Pastas','Carnes','Cerdo','Pechugas','Brochetas','Sopas','Ensaladas','Piqueos',
    'Alitas','Tacu-tacu','Platos amazónicos Salvaje','Nuestra cocina','Parrillas',
    'Guarniciones','Recomendación de la casa','Café','Jugos','Infusiones','Postres'
  )),
  precio numeric(10,2) NOT NULL CHECK (precio >= 0),
  imagen_url text,
  disponible boolean NOT NULL DEFAULT true
);
COMMIT;
