# Comparativa Experimental: Archivo Plano (CSV) vs. PostgreSQL (Bonus H5.4)

## 1. Objetivo y Metodología

Para demostrar con datos empíricos por qué **AutoSelect VE** migra la persistencia principal hacia un motor relacional (**PostgreSQL**) en lugar de mantener archivos planos en disco, el script reproducible `scripts/benchmark-flatfile-vs-postgres.ts` (`npm run bench:storage`) evalúa ambos enfoques en igualdad de condiciones sobre los mismos **10.000 vehículos reales**:

- **Volumen de datos:** `10.000` registros (`566.2 KB` en formato CSV plano UTF-8).
- **Repeticiones:** `20` iteraciones medidas con `performance.now()` tras calentamiento de conexión.
- **Operaciones medidas:**
  1. **Búsqueda filtrada + ordenamiento:** `city = 'Caracas' AND brand = 'Toyota' AND price_usd BETWEEN 10000 AND 25000 ORDER BY price_usd ASC` (`165` coincidencias).
  2. **Actualización puntual de 1 registro:** Cambio de estado (`status`) en el vehículo ubicado a mitad del catálogo.
  3. **Reporte agregado por vendedor:** Conteo y promedio de precios agrupados por `seller_id` (`INNER JOIN users` + `GROUP BY` en PostgreSQL vs. acumulación manual en `Map` sobre CSV).

## 2. Resultados Medidos (`npm run bench:storage`)

| Operación evaluada (10.000 registros)         | Archivo Plano CSV (ms) | PostgreSQL (ms) |   Mejora en latencia   | Ventaja estructural de PostgreSQL                                                                                             |
| :-------------------------------------------- | :--------------------: | :-------------: | :--------------------: | :---------------------------------------------------------------------------------------------------------------------------- |
| **1. Búsqueda filtrada + `ORDER BY`**         |       `9.644 ms`       | **`3.127 ms`**  | **`3.1x` más rápido**  | Usa el índice B-Tree `idx_vehicles_city_brand_price` sin leer ni parsear todo el archivo ($O(\log n)$ vs $O(n)$).             |
| **2. Actualización puntual (1 fila)**         |       `8.558 ms`       | **`6.586 ms`**  | **`1.3x` más rápido**  | Modifica solo la tupla por clave primaria (`PK`) con registro WAL; el CSV debe reescribir los `566.2 KB` completos.           |
| **3. Reporte agregado (`JOIN` + `GROUP BY`)** |      `14.685 ms`       | **`13.990 ms`** | **`1.05x` más rápido** | Cruza datos normalizados de `users` y `vehicles` mediante `FOREIGN KEY`; el CSV no tiene relaciones ni validación de esquema. |

![Resultados de ejecución de npm run bench:storage comparando CSV vs PostgreSQL](./evidencias/h5-4-benchmark.png)

## 3. Conclusiones Técnicas (Más allá del Tiempo de Respuesta)

1. **Escalabilidad:** Mientras el archivo plano debe leerse y parsearse de principio a fin en cada consulta ($O(n)$), PostgreSQL mantiene tiempos de respuesta de pocos milisegundos gracias a los índices B-Tree (`idx_vehicles_city_brand_price`, `vehicles_pkey`).
2. **Integridad de datos:** PostgreSQL impone restricciones declarativas (`PRIMARY KEY`, `FOREIGN KEY`, `CHECK`, `UNIQUE`, `NOT NULL`) antes de persistir cualquier fila; un archivo plano acepta líneas corruptas o referencias huérfanas.
3. **Concurrencia y transacciones ACID (H10.6):** Dos escrituras simultáneas sobre un archivo CSV sobrescriben cambios sin aislamiento, mientras que PostgreSQL gestiona bloqueos a nivel de fila (`FOR UPDATE`) y transacciones atómicas (`BEGIN` / `COMMIT` / `ROLLBACK`).
