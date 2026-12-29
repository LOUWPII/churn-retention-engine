export type CodeExample = {
  title: string;
  file: string;
  startLine?: number;
  code: string;
  explanation: string[];
  integration: string;
};

export type StageSection = {
  id: string;
  title: string;
  introduction: string;
  points: string[];
  examples?: CodeExample[];
};

export type Stage = {
  slug: string;
  number: string;
  title: string;
  shortTitle: string;
  eyebrow: string;
  summary: string;
  input: string;
  output: string;
  chain: string[];
  sections: StageSection[];
  takeaway: string;
  relatedTests: { label: string; href: string }[];
};

export const STAGES: Stage[] = [
  {
    slug: "datos",
    number: "01",
    title: "Preparar datos confiables",
    shortTitle: "Datos",
    eyebrow: "DATA FOUNDATION",
    summary:
      "Antes de entrenar, el proyecto limpia columnas, normaliza el objetivo, separa los conjuntos y define qué columnas son predictoras. Cada operación tiene una responsabilidad concreta.",
    input: "CSV crudo de clientes Telco",
    output: "X, y y listas de features",
    chain: ["CSV", "clean_data", "split_data", "get_feature_lists", "train.py"],
    sections: [
      {
        id: "limpieza",
        title: "1. Limpieza y tipo de dato",
        introduction:
          "`clean_data` convierte el CSV crudo en un DataFrame que el resto del flujo puede usar. No ajusta transformadores estadísticos ni hace encoding; esas tareas se reservan al pipeline de entrenamiento.",
        points: [
          "Elimina `customerID`: identifica al cliente, pero no es una señal predictiva que queramos usar.",
          "`TotalCharges` llega como texto. `errors=\"coerce\"` convierte valores no numéricos en missing y esas filas se excluyen.",
          "Convierte `Churn` de `Yes`/`No` a `1`/`0`, que es el formato de la variable objetivo.",
          "La función devuelve un DataFrame nuevo; luego `train.main()` separa `Churn` de las features.",
        ],
        examples: [
          {
            title: "clean_data",
            file: "src/features.py",
            code: `def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    df = df.drop(columns=["customerID"], errors="ignore")

    totalcharges_numerico = pd.to_numeric(
        df["TotalCharges"], errors="coerce"
    )
    filas_raras = df[totalcharges_numerico.isna()]
    df = df.drop(filas_raras.index)
    df["TotalCharges"] = pd.to_numeric(
        df["TotalCharges"], errors="coerce"
    )

    df["Churn"] = df["Churn"].map({"Yes": 1, "No": 0})
    return df`,
            explanation: [
              "Primero se elimina el identificador, aun si el CSV no lo trae (`errors=\"ignore\"`).",
              "`pd.to_numeric` intenta convertir cargos; la opción `coerce` representa entradas inválidas como missing.",
              "Las filas con cargos no convertibles se quitan antes de volver a guardar la columna en tipo numérico.",
              "Por último, se codifica el target y se devuelve el resultado.",
            ],
            integration:
              "`train.main()` y `graficos.main()` llaman esta función inmediatamente después de leer `data/telco_churn.csv`.",
          },
        ],
      },
      {
        id: "split",
        title: "2. Train, validation y test",
        introduction:
          "`split_data` hace una división en dos pasos para reservar entrenamiento, validación y prueba sin reutilizar filas entre conjuntos.",
        points: [
          "Con los valores por defecto, train recibe 70 % y validation/test reciben 15 % cada uno.",
          "`stratify` mantiene aproximadamente la proporción de churn en las particiones.",
          "`random_state=42` hace reproducible la asignación para los mismos datos y versiones compatibles.",
          "Validation se usa para seleccionar el candidato; test se reporta con el modelo y threshold ya elegidos.",
        ],
        examples: [
          {
            title: "split_data",
            file: "src/features.py",
            code: `def split_data(
    X: pd.DataFrame,
    y: pd.Series,
    test_size: float = 0.15,
    val_size: float = 0.15,
    random_state: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.Series, pd.Series, pd.Series]:
    """Divide X e y en train, validation y test manteniendo la proporción de churn."""
    X_train, X_temp, y_train, y_temp = train_test_split(
        X,
        y,
        test_size=(test_size + val_size),
        random_state=random_state,
        stratify=y,
    )

    relative_val = val_size / (test_size + val_size)
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp,
        y_temp,
        test_size=(1 - relative_val),
        random_state=random_state,
        stratify=y_temp,
    )
    return X_train, X_val, X_test, y_train, y_val, y_test`,
            explanation: [
              "La primera división saca validation más test de `X` e `y` y conserva índices correspondientes.",
              "El segundo cálculo reparte el bloque temporal en las proporciones relativas necesarias para obtener 15 % y 15 % del total.",
              "La segunda llamada también estratifica; así se conserva el balance de clases en ambos conjuntos.",
              "Devuelve las tres particiones de `X` y luego las tres de `y`, en ese orden.",
            ],
            integration:
              "`train.main()` usa los seis valores de retorno para entrenar y evaluar. `graficos.main()` reconstruye el mismo test split para producir los gráficos.",
          },
        ],
      },
      {
        id: "features",
        title: "3. Separar numéricas y categóricas",
        introduction:
          "`get_feature_lists` inspecciona los tipos de `X_train` y arma las listas que luego recibe el `ColumnTransformer`.",
        points: [
          "La variable objetivo `Churn` se excluye explícitamente de las listas predictoras.",
          "`SeniorCitizen` es numérica en el CSV, pero se trata como categórica para codificar sus dos valores.",
          "Esta función identifica columnas; no calcula estadísticas ni aprende categorías.",
        ],
        examples: [
          {
            title: "get_feature_lists",
            file: "src/features.py",
            code: `def get_feature_lists(df: pd.DataFrame) -> Tuple[list, list]:
    """Devuelve las listas de columnas numéricas y categóricas para el pipeline."""
    numeric_features = df.select_dtypes(include=["int64", "float64"]).columns.tolist()
    categorical_features = df.select_dtypes(include=["object", "category"]).columns.tolist()

    # La variable objetivo no debe entrar como predictora.
    if "Churn" in numeric_features:
        numeric_features.remove("Churn")
    if "Churn" in categorical_features:
        categorical_features.remove("Churn")

    # Dado que SeniorCitizen es binaria se trata como categórica.
    categorical_features.append("SeniorCitizen")

    # Eliminamos SeniorCitizen de la lista numérica si estaba presente.
    if "SeniorCitizen" in numeric_features:
        numeric_features.remove("SeniorCitizen")

    return numeric_features, categorical_features`,
            explanation: [
              "`select_dtypes` clasifica columnas según el tipo de pandas.",
              "Se quita `Churn` de cualquiera de las dos listas para impedir que el target se use como predictor.",
              "`SeniorCitizen` se mueve a categóricas aunque venga codificada como entero.",
              "Las listas resultantes son configuración del preprocesador, no datos transformados.",
            ],
            integration:
              "`train.main()` calcula ambas listas usando solo `X_train` y se las pasa a los builders de pipelines.",
          },
        ],
      },
      {
        id: "flujo",
        title: "Cómo se conectan estas funciones",
        introduction:
          "La preparación ocurre antes de construir o ajustar el modelo. Mantener esas etapas separadas permite probarlas con DataFrames pequeños y reduce errores de integración.",
        points: [
          "`train.main()` lee el CSV y llama `clean_data`.",
          "Separa `X = df.drop(columns=[\"Churn\"])` y `y = df[\"Churn\"]`.",
          "`split_data` genera train, validation y test.",
          "`get_feature_lists(X_train)` prepara las columnas para el siguiente bloque: el pipeline.",
          "`features.main()` solo imprime una inspección del dataset; `train.test_data_printing()` imprime un ejemplo de registro y no forma parte del entrenamiento principal.",
        ],
      },
    ],
    takeaway:
      "La limpieza trabaja con el esquema del dataset; el escalado y el One-Hot Encoding se ajustan después dentro del pipeline, durante el entrenamiento.",
    relatedTests: [
      {
        label: "tests/test_features.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_features.py",
      },
      {
        label: "tests/test_schemas.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_schemas.py",
      },
    ],
  },
  {
    slug: "modelo",
    number: "02",
    title: "Construir y calibrar el modelo",
    shortTitle: "Modelo",
    eyebrow: "MODEL PIPELINE",
    summary:
      "El preprocesamiento y el estimador viven en un mismo pipeline. Así, cada ajuste de validación cruzada aprende sus transformaciones solo a partir de las filas de entrenamiento de ese fold.",
    input: "X_train + tipos de features",
    output: "Pipeline listo para fit/predict",
    chain: [
      "feature lists",
      "ColumnTransformer",
      "classifier",
      "calibration",
      "MLflow",
    ],
    sections: [
      {
        id: "preprocessor",
        title: "1. Preprocesador dentro del pipeline",
        introduction:
          "`build_preprocessor` aplica transformaciones distintas según el tipo de columna y las agrupa en un `ColumnTransformer`.",
        points: [
          "`StandardScaler` estandariza las columnas numéricas usando estadísticas aprendidas al llamar `fit`.",
          "`OneHotEncoder` convierte categorías a columnas indicadoras y tolera una categoría nueva con `handle_unknown=\"ignore\"`.",
          "Al incluirlo en un `Pipeline`, el preprocesador se ajusta junto con el estimador y no antes del split.",
        ],
        examples: [
          {
            title: "build_preprocessor",
            file: "src/train.py",
            code: `def build_preprocessor(
    numeric_features: list, categorical_features: list
) -> ColumnTransformer:
    """Construye el preprocesador para numéricas y categóricas.

    Se ajusta solo con datos de entrenamiento dentro del Pipeline.
    """
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_features),
            ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_features),
        ]
    )`,
            explanation: [
              "Cada tupla tiene un nombre, un transformador y las columnas a las que se aplica.",
              "Las transformaciones se calculan cuando se ajusta el pipeline; no se ajustan sobre todo el dataset por adelantado.",
              "`handle_unknown=\"ignore\"` evita que la inferencia falle si una categoría enviada no apareció en el ajuste del encoder.",
            ],
            integration:
              "`build_baseline_pipeline` y `build_lightgbm_pipeline` llaman este builder con las listas obtenidas desde `X_train`.",
          },
          {
            title: "Pipeline baseline y candidato LightGBM",
            file: "src/train.py",
            code: `def build_baseline_pipeline(
    numeric_features: list, categorical_features: list
) -> Pipeline:
    """Construye un pipeline completo con preprocesamiento y regresión logística."""
    preprocessor = build_preprocessor(numeric_features, categorical_features)
    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", LogisticRegression(max_iter=1000, random_state=42, class_weight="balanced")),
        ]
    )
    return pipeline


def build_lightgbm_pipeline(
    numeric_features: list, categorical_features: list
) -> Pipeline:
    """Construye un pipeline completo con preprocesamiento y LightGBM."""
    preprocessor = build_preprocessor(numeric_features, categorical_features)
    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", LGBMClassifier(random_state=42)),
        ]
    )
    return pipeline


def build_calibrated_lr_pipeline(
    numeric_features: list, categorical_features: list
) -> Pipeline:
    base_logistic = build_baseline_pipeline(
        numeric_features, categorical_features
    )
    calibrated_logistic = build_calibrated_classifier(base_logistic)
    return calibrated_logistic`,
            explanation: [
              "Los dos builders comparten el preprocesador y cambian el clasificador: LogisticRegression o LGBMClassifier.",
              "La regresión logística configura `max_iter=1000`, `random_state=42` y `class_weight=\"balanced\"`.",
              "El tercer builder compone el pipeline logístico con el calibrador de `src/calibration.py`.",
              "Los builders solo construyen estimadores; `fit` ocurre dentro de `run_experiment`.",
            ],
            integration:
              "`train.main()` crea los dos pipelines y también el pipeline logístico calibrado; `run_experiment` entrena cada candidato.",
          },
        ],
      },
      {
        id: "calibracion",
        title: "2. Calibrar probabilidades",
        introduction:
          "La calibración busca que las probabilidades predichas correspondan mejor con frecuencias observadas. En este proyecto la variante calibrada usa sigmoid y validación cruzada estratificada.",
        points: [
          "`method=\"sigmoid\"` aprende una transformación logística de los scores.",
          "`ensemble=False` ajusta un estimador final con todos los datos recibidos por `fit` y aprende la calibración a partir de predicciones out-of-fold internas.",
          "Este paso es diferente de la validación cruzada externa que genera probabilidades OOF para elegir el threshold.",
          "El pipeline calibrado se registra como candidato aparte; no reemplaza ni borra las corridas sin calibrar.",
        ],
        examples: [
          {
            title: "build_calibrated_classifier",
            file: "src/calibration.py",
            code: `def build_calibrated_classifier(
    estimator: BaseEstimator,
    method: str = "sigmoid",
    n_splits: int = 5,
) -> CalibratedClassifierCV:
    """Construye un clasificador calibrado, todavía sin ajustar.

    El ajuste se realiza después, dentro del flujo de entrenamiento. Con
    ensemble=False, el calibrador aprende de predicciones out-of-fold y el
    estimador base final se ajusta con todos los datos que reciba en fit().
    """
    calibration_cv = StratifiedKFold(
        n_splits=n_splits,
        shuffle=True,
        random_state=42,
    )

    return CalibratedClassifierCV(
        estimator=estimator,
        method=method,
        cv=calibration_cv,
        ensemble=False,
    )`,
            explanation: [
              "Recibe un estimador ya construido, no ajustado.",
              "La partición interna es estratificada y reproducible.",
              "Devuelve un estimador sklearn compatible, todavía sin entrenar.",
            ],
            integration:
              "`build_calibrated_lr_pipeline` envuelve el baseline logístico con esta función; después `run_experiment` llama `fit`.",
          },
          {
            title: "Componer el candidato calibrado",
            file: "src/train.py",
            code: `def build_calibrated_lr_pipeline(
    numeric_features, categorical_features
):
    base_logistic = build_baseline_pipeline(
        numeric_features, categorical_features
    )
    calibrated_logistic = build_calibrated_classifier(base_logistic)
    return calibrated_logistic`,
            explanation: [
              "Primero construye el mismo pipeline de regresión logística usado como baseline.",
              "Luego pasa ese pipeline al calibrador.",
              "El resultado conserva preprocessing, classifier y calibración como un único objeto serializable.",
            ],
            integration:
              "`train.main()` lo agrega con el nombre `calibrated_logistic_regression` al diccionario de candidatos.",
          },
        ],
      },
      {
        id: "oof",
        title: "3. Obtener probabilidades OOF",
        introduction:
          "Para cada fila de entrenamiento, `out_of_fold_probabilities` obtiene una probabilidad de un modelo que no entrenó con esa fila.",
        points: [
          "`cross_val_predict` clona y ajusta el pipeline en cada fold.",
          "`StratifiedKFold` conserva la proporción de clases por fold.",
          "Se devuelve la columna de probabilidad para clase positiva (`Churn = 1`).",
          "Estas probabilidades sirven para elegir el threshold sin escogerlo a partir de predicciones in-sample.",
        ],
        examples: [
          {
            title: "out_of_fold_probabilities",
            file: "src/train.py",
            code: `def out_of_fold_probabilities(
    pipeline: Pipeline, X, y, n_splits: int = 5
) -> np.ndarray:
    """Devuelve una probabilidad por cliente, calculada por un modelo que no lo vio.

    cross_val_predict clona el pipeline en cada fold, así que el pipeline original no se modifica.
    """
    skf = StratifiedKFold(
        n_splits=n_splits,
        shuffle=True,
        random_state=42,
    )
    return cross_val_predict(
        pipeline,
        X,
        y,
        cv=skf,
        method="predict_proba",
    )[:, 1]`,
            explanation: [
              "Cada fila recibe su predicción cuando pertenece al fold que quedó fuera del ajuste correspondiente.",
              "El pipeline completo se vuelve a ajustar dentro de cada fold, incluyendo escalado, encoding y, para el candidato correspondiente, calibración.",
              "`[:, 1]` selecciona la probabilidad de `Churn = 1`.",
            ],
            integration:
              "`run_experiment` llama esta función antes de ajustar el pipeline final con todo `X_train`.",
          },
        ],
      },
      {
        id: "experiment",
        title: "4. Entrenar, evaluar y registrar",
        introduction:
          "`run_experiment` conecta las etapas: OOF, selección del threshold, ajuste final, evaluación y registro en MLflow.",
        points: [
          "El threshold se fija con entrenamiento OOF antes del ajuste final.",
          "Validation y test usan ese threshold fijo; no lo vuelven a optimizar.",
          "MLflow recibe parámetros de costos, métricas OOF/validation/test y el pipeline completo.",
          "`train.main()` compara candidatos por ganancia por cliente en validation y reporta test después.",
          "`test_data_printing()` es una rutina auxiliar para imprimir un registro del test split; `main()` no la llama.",
        ],
        examples: [
          {
            title: "run_experiment — flujo principal",
            file: "src/train.py",
            code: `def run_experiment(
    model_name: str,
    pipeline: Pipeline,
    X_train,
    y_train,
    X_val,
    y_val,
    X_test,
    y_test,
    costs: BusinessCosts,
) -> dict:
    """Elige threshold con OOF, entrena, evalúa y registra la corrida."""
    y_oof_proba = out_of_fold_probabilities(pipeline, X_train, y_train)
    threshold, _, _ = find_best_threshold_manual(
        y_train, y_oof_proba, costs
    )
    oof_metrics = compute_metrics(y_train, y_oof_proba, threshold, costs)

    pipeline.fit(X_train, y_train)
    val_metrics = compute_metrics(
        y_val, pipeline.predict_proba(X_val)[:, 1], threshold, costs
    )
    test_metrics = compute_metrics(
        y_test, pipeline.predict_proba(X_test)[:, 1], threshold, costs
    )

    with mlflow.start_run(run_name=model_name):
        mlflow.log_params({
            "model_type": model_name,
            "threshold": threshold,
            "value_per_retained_customer": costs.value_per_retained_customer,
            "cost_per_false_incentive": costs.cost_per_false_incentive,
            "cost_per_missed_churn": costs.cost_per_missed_churn,
        })
        mlflow.log_metrics({f"oof_{k}": v for k, v in oof_metrics.items()})
        mlflow.log_metrics({f"val_{k}": v for k, v in val_metrics.items()})
        mlflow.log_metrics({f"test_{k}": v for k, v in test_metrics.items()})
        mlflow.sklearn.log_model(
            sk_model=pipeline,
            name="model",
            skops_trusted_types=[
                "collections.OrderedDict",
                "lightgbm.basic.Booster",
                "lightgbm.sklearn.LGBMClassifier",
                "sklearn.calibration._CalibratedClassifier",
                "sklearn.calibration._SigmoidCalibration",
                "sklearn.model_selection._split.StratifiedKFold",
            ],
        )

    return {
        "model": model_name,
        "threshold": threshold,
        "oof": oof_metrics,
        "val": val_metrics,
        "test": test_metrics,
    }`,
            explanation: [
              "El bloque incluye los parámetros registrados y la lista completa de tipos confiables para skops.",
              "La evaluación de validación y test utiliza el mismo threshold previamente fijado.",
              "El modelo guardado incluye el preprocesador y el estimador; no se serializa solo la regresión logística.",
            ],
            integration:
              "`train.main()` invoca este flujo una vez por candidato. Luego selecciona el de mayor `val.gain_per_customer`; el test se imprime como resultado final, no como criterio de selección.",
          },
          {
            title: "main — orquestación de candidatos",
            file: "src/train.py",
            code: `def main() -> None:
    df = clean_data(pd.read_csv("data/telco_churn.csv"))
    X = df.drop(columns=["Churn"])
    y = df["Churn"]

    X_train, X_val, X_test, y_train, y_val, y_test = split_data(X, y)
    numeric_features, categorical_features = get_feature_lists(X_train)
    costs = BusinessCosts()

    mlflow.set_experiment("churn-retention-engine")
    candidates = {
        "logistic_regression": build_baseline_pipeline(
            numeric_features, categorical_features
        ),
        "lightgbm": build_lightgbm_pipeline(
            numeric_features, categorical_features
        ),
        "calibrated_logistic_regression": build_calibrated_lr_pipeline(
            numeric_features, categorical_features
        ),
    }

    resultados = []
    for name, pipeline in candidates.items():
        resultado = run_experiment(
            name, pipeline, X_train, y_train,
            X_val, y_val, X_test, y_test, costs
        )
        resultados.append(resultado)
        print(
            f"{name}: threshold={resultado['threshold']:.2f} | "
            f"ganancia/cliente oof={resultado['oof']['gain_per_customer']:.2f} | "
            f"val={resultado['val']['gain_per_customer']:.2f} | "
            f"test={resultado['test']['gain_per_customer']:.2f}"
        )

    # La selección se hace con validación; test solo se reporta.
    mejor = max(resultados, key=lambda r: r["val"]["gain_per_customer"])
    print(
        f"\\nCandidato seleccionado por ganancia por cliente en validación: "
        f"{mejor['model']}"
    )
    print("-------------------- TEST DATA ------------------------------")
    print(X_test.head(20))


if __name__ == "__main__":
    main()`,
            explanation: [
              "Este bloque reproduce el `main` de entrenamiento completo, incluido el reporte y el guard de ejecución.",
              "Cada candidato se entrena y registra por separado mediante `run_experiment`.",
              "La corrida ganadora se determina con ganancia por cliente en validation; los resultados test se reportan después.",
            ],
            integration:
              "Es el entry point de `src/train.py`; la API no vuelve a entrenar ni selecciona un modelo, solo carga un `MODEL_RUN_ID` configurado.",
          },
        ],
      },
    ],
    takeaway:
      "El artefacto registrado es el pipeline completo. La calibración solo está presente cuando el candidato de esa corrida es `calibrated_logistic_regression`.",
    relatedTests: [
      {
        label: "tests/test_features.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_features.py",
      },
      {
        label: "tests/test_mlflow_integration.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_mlflow_integration.py",
      },
    ],
  },
  {
    slug: "decision",
    number: "03",
    title: "Traducir riesgo a una regla",
    shortTitle: "Decisión",
    eyebrow: "DECISION POLICY",
    summary:
      "Una probabilidad no determina por sí sola una acción. El proyecto compara thresholds usando una función de ganancia cuyos costos son explícitamente ilustrativos.",
    input: "y_true + probabilidades OOF + costos",
    output: "Threshold fijo para evaluación/inferencia",
    chain: [
      "BusinessCosts",
      "confusion matrix",
      "business_gain",
      "threshold search",
      "fixed threshold",
    ],
    sections: [
      {
        id: "costos",
        title: "1. Hacer explícitos los supuestos",
        introduction:
          "`BusinessCosts` agrupa los valores usados por la función objetivo. Son escenarios de portafolio, no costos observados de una empresa.",
        points: [
          "El valor por cliente retenido se calcula como 65 × 12 × 0.3 = 234.",
          "El costo de un falso incentivo se calcula como 65 × 0.15 × 12 = 117.",
          "El costo de no detectar un churn se calcula como 65 × 12 = 780.",
          "La fórmula actual no asigna término explícito a TN; sí usa TP, FP y FN.",
        ],
        examples: [
          {
            title: "BusinessCosts",
            file: "src/decision.py",
            code: `@dataclass
class BusinessCosts:
    # cargos mensuales × 12 × probabilidad de retención
    value_per_retained_customer: float = 65.0 * 12 * 0.3

    # descuento del 15% sobre cargos anuales
    cost_per_false_incentive: float = 65.0 * 0.15 * 12

    # cargos anuales perdidos
    cost_per_missed_churn: float = 65.0 * 12`,
            explanation: [
              "El `dataclass` mantiene los supuestos nombrados y juntos, en lugar de repartir números mágicos por el código.",
              "El factor `0.3` representa una probabilidad asumida de retención, no una eficacia demostrada.",
              "El valor de 65 y el descuento del 15% son parámetros ilustrativos del proyecto.",
            ],
            integration:
              "`train.main()` instancia `BusinessCosts()` y lo pasa a `run_experiment`, que lo usa al evaluar thresholds.",
          },
        ],
      },
      {
        id: "gain",
        title: "2. Calcular ganancia según la matriz",
        introduction:
          "`business_gain` toma TN, FP, FN y TP y aplica la regla económica definida para el proyecto.",
        points: [
          "TP aporta el valor supuesto de un cliente retenido.",
          "FP resta el costo supuesto de un incentivo aplicado a quien no habría abandonado.",
          "FN resta el valor anual supuesto perdido por un churn no detectado.",
          "La función no sabe si una acción realmente cambia el comportamiento; eso requeriría datos de intervención.",
        ],
        examples: [
          {
            title: "business_gain",
            file: "src/decision.py",
            code: `def business_gain(
    tn: int, fp: int, fn: int, tp: int, costs: BusinessCosts
) -> float:
    """Calcula la ganancia esperada según la matriz de confusión."""
    gain = (
        tp * costs.value_per_retained_customer
        - fp * costs.cost_per_false_incentive
        - fn * costs.cost_per_missed_churn
    )
    return gain`,
            explanation: [
              "El argumento `tn` está presente para coincidir con la matriz de confusión, aunque no participe en esta ecuación.",
              "Los costos y valores son multiplicados por el conteo de cada resultado.",
              "El resultado es una ganancia relativa bajo los supuestos definidos, no una cifra financiera validada.",
            ],
            integration:
              "`find_best_threshold_manual` calcula la matriz de confusión para cada threshold y llama esta función.",
          },
        ],
      },
      {
        id: "search",
        title: "3. Buscar el threshold",
        introduction:
          "`find_best_threshold_manual` recorre una grilla de thresholds y conserva el que produce la ganancia calculada más alta.",
        points: [
          "Por defecto prueba 101 valores desde 0.00 hasta 1.00, en saltos de 0.01.",
          "La regla de clasificación es `y_proba >= threshold`.",
          "El threshold se maximiza sobre probabilidades OOF del conjunto de entrenamiento.",
          "Si dos thresholds empatan, el código conserva el primero que encontró porque actualiza solo cuando `gain > best_gain`.",
        ],
        examples: [
          {
            title: "find_best_threshold_manual",
            file: "src/decision.py",
            code: `def find_best_threshold_manual(
    y_true: np.ndarray,
    y_proba: np.ndarray,
    costs: BusinessCosts,
    thresholds: np.ndarray | None = None,
) -> tuple[float, float, dict]:
    """Busca el threshold que maximiza la ganancia de la empresa."""
    if thresholds is None:
        thresholds = np.linspace(0.0, 1.0, 101)

    best_threshold = 0.5
    best_gain = -np.inf
    results = {}

    for threshold in thresholds:
        y_pred = (y_proba >= threshold).astype(int)
        tn, fp, fn, tp = confusion_matrix(
            y_true, y_pred
        ).ravel()
        gain = business_gain(tn, fp, fn, tp, costs)
        results[float(threshold)] = {
            "tp": tp, "fp": fp, "fn": fn,
            "tn": tn, "gain": gain,
        }

        if gain > best_gain:
            best_gain = gain
            best_threshold = float(threshold)

    return best_threshold, best_gain, results`,
            explanation: [
              "Se crea una predicción binaria para cada valor de la grilla.",
              "`confusion_matrix` resume los resultados reales y predichos.",
              "Se guarda el resultado de cada threshold para diagnósticos y se actualiza el mejor.",
              "Devuelve el threshold ganador, su ganancia y el detalle evaluado.",
            ],
            integration:
              "`run_experiment` le pasa `y_train` y `y_oof_proba`; luego guarda el threshold elegido como parámetro de la corrida MLflow.",
          },
        ],
      },
      {
        id: "metrics",
        title: "4. Evaluar con el threshold fijo",
        introduction:
          "`compute_metrics` combina métricas estadísticas con la ganancia. Así el reporte conserva varias perspectivas del modelo.",
        points: [
          "Precision, recall y accuracy usan la clase derivada del threshold.",
          "PR-AUC y Brier se calculan con probabilidades, no con las clases binarias.",
          "`gain_per_customer` divide la ganancia total por la cantidad de filas evaluadas.",
          "Validation y test reciben el threshold ya elegido; no lo vuelven a optimizar.",
        ],
        examples: [
          {
            title: "compute_metrics",
            file: "src/train.py",
            code: `def compute_metrics(
    y_true, y_proba, threshold: float, costs: BusinessCosts
) -> dict:
    """Calcula métricas de clasificación y de negocio para un threshold dado."""
    y_pred = (y_proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(
        y_true, y_pred
    ).ravel()
    gain = business_gain(tn, fp, fn, tp, costs)

    return {
        "precision_churn": float(precision_score(y_true, y_pred)),
        "recall_churn": float(recall_score(y_true, y_pred)),
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "pr_auc": float(average_precision_score(y_true, y_proba)),
        "brier_score": float(brier_score_loss(y_true, y_proba)),
        "gain": float(gain),
        "gain_per_customer": float(gain / len(y_true)),
    }`,
            explanation: [
              "La primera operación convierte probabilidades en predicciones usando el threshold recibido.",
              "Las métricas de clasificación trabajan con `y_pred`; PR-AUC y Brier conservan la información probabilística.",
              "La ganancia se calcula con la misma función económica usada durante la búsqueda.",
            ],
            integration:
              "`run_experiment` registra las métricas con prefijos `oof_`, `val_` y `test_` para distinguir el conjunto de evaluación en MLflow.",
          },
          {
            title: "Alternativa disponible, no usada por main",
            file: "src/decision.py",
            code: `def find_best_threshold_sklearn(
    pipeline,
    X_train,
    y_train,
    costs: BusinessCosts,
    cv: int = 5,
) -> tuple[float, TunedThresholdClassifierCV]:
    """Encuentra el threshold óptimo usando TunedThresholdClassifierCV."""

    def gain_scorer(y_true, y_pred):
        """Función de scoring personalizada para maximizar la ganancia."""
        tn, fp, fn, tp = confusion_matrix(
            y_true, y_pred
        ).ravel()
        return business_gain(tn, fp, fn, tp, costs)

    scorer = make_scorer(gain_scorer, greater_is_better=True)
    tuned = TunedThresholdClassifierCV(
        estimator=pipeline,
        scoring=scorer,
        cv=cv,
        refit=True,
    )
    tuned.fit(X_train, y_train)
    return float(tuned.best_threshold_), tuned`,
            explanation: [
              "Esta función usa `TunedThresholdClassifierCV` con un scorer de ganancia personalizado.",
              "Está definida como alternativa, pero el `main()` actual usa `find_best_threshold_manual` mediante `run_experiment`.",
              "Documentarla evita confundir código disponible en el módulo con la ruta que efectivamente corre el entrenamiento principal.",
            ],
            integration:
              "No participa en el flujo actual de `train.main()` ni en la inferencia de FastAPI.",
          },
        ],
      },
    ],
    takeaway:
      "0.09 es el threshold asociado a la corrida calibrada probada; no es una política universal. En el sistema, superar el threshold produce `Churn`, no una recomendación automática de descuento o llamada.",
    relatedTests: [
      {
        label: "tests/test_decision.py · etiqueta de clasificación",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_decision.py",
      },
      {
        label: "tests/test_api.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_api.py",
      },
    ],
  },
  {
    slug: "servicio",
    number: "04",
    title: "Servir una predicción por HTTP",
    shortTitle: "Servicio",
    eyebrow: "INFERENCE API",
    summary:
      "FastAPI valida el JSON, carga al inicio el modelo y threshold de una corrida configurada, y entrega una respuesta que Next.js muestra sin volver a implementar la lógica de ML.",
    input: "POST /predict · JSON validado",
    output: "probabilidad, threshold y clase",
    chain: [
      "Next.js form",
      "HTTP POST",
      "Pydantic",
      "MLflow model",
      "JSON response",
    ],
    sections: [
      {
        id: "schema",
        title: "1. Definir el contrato de entrada",
        introduction:
          "`CustomerData` es el contrato compartido por la API. Sus nombres y categorías deben coincidir con las features esperadas por el pipeline.",
        points: [
          "Declara las 19 variables predictoras; no pide `customerID` ni `Churn`.",
          "`Literal` limita categorías a valores vistos en el esquema.",
          "`Field` establece límites numéricos como tenure >= 1 y cargos >= 0.",
          "`extra=\"forbid\"` rechaza campos no declarados, incluidos errores de escritura.",
        ],
        examples: [
          {
            title: "CustomerData — esquema completo de entrada",
            file: "src/schemas.py",
            code: `class CustomerData(BaseModel):
    model_config = ConfigDict(extra="forbid")

    gender: Literal["Female", "Male"] = Field(..., description="Género del cliente")
    SeniorCitizen: Literal[0, 1] = Field(..., description="Indica si el cliente es senior (1) o no (0)")
    Partner: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene pareja")
    Dependents: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene dependientes")
    tenure: int = Field(..., ge=1, description="Número de meses que el cliente ha estado con la compañía")
    PhoneService: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene servicio de teléfono")
    MultipleLines: Literal["Yes", "No", "No phone service"] = Field(..., description="Indica si el cliente tiene múltiples líneas de teléfono")
    InternetService: Literal["DSL", "Fiber optic", "No"] = Field(..., description="Tipo de servicio de internet del cliente")
    OnlineSecurity: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene seguridad en línea")
    OnlineBackup: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene respaldo en línea")
    DeviceProtection: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene protección de dispositivo")
    TechSupport: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene soporte técnico")
    StreamingTV: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene servicio de streaming de TV")
    StreamingMovies: Literal["Yes", "No", "No internet service"] = Field(..., description="Indica si el cliente tiene servicio de streaming de películas")
    Contract: Literal["Month-to-month", "One year", "Two year"] = Field(..., description="Tipo de contrato del cliente")
    PaperlessBilling: Literal["Yes", "No"] = Field(..., description="Indica si el cliente tiene facturación sin papel")
    PaymentMethod: Literal["Electronic check", "Mailed check", "Bank transfer (automatic)", "Credit card (automatic)"] = Field(..., description="Método de pago del cliente")
    MonthlyCharges: float = Field(..., ge=0, description="Cargos mensuales del cliente")
    TotalCharges: float = Field(..., ge=0, description="Total de cargos del cliente")`,
            explanation: [
              "El contrato contiene las 19 variables exactas, con nombres, categorías y límites numéricos declarados en `src/schemas.py`.",
              "FastAPI valida automáticamente el body JSON antes de ejecutar la función del endpoint.",
              "Una entrada que no cumple el contrato recibe HTTP 422.",
            ],
            integration:
              "`predict_churn` recibe un objeto `CustomerData`; `model_dump()` lo convierte en un diccionario con los nombres esperados por pandas y scikit-learn.",
          },
        ],
      },
      {
        id: "startup",
        title: "2. Cargar el run de MLflow al iniciar",
        introduction:
          "`lifespan` se ejecuta durante el ciclo de vida de FastAPI. El modelo no se carga de nuevo en cada solicitud.",
        points: [
          "`MODEL_RUN_ID` identifica la corrida de MLflow.",
          "`mlflow.get_run` obtiene metadatos; el threshold se lee de esa misma corrida.",
          "`mlflow.sklearn.load_model` carga el pipeline registrado en `runs:/<run_id>/model`.",
          "Modelo y threshold quedan en `app.state` para reutilizarse durante las solicitudes del proceso.",
        ],
        examples: [
          {
            title: "lifespan",
            file: "src/api.py",
            code: `@asynccontextmanager
async def lifespan(app: FastAPI):
    run_id = os.environ["MODEL_RUN_ID"]
    run = mlflow.get_run(run_id)
    model_uri = f"runs:/{run_id}/model"

    app.state.model = mlflow.sklearn.load_model(model_uri)
    app.state.threshold = float(run.data.params["threshold"])
    yield`,
            explanation: [
              "La variable de entorno selecciona el run; la base de tracking y el artifact store deben ser accesibles para el proceso.",
              "Al leer threshold y modelo desde el mismo run se evita emparejar artefactos de corridas diferentes.",
              "`yield` deja la app atendiendo peticiones; al cerrar la aplicación termina el lifespan.",
            ],
            integration:
              "`get_model` y `get_threshold` leen luego `app.state` e inyectan ambos valores en `predict_churn`.",
          },
          {
            title: "Dependencias de estado",
            file: "src/api.py",
            code: `def get_model(request: Request):
    return request.app.state.model


def get_threshold(request: Request) -> float:
    return request.app.state.threshold


ModelDep = Annotated[object, Depends(get_model)]
ThresholdDep = Annotated[float, Depends(get_threshold)]`,
            explanation: [
              "Las dependencias extraen el estado de la instancia que recibió la solicitud.",
              "FastAPI resuelve `Depends` e inyecta los objetos en la firma del endpoint.",
              "Los tests reemplazan estas dependencias para probar la API sin MLflow.",
            ],
            integration:
              "El endpoint declara `model: ModelDep` y `threshold: ThresholdDep`; no crea ni carga el modelo dentro de la solicitud.",
          },
        ],
      },
      {
        id: "endpoint",
        title: "3. Validar, predecir y responder",
        introduction:
          "`predict_churn` convierte el cliente validado en una fila tabular, calcula la probabilidad de clase positiva y compara con el threshold.",
        points: [
          "`model_dump()` conserva los nombres de las 19 columnas del pipeline.",
          "`predict_proba(...)[0][1]` toma la probabilidad de la clase `Churn = 1` para la única fila enviada.",
          "La regla usa `>=`: igualdad con el threshold se clasifica como `Churn`.",
          "La respuesta incluye la probabilidad, threshold y etiqueta; no indica una intervención.",
        ],
        examples: [
          {
            title: "Regla de clasificación",
            file: "src/api.py",
            code: `def aux_suggested_decision(
    probability: float, threshold: float
) -> str:
    return "Churn" if probability >= threshold else "No Churn"`,
            explanation: [
              "La función no decide una acción de negocio: traduce un score y un threshold a una etiqueta binaria.",
              "La igualdad cae en la rama `Churn`, porque el comparador es mayor o igual.",
            ],
            integration:
              "`predict_churn` llama esta regla con la probabilidad recién calculada y el threshold cargado por `lifespan`.",
          },
          {
            title: "predict_churn",
            file: "src/api.py",
            code: `@app.post("/predict")
def predict_churn(
    customer: CustomerData,
    model: ModelDep,
    threshold: ThresholdDep,
) -> dict:
    """Endpoint to predict customer churn based on input data."""
    features = pd.DataFrame([customer.model_dump()])
    prob = float(model.predict_proba(features)[0][1])

    response = {
        "churn_probability": prob,
        "threshold": threshold,
        "prediction": aux_suggested_decision(prob, threshold),
    }
    return response`,
            explanation: [
              "FastAPI valida `customer` antes de entrar al cuerpo de la función.",
              "El `DataFrame` de una fila mantiene las etiquetas esperadas por el pipeline.",
              "El resultado convierte `numpy` a `float` para que se serialice correctamente como JSON.",
              "Threshold y modelo vienen juntos de la corrida seleccionada.",
            ],
            integration:
              "Next.js recibe el JSON por HTTP y muestra el riesgo y la etiqueta; las reglas de negocio no se duplican en el frontend.",
          },
          {
            title: "health_check — estado del servicio",
            file: "src/api.py",
            code: `@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}`,
            explanation: [
              "Expone un endpoint pequeño para saber si el proceso HTTP responde.",
              "No comprueba que MLflow esté accesible ni que el modelo pueda predecir; el modelo se carga durante startup.",
            ],
            integration:
              "`ApiStatus` en Next.js solicita `/health` y muestra API disponible o desconectada.",
          },
          {
            title: "ApiStatus — comprobación desde el navegador",
            file: "frontend/src/app/components/api-status.tsx",
            code: `useEffect(() => {
  const controller = new AbortController();

  fetch(\`\${API_BASE_URL}/health\`, { signal: controller.signal })
    .then((response) => {
      if (!response.ok) {
        throw new Error("FastAPI no respondió correctamente");
      }
      setState("online");
    })
    .catch((error: unknown) => {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      setState("offline");
    });

  return () => controller.abort();
}, []);`,
            explanation: [
              "El efecto corre una vez al montar el componente y hace un GET a `/health`.",
              "AbortController cancela la petición si el componente se desmonta antes de terminar.",
              "El componente tiene tres estados visuales: comprobando, disponible y desconectada.",
            ],
            integration:
              "`ApiStatus` se renderiza en la tarjeta de overview de `src/app/page.tsx`; comparte `NEXT_PUBLIC_API_URL` con el formulario.",
          },
        ],
      },
      {
        id: "frontend-http",
        title: "4. Next.js hace la solicitud HTTP",
        introduction:
          "El formulario prepara los campos numéricos, hace un `POST` al origen de FastAPI y presenta estados de espera, error o resultado.",
        points: [
          "La URL se configura con `NEXT_PUBLIC_API_URL`; si falta, se usa localhost:8000.",
          "El navegador envía JSON con `Content-Type: application/json`.",
          "FastAPI habilita CORS para los dos orígenes locales de Next.js usados en desarrollo.",
          "CORS permite la comunicación entre orígenes del navegador; no agrega autenticación.",
        ],
        examples: [
          {
            title: "Fetch desde PredictionForm",
            file: "frontend/src/app/components/prediction-form.tsx",
            code: `async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setIsSubmitting(true);
  setError(null);
  setResult(null);

  const payload = {
    ...form,
    SeniorCitizen: Number(form.SeniorCitizen),
    tenure: Number(form.tenure),
    MonthlyCharges: Number(form.MonthlyCharges),
    TotalCharges: Number(form.TotalCharges),
  };

  try {
    const response = await fetch(\`\${API_BASE_URL}/predict\`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const responseBody = await response.json();

    if (!response.ok) {
      const detail = Array.isArray(responseBody.detail)
        ? responseBody.detail.map((item: { msg: string }) => item.msg).join(" ")
        : responseBody.detail;
      throw new Error(detail || "FastAPI no pudo procesar la solicitud.");
    }

    setResult(responseBody as PredictionResponse);
  } catch (requestError) {
    setError(
      requestError instanceof Error
        ? requestError.message
        : "No se pudo completar la solicitud.",
    );
  } finally {
    setIsSubmitting(false);
  }
}`,
            explanation: [
              "Convierte explícitamente los cuatro campos numéricos que el formulario mantiene como texto.",
              "Envía el JSON a `/predict`; si FastAPI devuelve un error de validación, usa su detalle para mostrarlo.",
              "Mantiene estados de carga, error y resultado, y siempre libera el estado `isSubmitting` al terminar.",
              "El frontend presenta datos entregados por FastAPI; no recalcula la probabilidad ni la clasificación.",
            ],
            integration:
              "`src/api.py` contiene el endpoint receptor. `tests/test_api.py` comprueba el contrato con un modelo falso y su preflight CORS.",
          },
        ],
      },
      {
        id: "alcance",
        title: "Qué está y qué no está desplegado",
        introduction:
          "La app demuestra un recorrido de inferencia, no una arquitectura de producción con usuarios y seguridad completas.",
        points: [
          "La demo local sirve artefactos desde la configuración local de MLflow.",
          "En un despliegue, FastAPI necesitará una forma de acceder al modelo y a los metadatos del run.",
          "Los orígenes CORS actuales son solo localhost; el dominio de frontend se agregará al publicar.",
          "No hay autenticación, recomendación de acción ni acceso a una política de retención validada.",
        ],
        examples: [
          {
            title: "Configuración CORS local",
            file: "src/api.py",
            code: `app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)`,
            explanation: [
              "CORS permite que los navegadores acepten solicitudes entre el origen de Next.js y el origen de FastAPI.",
              "La lista se limita a los dos hostnames de desarrollo y a los métodos/headers usados por esta demo.",
              "Esto no autentica al usuario ni protege un endpoint público contra solicitudes directas.",
            ],
            integration:
              "El middleware se configura al crear `app` en `src/api.py`; el formulario usa `http://localhost:8000` desde `http://localhost:3000`.",
          },
        ],
      },
    ],
    takeaway:
      "FastAPI conserva la lógica de inferencia; Next.js solo recopila campos, envía HTTP y comunica el resultado con contexto.",
    relatedTests: [
      {
        label: "tests/test_api.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_api.py",
      },
      {
        label: "tests/test_schemas.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_schemas.py",
      },
      {
        label: "tests/test_mlflow_integration.py",
        href: "https://github.com/LOUWPII/churn-retention-engine/blob/main/tests/test_mlflow_integration.py",
      },
    ],
  },
];

export function getStage(slug: string): Stage | undefined {
  return STAGES.find((stage) => stage.slug === slug);
}
