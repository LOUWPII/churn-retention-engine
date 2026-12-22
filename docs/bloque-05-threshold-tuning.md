# Bloque 5 — Threshold tuning con función de ganancia de negocio

**Proyecto:** Churn & Retention Decision Engine  
**Archivo:** `src/decision.py`

---

## Objetivo del bloque

Elegir el threshold de decisión del modelo maximizando una **función de ganancia de negocio**, en lugar de usar el valor por defecto de 0.5 o solo métricas estadísticas.

---

## Parámetros de negocio utilizados

Los parámetros fueron proporcionados como supuestos del proyecto, no definidos por el ingeniero:

- `value_per_retained_customer`: `65 * 12 * 0.3`
  - Cargos mensuales promedio × 12 meses × probabilidad de que el incentivo retenga al cliente.
- `cost_per_false_incentive`: `65 * 0.15 * 12`
  - Descuento del 15% sobre cargos anuales para clientes que no se iban.
- `cost_per_missed_churn`: `65 * 12`
  - Cargos anuales perdidos por no detectar churn real.

Estos valores determinan qué threshold es óptimo para la empresa.

---

## Funciones implementadas

### `business_gain(tp, fp, fn, tn, costs)`

Calcula la ganancia total según la matriz de confusión:

```
ganancia = TP * valor_retener - FP * costo_incentivo_falso - FN * costo_perder_cliente
```

### `find_best_threshold_manual(y_true, y_proba, costs)`

Evalúa manualmente distintos thresholds y elige el de mayor ganancia. Devuelve el threshold óptimo, la ganancia máxima y un diccionario con resultados por threshold.

### `find_best_threshold_sklearn(pipeline, X_train, y_train, costs)`

Usa `TunedThresholdClassifierCV` con una métrica personalizada basada en `business_gain`.

---

## Resultado obtenido en validación

Con los parámetros dados, el threshold elegido produjo:

```
Matriz de confusión:
[[336 438]
 [  8 273]]

Clase churn (1):
- Precision: 0.38
- Recall: 0.97
- F1-score: 0.55

Accuracy: 0.58
```

### Interpretación

- **Recall 0.97:** se detectan 273 de 281 clientes que realmente se iban. Solo se escapan 8.
- **Precision 0.38:** de 711 clientes marcados como churn, 438 son falsos positivos.

Con estos parámetros, la función de ganancia favorece detectar casi todo el churn aunque eso implique ofrecer incentivos a muchos clientes que no se iban. Esto no es un error del código: es la consecuencia de los costos definidos por el negocio.

---

## Lección de ML Engineering

El threshold no se elige solo por métricas estadísticas, sino por el costo/beneficio que la empresa asigna a cada tipo de error. El rol del ingeniero es implementar correctamente esa lógica, no definir los costos.

---

## Próximo bloque

Evaluar el threshold elegido en el conjunto de prueba y comparar el baseline con LightGBM usando los mismos parámetros de negocio.
