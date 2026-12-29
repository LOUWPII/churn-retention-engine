# Documentación del Proyecto — Churn & Retention Decision Engine

Índice general de los bloques trabajados, con decisiones y resultados intermedios.

---

## 1. Entorno y dependencias

**Archivo:** [bloque-01-entorno-y-dependencias.md](bloque-01-entorno-y-dependencias.md)

- Se usó `uv` para gestionar entorno y dependencias.
- Se fijó Python 3.11 y se instaló `pandas`.
- Se explicó `pyproject.toml`, `uv.lock` y `.venv`.

**Decisión clave:** usar `uv` para reproducibilidad en lugar de `pip` manual.

---

## 2. Business Understanding

**Archivo:** [business-understanding.md](business-understanding.md)

- Se definió churn como abandono de clientes.
- Objetivo: predecir probabilidad de churn para apoyar retención.
- Se priorizó recall por el costo de falsos negativos.
- Se descartó `customerID` como predictora.

**Decisión clave:** el modelo apoya decisiones de retención, no solo clasifica.

---

## 3. Exploración de datos

*Integrado en Business Understanding y Feature Engineering.*

Hallazgos principales:
- `TotalCharges` llega como texto y tiene valores no numéricos.
- Esas filas coinciden con `tenure = 0` (clientes nuevos).
- Churn: 26.54% positivos, 73.46% negativos.
- Variables categóricas binarias y de cardinalidad mayor.

**Decisión clave:** no entrenar sin revisar calidad de datos.

---

## 4. Feature Engineering

**Archivo:** [bloque-03-feature-engineering.md](bloque-03-feature-engineering.md)

- Se creó `src/features.py` con tres funciones:
  - `clean_data`: limpieza del DataFrame.
  - `split_data`: división train/val/test.
  - `get_feature_lists`: columnas numéricas y categóricas.
- Se decidió no hacer encoding en `features.py`; va en el `Pipeline`.

**Decisión clave:** separar responsabilidades y evitar data leakage.

---

## 5. Pipeline de entrenamiento y baseline

**Archivo:** [bloque-04-train-baseline.md](bloque-04-train-baseline.md)

- Se construyó `ColumnTransformer` con `StandardScaler` y `OneHotEncoder`.
- Baseline: Regresión Logística.
- Se probó `class_weight="balanced"` para el desbalance de clases.

**Resultado intermedio:**
- Recall churn: 0.81
- Precision churn: 0.52
- Accuracy: 0.7479

**Decisión clave:** no hacer feature selection antes del baseline.

---

## 6. Threshold tuning con ganancia de negocio

**Archivo:** [bloque-05-threshold-tuning.md](bloque-05-threshold-tuning.md)

- Se creó `src/decision.py` con `BusinessCosts` y `business_gain`.
- Se eligió threshold maximizando ganancia, no solo métricas estadísticas.

**Resultado intermedio:**
- Threshold: 0.18
- Ganancia: $6396
- Recall: 0.97
- Precision: 0.38
- Accuracy: 0.58

**Decisión clave:** optimizar por costo/beneficio de negocio.

---

## 7. Evaluación en test

**Archivo:** [bloque-06-evaluacion-test.md](bloque-06-evaluacion-test.md)

- Se evaluó el baseline con el threshold elegido en test.
- Resultados similares a validación, sin sobreajuste del threshold.

**Resultado intermedio:**
- Test recall: 0.96
- Test precision: 0.37
- Test accuracy: 0.56

---

## 8. Comparación con LightGBM

**Archivo:** [bloque-07-comparacion-lightgbm.md](bloque-07-comparacion-lightgbm.md)

- Se entrenó LightGBM con el mismo preprocesamiento.
- Mejoró accuracy y precision, pero empeoró la ganancia.

**Resultado intermedio:**
- Ganancia LightGBM: $1872 (menor que baseline $6396)
- Accuracy: 0.64
- Precision: 0.42
- Recall: 0.93

