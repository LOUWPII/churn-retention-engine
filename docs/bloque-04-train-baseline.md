# Bloque 4 — Pipeline de entrenamiento y baseline

**Proyecto:** Churn & Retention Decision Engine  
**Archivo:** `src/train.py`  
**Estado:** baseline entrenado y evaluado en validación

---

## Objetivo del bloque

Construir el pipeline de entrenamiento con preprocesamiento y un modelo baseline de Regresión Logística, evaluarlo en el conjunto de validación y entender el efecto del desbalance de clases.

---

## Estructura del código

### `build_preprocessor(numeric_features, categorical_features)`

Crea un `ColumnTransformer` que aplica:
- `StandardScaler` a las columnas numéricas.
- `OneHotEncoder(handle_unknown="ignore")` a las categóricas.

Se ajusta solo con `X_train` dentro del `Pipeline`, evitando *data leakage*.

### `build_baseline_pipeline(numeric_features, categorical_features)`

Crea un `Pipeline` con:
1. El preprocesador anterior.
2. `LogisticRegression(max_iter=1000, random_state=42)` como baseline.

Después se cambió a `class_weight="balanced"` para tratar el desbalance de clases.

---

## Flujo de entrenamiento

1. Cargar el CSV con `pandas`.
2. Limpiar con `clean_data` de `src/features.py`.
3. Separar `X` e `y`.
4. Dividir con `split_data` en train/val/test.
5. Obtener listas de columnas con `get_feature_lists`.
6. Construir el pipeline.
7. Ajustar con `pipeline.fit(X_train, y_train)`.
8. Evaluar en `X_val`.

---

## Resultados del baseline

### Sin `class_weight`

El modelo tendía a predecir mejor la clase mayoritaria (`No churn`), dejando escapar muchos clientes que sí se iban.

### Con `class_weight="balanced"`

Métricas en validación:

```
Accuracy: 0.7479

Matriz de confusión:
[[561 213]
 [ 53 228]]

Clase churn (1):
- Precision: 0.52
- Recall: 0.81
- F1-score: 0.63
```

### Interpretación de negocio

- **Recall 0.81:** detecta 228 de 281 clientes que realmente se iban. Se escapan 53.
- **Precision 0.52:** de 441 clientes marcados como churn, 213 son falsos positivos.

El modelo detecta mucho más churn, pero marca demasiados clientes como riesgo. Esto implica un costo en incentivos que no eran necesarios.

---

## Concepto clave: trade-off precision/recall

`class_weight="balanced"` mejora el recall a costa de la precision. No es una solución definitiva, sino un punto de partida para ajustar la decisión.

El siguiente paso es **threshold tuning**: elegir el umbral de probabilidad que mejor equilibre detectar churn con no gastar incentivos en clientes que no se iban.

---

## Próximo paso

Usar `predict_proba` y `precision_recall_curve` para evaluar distintos thresholds y elegir uno según el objetivo de negocio. Después comparar con LightGBM.
