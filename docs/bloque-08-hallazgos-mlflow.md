# Bloque 8 — Registro de experimentos en MLflow y hallazgos

**Proyecto:** Churn & Retention Decision Engine
**Archivos:** `src/train.py`, `src/decision.py`
**Experimento MLflow:** `churn-retention-engine`

---

## 1. Qué se implementó

- Cada modelo candidato se entrena dentro de una corrida (`mlflow.start_run`).
- Se registran parámetros: `model_type`, `threshold`, costos de negocio.
- Se registran métricas de validación (`val_*`) y de test (`test_*`).
- Se guarda el pipeline completo como artefacto (`model`).
- El threshold se elige **solo con validación**. Test se evalúa una vez, con ese threshold fijo.
- La selección del candidato usa la ganancia de **validación**. Test solo se reporta.

---

## 2. Resultados registrados en MLflow

### Regresión Logística (`logistic_regression`)

| Métrica | Validación | Test |
|---|---|---|
| Precision churn | 0.384 | 0.373 |
| Recall churn | 0.972 | 0.957 |
| Accuracy | 0.577 | 0.562 |
| PR-AUC | 0.654 | 0.580 |
| **Ganancia** | **6396** | **702** |

### LightGBM (`lightgbm`)

| Métrica | Validación | Test |
|---|---|---|
| Precision churn | 0.417 | 0.408 |
| Recall churn | 0.925 | 0.907 |
| Accuracy | 0.635 | 0.627 |
| PR-AUC | 0.676 | 0.589 |
| **Ganancia** | **1872** | **-3900** |

---

## 3. Hallazgos

### Hallazgo 1 — La caída de ganancia en test no se debe al tamaño del conjunto

Validación y test tienen el mismo número de clientes (1055). La diferencia viene de los errores:

| Conjunto (Regresión Logística) | TP | FP | FN | Ganancia |
|---|---|---|---|---|
| Validación | 273 | 438 | 8 | 6396 |
| Test | 268 | 450 | 12 | 702 |

Test tuvo 4 falsos negativos más (costo 780 cada uno) y más falsos positivos. Pocas diferencias en errores caros mueven mucho la ganancia.

### Hallazgo 2 — Las métricas de clasificación sí son estables

Entre validación y test, recall y precision cambian muy poco. Eso sugiere que el threshold generaliza razonablemente bien.

**Pero** la ganancia no es igual de estable, por lo que no debe leerse como ausencia total de optimismo.

### Hallazgo 3 — Sesgo optimista al elegir el threshold

El threshold se elige buscando el máximo de ganancia en validación. Cuando se elige el máximo de una cantidad con ruido, el valor de validación queda inflado. Por eso `val_gain` siempre parecerá mejor que `test_gain`.

Esto no es overfitting clásico del modelo, pero sí es un sesgo de **selección del threshold**.

### Hallazgo 4 — LightGBM rankea mejor, aunque gane menos dinero

LightGBM tiene **mejor PR-AUC** en validación (0.676 vs 0.654) y en test (0.589 vs 0.580). PR-AUC no depende del threshold: mide qué tan bien ordena los clientes por riesgo.

La ganancia de LightGBM es menor porque el threshold elegido (0.09) produce más falsos positivos. Es decir: **el problema está en la decisión, no necesariamente en la capacidad de ordenar clientes**.

### Hallazgo 5 — No se usó validación cruzada

La evaluación actual usa una sola partición de validación y una de test. Esto no permite saber cuánto varía la ganancia entre distintas particiones de los datos. Es una brecha metodológica que debe corregirse antes de tomar decisiones definitivas.

---

## 4. Conclusiones provisionales

- Con los costos actuales, la Regresión Logística produce más ganancia.
- LightGBM ordena mejor a los clientes (PR-AUC) pero su threshold elegido no maximiza la ganancia.
- La ganancia en test tiene alta varianza; no debe interpretarse como un número exacto.
- La decisión sobre el modelo no debe tomarse con una sola partición.

---

## 5. Próximo paso

Medir la estabilidad de la ganancia con **validación cruzada**: en cada fold se elige el threshold con el fold de entrenamiento interno y se evalúa en el fold de validación. Así se obtiene una distribución de ganancias y no un único número.

Pendiente de definir con el negocio: si el incentivo también se paga a los clientes que sí se iban (TP).
