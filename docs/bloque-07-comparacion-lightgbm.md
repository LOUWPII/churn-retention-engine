# Bloque 7 — Comparación baseline vs LightGBM

**Proyecto:** Churn & Retention Decision Engine

---

## Objetivo del bloque

Comparar la Regresión Logística (baseline) con LightGBM usando el mismo preprocesamiento, la misma evaluación y la misma función de ganancia de negocio.

---

## Resultados

### Baseline — Regresión Logística

- Threshold: 0.18
- Ganancia en validación: **$6396**
- Precision churn: 0.38
- Recall churn: 0.97
- Accuracy: 0.58

### LightGBM

- Threshold: 0.09
- Ganancia en validación: **$1872**
- Precision churn: 0.42
- Recall churn: 0.93
- Accuracy: 0.64

---

## Interpretación

LightGBM mejoró accuracy y precision, pero **empeoró la ganancia de negocio**. Esto muestra que un modelo puede verse mejor estadísticamente y ser peor financieramente.

La razón principal es que la función de ganancia depende del threshold elegido y de los costos asignados a falsos positivos y falsos negativos. Con los parámetros dados, el baseline produjo más ganancia.

---

## ¿Por qué puede pasar esto?

- El threshold elegido por LightGBM fue distinto al del baseline.
- Los falsos positivos tienen un costo directo en incentivos.
- Los falsos negativos tienen un costo alto en ingresos perdidos.
- La ganancia no mide solo “qué tan bien clasifica”, sino “qué decisión produce más beneficio con esos costos”.

---

## Lección de ML Engineering

No se elige un modelo solo por accuracy o F1. Se evalúa también cómo se usa su probabilidad y qué costo tiene cada error para el negocio.

---

## Próximo paso

Revisar si los parámetros de negocio son representativos y, si hace falta, ajustar hiperparámetros de LightGBM y volver a evaluar con la misma función de ganancia.
