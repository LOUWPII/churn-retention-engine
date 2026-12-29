# Bloque 12 — Frontend y recorrido interactivo del sistema

**Proyecto:** Churn & Retention Decision Engine
**Frontend:** Next.js 16, React, TypeScript y CSS
**Integración:** el navegador llama directamente a FastAPI

---

## 1. Objetivo

La demo web permite explorar el proyecto, enviar un perfil de cliente a `POST /predict` y entender el camino desde la preparación de datos hasta la respuesta de inferencia. El frontend presenta la predicción del modelo; no vuelve a implementar el modelo ni convierte el riesgo en una acción de retención.

La página de inicio conserva cuatro secciones —Overview, Predict, Model insights y How it works—. Las cuatro tarjetas de **How it works** abren páginas independientes con explicaciones, código y enlaces al repositorio.

---

## 2. Cómo recorrer las páginas

Las rutas de las etapas son:

| Ruta | Tema |
| --- | --- |
| `/how-it-works/datos` | Limpieza, particiones y listas de variables |
| `/how-it-works/modelo` | Preprocesamiento, candidatos, calibración, OOF y registro |
| `/how-it-works/decision` | Supuestos de negocio, ganancia y threshold |
| `/how-it-works/servicio` | Esquema HTTP, carga MLflow, FastAPI y solicitud desde Next.js |

Cada página contiene un índice de secciones, una vista del flujo de entrada a salida, explicaciones de funciones, bloques de código con numeración de líneas y navegación a la etapa anterior o siguiente. En cada ejemplo, **Código fuente** abre el archivo completo en GitHub. Al final se enlazan los tests relacionados.

El contenido explicativo y los fragmentos se mantienen en `frontend/src/app/how-it-works/stages.ts`; la plantilla de ruta y presentación están en `frontend/src/app/how-it-works/[slug]/page.tsx` y `stage-detail.tsx`. Los fragmentos están seleccionados para explicar responsabilidades, por lo que el archivo fuente enlazado sigue siendo la referencia completa y debe revisarse cuando cambie la implementación.

---

## 3. Etapa Datos

La documentación enlaza las funciones de `src/features.py` con `src/train.py`:

- `clean_data` elimina `customerID`, convierte `TotalCharges` a número, descarta filas que no se convierten y codifica `Churn` como `1`/`0`.
- `split_data` hace las particiones estratificadas train, validation y test con los porcentajes configurados.
- `get_feature_lists` clasifica columnas numéricas y categóricas, excluye `Churn` y mueve `SeniorCitizen` a categóricas.
- `train.main()` conecta estas salidas con los estimadores. Las rutinas `features.main()` y `train.test_data_printing()` son utilidades de inspección, no pasos del entrenamiento principal.

El escalado y One-Hot Encoding no se hacen antes de la partición; se ajustan dentro del pipeline.

---

## 4. Etapa Modelo

La página documenta `build_preprocessor`, los pipelines de regresión logística y LightGBM, `build_calibrated_lr_pipeline`, `build_calibrated_classifier`, `out_of_fold_probabilities`, `compute_metrics`, `run_experiment` y `train.main()`.

El recorrido explicado es:

1. Construir un preprocesador y un clasificador dentro del mismo pipeline.
2. Obtener probabilidades OOF con folds estratificados para elegir el threshold fuera de muestra.
3. Ajustar el pipeline final sobre `X_train`.
4. Evaluar validation y test con el threshold ya elegido.
5. Registrar parámetros, métricas y pipeline en MLflow para cada candidato.
6. Elegir el candidato mediante `val.gain_per_customer`; el test se informa, pero no se usa para seleccionarlo.

También se explica que la calibración forma un candidato separado y solo está presente en las corridas que entrenaron ese candidato. La API carga el artefacto exacto indicado por `MODEL_RUN_ID`.

---

## 5. Etapa Decisión

La página describe `BusinessCosts`, `business_gain`, `find_best_threshold_manual` y `compute_metrics`. Explica cómo se recorre la grilla de thresholds y cómo la matriz de confusión se traduce en ganancia bajo los costos ilustrativos del proyecto.

`find_best_threshold_sklearn` también aparece como alternativa disponible, con la aclaración de que el `train.main()` actual usa la búsqueda manual mediante `run_experiment`. La regla de inferencia etiqueta `Churn` si la probabilidad es mayor o igual al threshold. Esta clase no es una recomendación de llamada, descuento ni otra intervención.

---

## 6. Etapa Servicio

La documentación muestra el contrato `CustomerData` completo con sus 19 campos y recorre:

- `lifespan`, que carga modelo y threshold desde una misma corrida MLflow al iniciar FastAPI.
- `get_model` y `get_threshold`, que inyectan el estado de la aplicación.
- `aux_suggested_decision`, la regla binaria de clasificación.
- `health_check` y `predict_churn`, los endpoints `GET /health` y `POST /predict`.
- `ApiStatus` y `PredictionForm`, que comprueban disponibilidad y envían el JSON desde el navegador.
- La configuración CORS local para `localhost:3000` y `127.0.0.1:3000`.

CORS no proporciona autenticación. La demo no tiene usuarios autenticados ni una política de retención validada.

---

## 7. Validación y ejecución

La validación de la implementación del frontend se realizó con:

```powershell
npm run lint
npm run build
```

Ambos comandos finalizaron correctamente. La ejecución local de los dos procesos y las variables de entorno se explica en [Instalación](INSTALACION.md#8-iniciar-la-demo-web). Las pruebas del contrato de FastAPI y CORS están en `tests/test_api.py`; el detalle de pruebas se encuentra en [Bloque 11 — Testing](bloque-11-testing.md).

---

## 8. Mantenimiento

Los snippets de la interfaz son una capa didáctica mantenida a mano, no una extracción automática del código Python. Cuando cambie una función, hay que actualizar el contenido correspondiente en `frontend/src/app/how-it-works/stages.ts`, verificar el enlace al archivo fuente y ejecutar lint y build.

Las gráficas que aparecen en Model insights son artefactos estáticos del run de referencia; deben regenerarse y revisarse si cambia el modelo servido.
