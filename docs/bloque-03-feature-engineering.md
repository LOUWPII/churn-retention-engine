# Bloque 3 — Feature Engineering y estructura de `src/features.py`

**Fecha:** 16 de diciembre de 2026  
**Proyecto:** Churn & Retention Decision Engine  
**Archivo revisado:** `src/features.py`

---

## Objetivo del bloque

Dejar el dataset limpio y listo para el pipeline de entrenamiento, con código reutilizable entre entrenamiento e inferencia. No se hace encoding ni se entrena el modelo todavía: eso va en `train.py` dentro de un `Pipeline`.

---

## Qué hace cada función

### `clean_data(df)`

Responsabilidad única: **limpiar el DataFrame crudo**.

- Elimina `customerID` porque es solo un identificador, no una característica predictiva.
- Detecta las filas donde `TotalCharges` no es numérico (las que corresponden a `tenure = 0`) y las elimina.
- Convierte `TotalCharges` a numérico.
- Convierte `Churn` a formato binario (`Yes = 1`, `No = 0`).

**No hace split ni encoding.** Eso evita mezclar responsabilidades y previene *data leakage*.

### `split_data(X, y)`

Responsabilidad única: **dividir en train, validation y test**.

- Usa `train_test_split` con `stratify=y` para mantener la proporción de churn en cada partición.
- Devuelve `X_train`, `X_val`, `X_test`, `y_train`, `y_val`, `y_test`.

### `get_feature_lists(df)`

Responsabilidad única: **devolver las listas de columnas numéricas y categóricas**.

- Usa `select_dtypes` para clasificar las columnas.
- Excluye `Churn` de las predictoras.
- Estas listas se usarán en el `ColumnTransformer` de `train.py`.

---

## Decisiones de ingeniería aplicadas

| Decisión | Por qué |
|---|---|
| Separar limpieza, split y listas de features | Cada función tiene una sola responsabilidad. Es más fácil de probar, reutilizar y mantener. |
| No hacer encoding en `features.py` | El encoding va dentro del `Pipeline` de scikit-learn, ajustado solo con datos de entrenamiento. |
| No convertir `SeniorCitizen` a `bool` | Se deja como `0/1` entero; scikit-learn lo maneja sin problemas y evita tipos extraños en el pipeline. |
| No usar `print` en funciones reutilizables | Los `print` ensucian la salida cuando el código se usa en API o en pipelines automáticos. Si hace falta trazas, se usa `logging`. |
| Eliminar filas con `TotalCharges` no numérico | Son 11 filas de clientes nuevos (`tenure = 0`). Es una decisión aceptable por ser muy pocas, pero queda documentada. También se podría imputar `TotalCharges = 0` en otro proyecto. |

---

## Cómo se ve este código en producción

En un proyecto real, `features.py` no es un script que ejecutas una vez y olvidas. Es un módulo que se importa desde otros lugares:

```python
from src.features import clean_data, split_data, get_feature_lists

df = pd.read_csv("data/telco_churn.csv")
df = clean_data(df)

X = df.drop(columns=["Churn"])
y = df["Churn"]

X_train, X_val, X_test, y_train, y_val, y_test = split_data(X, y)
numeric_features, categorical_features = get_feature_lists(X_train)
```

Y en la API, cuando llegue un cliente nuevo, se usa la **misma función de limpieza** para garantizar que los datos se transformen igual que en entrenamiento:

```python
from src.features import clean_data

nuevo_cliente_df = pd.DataFrame([payload])
nuevo_cliente_df = clean_data(nuevo_cliente_df)
```

Esto evita el clásico problema de “en entrenamiento limpié de una forma y en producción de otra”.

### Características de código de producción que aplicamos

- **Funciones pequeñas y con un solo propósito.**
- **Type hints** para documentar entradas y salidas.
- **Sin efectos secundarios ocultos**: no imprime, no escribe archivos, no entrena modelos.
- **Reutilizable**: sirve para entrenamiento y para inferencia.
- **Testeable**: cada función se puede probar con `pytest` sin necesidad de correr todo el proyecto.
- **Sin data leakage**: el encoding y el ajuste de parámetros van en el pipeline, no aquí.

---

## Próximo paso

Construir `src/train.py` con `ColumnTransformer` + `Pipeline`, comparando Regresión Logística (baseline) y LightGBM, y registrando experimentos con MLflow.
