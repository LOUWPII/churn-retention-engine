# Bloque 6 — Evaluación del baseline en el conjunto de prueba

**Proyecto:** Churn & Retention Decision Engine  
**Archivo:** `src/train.py`

---

## Objetivo del bloque

Evaluar el modelo baseline con el threshold elegido en validación, usando el conjunto de prueba una sola vez, sin reajustar el threshold.

---

## Procedimiento

1. Entrenar el pipeline con `X_train`.
2. Elegir el threshold con `find_best_threshold_manual` usando validación.
3. Evaluar en validación con ese threshold.
4. Evaluar en test con el mismo threshold, sin recalcularlo.

---

## Resultados

### Threshold elegido

- **Threshold:** 0.18
- **Ganancia de negocio en validación:** $6396.00

### Validación

```
Matriz de confusión:
[[336 438]
 [  8 273]]

Clase churn:
- Precision: 0.38
- Recall: 0.97
- Accuracy: 0.58
```

### Test

```
Matriz de confusión:
[[325 450]
 [ 12 268]]

Clase churn:
- Precision: 0.37
- Recall: 0.96
- Accuracy: 0.56
```

---

## Interpretación

Los resultados en validación y test son muy similares, lo que indica que el threshold no sobreajustó a validación.

El modelo detecta casi todo el churn, pero con muchos falsos positivos. Esto es consecuencia de los parámetros de negocio dados, que favorecen maximizar recall aunque la precision sea baja.

---

## Próximo bloque

Entrenar LightGBM con el mismo preprocesamiento y comparar con el baseline usando los mismos parámetros de negocio y el mismo procedimiento de evaluación.
