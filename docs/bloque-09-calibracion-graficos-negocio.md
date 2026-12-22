# Bloque 09 — Calibración de probabilidades, gráficos diagnósticos y decisiones de negocio

**Proyecto:** Churn & Retention Decision Engine  
**Archivos:** `src/diagnostics.py`, `src/graficos.py`, `src/train.py`, `src/decision.py`  
**Resultados:** `reports/`

---

## 1. Objetivo del bloque

Pasar de un modelo que solo entrega una probabilidad a un sistema que soporte **decisiones de negocio concretas**. Se integraron tres mejoras:

- **MLflow** como centro de experimentos (tracking, parámetros, métricas y modelos).
- **Calibración de probabilidades** para que los valores del modelo sean más creíbles.
- **Gráficos diagnósticos** para explicar el modelo a audiencias no técnicas.

---

## 2. MLflow: registro de experimentos

Cada corrida de entrenamiento se registra en el experimento `churn-retention-engine` con:

| Qué se registra | Ejemplo |
|---|---|
| Parámetros | `model_type`, `threshold`, costos de negocio |
| Métricas de validación | `val_gain`, `val_recall_churn`, `val_precision_churn` |
| Métricas de prueba | `test_gain`, `test_recall_churn`, `test_precision_churn` |
| Modelo | Pipeline completo (preprocesamiento + clasificador) guardado como artefacto |

**Ventaja:** Se puede comparar la Regresión Logística contra LightGBM lado a lado, ver cuál eligió mejor threshold y cuál generó más ganancia por cliente, sin depender de apuntes sueltos.

**Comando para abrir la interfaz:**

```bash
uv run mlflow ui
```

---

## 3. Threshold tuning con probabilidades fuera de muestra (OOF)

En lugar de elegir el threshold con los mismos datos de entrenamiento, se usa **validación cruzada para generar probabilidades fuera de muestra** (`cross_val_predict`):

1. El modelo entrena en 4 de 5 folds y predice en el quinto.
2. Se repite hasta que cada cliente de entrenamiento tiene una probabilidad generada por un modelo que **no lo vio**.
3. Con esas probabilidades honestas, se busca el threshold que maximiza la **ganancia de negocio**.

Esto evita que el threshold esté "ajustado a mano" sobre los mismos datos que se evalúan.

---

## 4. Calibración de probabilidades

Un modelo puede ordenar bien a los clientes (quién tiene más riesgo que otro) pero dar números poco realistas (por ejemplo, decir 0.8 cuando en realidad se van el 40 %).

`src/diagnostics.py` aplica **CalibratedClassifierCV** con método `sigmoid`:

1. Entrena el modelo base con `X_train`.
2. Pide sus probabilidades para `X_val` (datos que el modelo no usó).
3. Entrena el calibrador comparando esas probabilidades con `y_val` (la realidad).
4. Corrige las probabilidades en `X_test`.

### Resultado obtenido

| Conjunto | Brier antes | Brier después |
|---|---|---|
| Validación | 0.1646 | 0.1291 |
| Prueba | 0.1776 | 0.1460 |

El Brier score es más bajo después de calibrar, lo que significa que las probabilidades son más confiables.

---

## 5. Gráficos diagnósticos (`src/graficos.py`)

Se generan tres imágenes en `reports/` para explicar el modelo sin necesidad de leer código:

### a) Distribución de probabilidades

Muestra dos histogramas: clientes que se quedaron y clientes que se fueron. Permite ver si el modelo logra separar a ambos grupos o si las puntuaciones se superponen demasiado.

### b) Curva de calibración

Compara la probabilidad que predice el modelo con la tasa real de churn observada. Si la curva está cerca de la diagonal, las probabilidades son confiables. En este proyecto se observó una "barriga" entre 0.2 y 0.8, donde el modelo se aleja de la diagonal perfecta.

### c) Lift por decil con rangos de probabilidad

Divide a los clientes en 10 grupos ordenados del mayor al menor riesgo predicho. Para cada decil muestra:

- **Barras:** la tasa real de churn observada (cuántos realmente se fueron).
- **Anotación sobre cada barra:** el rango de probabilidades que el modelo asignó a ese decil (mínimo y máximo).
- **Línea roja:** la tasa promedio general de churn.

**Hallazgo clave:** el decil 1 (mayor riesgo predicho) tuvo una tasa real de churn del **67%**, con probabilidades del modelo entre aproximadamente 0.71 y 0.92.

---

## 6. Decisiones de negocio respaldadas por el modelo

Gracias a los gráficos y la calibración, el proyecto pasa de "predecir quién se va" a "decidir a quién contactar":

- **Decil 1 (mayor riesgo):** tasa real del 67%. Candidato ideal para llamada directa o descuento.
- **Deciles 2-3:** riesgo medio. Candidatos para llamada de seguimiento.
- **Deciles 4-10:** riesgo bajo. No se gastan incentivos aquí.

Esto evita ofrecer descuentos a clientes que no se iban a ir, y evita dejar escapar a clientes que sí se iban.

---

## 7. Limitaciones documentadas

- Los parámetros de negocio (costos de falso positivo y falso negativo) son **supuestos ilustrativos**, no valores reales de una empresa operativa.
- El threshold se elige con validación cruzada, pero la ganancia en test sigue teniendo varianza porque depende de pocos errores caros (falsos negativos).
- LightGBM tiene mejor PR-AUC (ordena mejor), pero la Regresión Logística generó más ganancia con los costos actuales.

---

## 8. Próximos pasos para el proyecto

1. Crear `src/api.py` con FastAPI para servir el modelo desde una API.
2. Agregar pruebas con `pytest` para limpieza, decisión y endpoint.
3. Crear `Dockerfile` para dejar la aplicación lista para despliegue.
4. Agregar GitHub Actions para correr pruebas automáticamente.
5. Documentar el modelo con una "model card" que incluya supuestos, alcance y limitaciones.

---

## 9. Estructura final del repositorio (resumida)

```
churn-retention-engine/
├── data/                 # Datos crudos (no se suben a Git)
├── src/
│   ├── explore.py        # Exploración inicial
│   ├── features.py       # Limpieza y división de datos
│   ├── train.py          # Entrenamiento, MLflow y evaluación
│   ├── decision.py       # Función de ganancia y threshold
│   ├── diagnostics.py    # Calibración de probabilidades
│   ├── graficos.py       # Gráficos diagnósticos
│   └── __init__.py
├── docs/
│   ├── README.md                         # Índice general
│   ├── business-understanding.md
│   ├── bloque-01-entorno-y-dependencias.md
│   ├── bloque-03-feature-engineering.md
│   ├── bloque-04-train-baseline.md
│   ├── bloque-05-threshold-tuning.md
│   ├── bloque-06-evaluacion-test.md
│   ├── bloque-07-comparacion-lightgbm.md
│   ├── bloque-08-hallazgos-mlflow.md
│   └── bloque-09-calibracion-graficos-negocio.md
├── reports/                    # Gráficos y tablas generadas
├── pyproject.toml
└── uv.lock
```