**Decisión clave:** un modelo puede verse mejor estadísticamente y ser peor para el negocio.

---

## 8.1 Registro en MLflow y hallazgos

**Archivo:** [bloque-08-hallazgos-mlflow.md](bloque-08-hallazgos-mlflow.md)

- Cada modelo se registra en una corrida de MLflow con parámetros, métricas y pipeline.
- Ganancia: LightGBM -3900 en test frente a 702 de la Regresión Logística.
- La caída en test se explica por falsos negativos, no por el tamaño del conjunto.
- LightGBM tiene mejor PR-AUC, pero el threshold elegido reduce su ganancia.
- Pendiente: validación cruzada para medir estabilidad de la ganancia.

---

## 9. Calibración de probabilidades, gráficos diagnósticos y decisiones de negocio

**Archivo:** [bloque-09-calibracion-graficos-negocio.md](bloque-09-calibracion-graficos-negocio.md)

- MLflow registra cada corrida con parámetros, métricas y modelo completo.
- Threshold elegido con probabilidades fuera de muestra (OOF) para evitar sesgo optimista.
- Hay candidatos calibrados y no calibrados; la API carga exactamente el modelo de la corrida indicada por `MODEL_RUN_ID`.
- Gráficos en `reports/`: distribución, calibración y lift por decil con rangos de probabilidad.
- Decil 1 (mayor riesgo): tasa real de churn del 67%, con probabilidades del modelo entre ~0.71 y 0.92.

---

## 10. API de inferencia con FastAPI

**Archivo:** [bloque-10-api-fastapi.md](bloque-10-api-fastapi.md)

- `CustomerData` valida las 19 variables que recibe `POST /predict`.
- `lifespan` carga el modelo y su threshold desde la misma corrida de MLflow al iniciar la API.
- El modelo y el threshold se guardan en `app.state` y se obtienen mediante inyección de dependencias.
- `GET /health` comprueba disponibilidad; `POST /predict` devuelve probabilidad, threshold y clasificación.
- El tipo de modelo depende del run indicado por `MODEL_RUN_ID`; la corrida calibrada también se probó con el test de integración.
- La acción de retención sigue pendiente y no se presenta como recomendación validada.

---

## 11. Testing automatizado

**Archivo:** [bloque-11-testing.md](bloque-11-testing.md)

- Se probaron la regla del threshold, el esquema Pydantic, la limpieza y división de datos y los endpoints.
- La API se prueba con un modelo simulado; una prueba aparte carga el artefacto real de MLflow cuando sus variables están configuradas.
- La suite completa dio `34 passed` con el run local configurado.

**Decisión clave:** mantener las pruebas comunes independientes de la base y los artefactos locales de MLflow para poder ejecutarlas en CI.

---

## 12. Frontend y recorrido interactivo

**Archivo:** [bloque-12-frontend-how-it-works.md](bloque-12-frontend-how-it-works.md)

- Se creó `frontend/` con Next.js, TypeScript y tema claro.
- La demo permite enviar los 19 campos de cliente a FastAPI desde el navegador.
- Las cuatro etapas de **How it works** abren páginas con explicación de funciones, integración, código y enlaces al repositorio.
- Las gráficas estáticas se identifican como artefactos de un run específico.
- `npm run lint` y `npm run build` terminaron correctamente.

**Decisión clave:** mantener la inferencia en FastAPI; el frontend recopila y presenta datos sin duplicar la lógica del modelo ni recomendar acciones de retención.

---

## 13. Evaluación de aprendizaje

**Archivo:** [evaluacion-proyecto.html](evaluacion-proyecto.html)

Cuestionario interactivo con preguntas sobre los conceptos trabajados.

---

## Próximos pasos

1. Resolver cómo entregar el artefacto y la configuración de MLflow al entorno de despliegue.
2. Configurar el origen CORS del frontend cuando se publique la demo.
3. Documentar el modelo y sus limitaciones en una model card.
