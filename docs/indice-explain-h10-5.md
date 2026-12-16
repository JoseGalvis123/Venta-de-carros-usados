# Optimización de Búsqueda Principal con Índice Compuesto y `EXPLAIN ANALYZE` (Historia H10.5)

## 1. Contexto y Consulta Analizada

En **AutoSelect VE**, la búsqueda principal del catálogo filtra vehículos por ciudad (`city`), marca (`brand`) y rango de precio (`price_usd`), ordenando los resultados de menor a mayor precio sobre una tabla poblada con **10.000 registros** (`db/seed.ts`):

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, brand, model, year, price_usd, city
FROM vehicles
WHERE city = 'Caracas'
  AND brand = 'Toyota'
  AND price_usd BETWEEN 10000 AND 25000
ORDER BY price_usd ASC;
```
