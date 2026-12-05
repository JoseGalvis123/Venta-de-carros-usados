-- Migración 002 · Esquema relacional completo de AutoSelect VE (H10.2)
-- Incluye 7 tablas normalizadas, 2 relaciones N:M (favorites y comparison_vehicles),
-- claves primarias y foráneas, restricciones NOT NULL, UNIQUE y CHECK, e índices.

CREATE TABLE users (
  id            integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name     text        NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 100),
  email         text        NOT NULL UNIQUE CHECK (char_length(trim(email)) BETWEEN 5 AND 150 AND position('@' IN email) > 1),
  password_hash text        NOT NULL CHECK (char_length(password_hash) >= 8),
  phone         text        NOT NULL CHECK (char_length(trim(phone)) BETWEEN 7 AND 25),
  role          text        NOT NULL DEFAULT 'comprador' CHECK (role IN ('comprador', 'vendedor', 'concesionario')),
  city          text        NOT NULL CHECK (char_length(trim(city)) BETWEEN 2 AND 80),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE vehicles (
  id            integer        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seller_id     integer        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand         text           NOT NULL CHECK (char_length(trim(brand)) BETWEEN 1 AND 60),
  model         text           NOT NULL CHECK (char_length(trim(model)) BETWEEN 1 AND 80),
  year          integer        NOT NULL CHECK (year BETWEEN 1950 AND EXTRACT(YEAR FROM now())::integer + 1),
  price_usd     numeric(12, 2) NOT NULL CHECK (price_usd > 0),
  mileage_km    integer        NOT NULL CHECK (mileage_km >= 0),
  transmission  text           NOT NULL CHECK (transmission IN ('automatica', 'sincronica')),
  fuel_type     text           NOT NULL CHECK (fuel_type IN ('gasolina', 'diesel', 'hibrido', 'electrico')),
  city          text           NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 80),
  color         text           NOT NULL CHECK (char_length(trim(color)) BETWEEN 1 AND 40),
  description   text           NOT NULL DEFAULT '',
  image_url     text           NOT NULL CHECK (char_length(trim(image_url)) > 0),
  status        text           NOT NULL DEFAULT 'disponible' CHECK (status IN ('disponible', 'reservado', 'vendido')),
  created_at    timestamptz    NOT NULL DEFAULT now()
);

CREATE TABLE vehicle_specs (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id  integer NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  category    text    NOT NULL CHECK (char_length(trim(category)) BETWEEN 1 AND 60),
  spec_value  text    NOT NULL CHECK (char_length(trim(spec_value)) BETWEEN 1 AND 200),
  UNIQUE (vehicle_id, category)
);

-- Relación N:M #1: users <-> vehicles (Garage de favoritos)
CREATE TABLE favorites (
  id          integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     integer     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id  integer     NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, vehicle_id)
);

CREATE TABLE comparisons (
  id             integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        integer     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          text        NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  weight_price   integer     NOT NULL DEFAULT 40 CHECK (weight_price BETWEEN 0 AND 100),
  weight_year    integer     NOT NULL DEFAULT 30 CHECK (weight_year BETWEEN 0 AND 100),
  weight_mileage integer     NOT NULL DEFAULT 30 CHECK (weight_mileage BETWEEN 0 AND 100),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (weight_price + weight_year + weight_mileage = 100)
);

-- Relación N:M #2: comparisons <-> vehicles (Vehículos evaluados en una comparativa)
CREATE TABLE comparison_vehicles (
  comparison_id integer NOT NULL REFERENCES comparisons(id) ON DELETE CASCADE,
  vehicle_id    integer NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  position      integer NOT NULL CHECK (position BETWEEN 1 AND 4),
  PRIMARY KEY (comparison_id, vehicle_id),
  UNIQUE (comparison_id, position)
);

CREATE TABLE appointments (
  id           integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id   integer     NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  buyer_id     integer     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  location     text        NOT NULL CHECK (char_length(trim(location)) BETWEEN 3 AND 160),
  status       text        NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmada', 'cancelada', 'completada')),
  notes        text        NOT NULL DEFAULT '',
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Índices para consultas frecuentes del catálogo y filtros con 10.000+ registros
CREATE INDEX idx_vehicles_status_brand_price ON vehicles (status, brand, price_usd);
CREATE INDEX idx_vehicles_year ON vehicles (year DESC);
CREATE INDEX idx_vehicles_seller ON vehicles (seller_id);
CREATE INDEX idx_appointments_vehicle_date ON appointments (vehicle_id, scheduled_at);
