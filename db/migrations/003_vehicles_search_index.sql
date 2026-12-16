-- Migración 003 · Índice compuesto para la búsqueda principal del catálogo (Historia H10.5)
-- Optimiza las consultas filtradas por ciudad (city), marca (brand) y rango de precio (price_usd),
-- evitando el recorrido secuencial (Seq Scan) y el ordenamiento adicional (Sort) sobre 10.000+ filas.
CREATE INDEX idx_vehicles_city_brand_price
  ON vehicles (city, brand, price_usd);