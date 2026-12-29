import mlflow
import numpy as np
import pandas as pd
from lightgbm import LGBMClassifier
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from src.decision import BusinessCosts, business_gain, find_best_threshold_manual
from src.features import clean_data, get_feature_lists, split_data
from src.calibration import build_calibrated_classifier


def build_preprocessor(numeric_features: list, categorical_features: list) -> ColumnTransformer:
    """Construye el preprocesador para numéricas y categóricas.

    Se ajusta solo con datos de entrenamiento dentro del Pipeline.
    """
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_features),
            ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_features),
        ]
    )
    return preprocessor


def build_baseline_pipeline(numeric_features: list, categorical_features: list) -> Pipeline:
    """Construye un pipeline completo con preprocesamiento y regresión logística."""
    preprocessor = build_preprocessor(numeric_features, categorical_features)

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", LogisticRegression(max_iter=1000, random_state=42, class_weight="balanced")),
        ]
    )
    return pipeline


def build_lightgbm_pipeline(numeric_features: list, categorical_features: list) -> Pipeline:
    """Construye un pipeline completo con preprocesamiento y LightGBM."""
    preprocessor = build_preprocessor(numeric_features, categorical_features)

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", LGBMClassifier(random_state=42)),
        ]
    )
    return pipeline

def build_calibrated_lr_pipeline(numeric_features: list, categorical_features: list)-> Pipeline:
    
    base_logistic = build_baseline_pipeline(numeric_features, categorical_features)
    calibrated_logistic = build_calibrated_classifier(base_logistic)
    return calibrated_logistic

def out_of_fold_probabilities(pipeline: Pipeline, X, y, n_splits: int = 5) -> np.ndarray:
    """Devuelve una probabilidad por cliente, calculada por un modelo que no lo vio.

    cross_val_predict clona el pipeline en cada fold, así que el pipeline original no se modifica.
    """
    skf = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=42)
    return cross_val_predict(pipeline, X, y, cv=skf, method="predict_proba")[:, 1]


def compute_metrics(y_true, y_proba, threshold: float, costs: BusinessCosts) -> dict:
    """Calcula métricas de clasificación y de negocio para un threshold dado."""
    y_pred = (y_proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    gain = business_gain(tn, fp, fn, tp, costs)
    return {
        "precision_churn": float(precision_score(y_true, y_pred)),
        "recall_churn": float(recall_score(y_true, y_pred)),
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "pr_auc": float(average_precision_score(y_true, y_proba)),
        "brier_score": float(brier_score_loss(y_true, y_proba)),
        "gain": float(gain),
        "gain_per_customer": float(gain / len(y_true)),
    }


def run_experiment(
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
    """Elige el threshold con probabilidades fuera de muestra, entrena el modelo final y registra la corrida."""
    # 1. Probabilidades honestas para todos los clientes de entrenamiento.
    y_oof_proba = out_of_fold_probabilities(pipeline, X_train, y_train)

    # 2. Un solo threshold, elegido con esas probabilidades.
    threshold, _, _ = find_best_threshold_manual(y_train, y_oof_proba, costs)
    oof_metrics = compute_metrics(y_train, y_oof_proba, threshold, costs)

    # 3. Modelo final entrenado con todo el entrenamiento.
    pipeline.fit(X_train, y_train)

    # 4. Validación y test se evalúan una vez, con el threshold fijo.
    val_metrics = compute_metrics(y_val, pipeline.predict_proba(X_val)[:, 1], threshold, costs)
    test_metrics = compute_metrics(y_test, pipeline.predict_proba(X_test)[:, 1], threshold, costs)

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
            ]
        )

    return {
        "model": model_name,
        "threshold": threshold,
        "oof": oof_metrics,
        "val": val_metrics,
        "test": test_metrics,
    }

def test_data_printing():
    df = clean_data(pd.read_csv("data/telco_churn.csv"))
    X = df.drop(columns=["Churn"])
    y = df["Churn"]

    X_train, X_val, X_test, y_train, y_val, y_test = split_data(X, y)
    register_to_predict = X_test.iloc[1].to_dict()
    print(register_to_predict)


def main() -> None:
    df = clean_data(pd.read_csv("data/telco_churn.csv"))
    X = df.drop(columns=["Churn"])
    y = df["Churn"]

    X_train, X_val, X_test, y_train, y_val, y_test = split_data(X, y)
    numeric_features, categorical_features = get_feature_lists(X_train)
    costs = BusinessCosts()

    mlflow.set_experiment("churn-retention-engine")

    candidates = {
        "logistic_regression": build_baseline_pipeline(numeric_features, categorical_features),
        "lightgbm": build_lightgbm_pipeline(numeric_features, categorical_features),
        "calibrated_logistic_regression": build_calibrated_lr_pipeline(numeric_features, categorical_features)
    }

    resultados = []
    for name, pipeline in candidates.items():
        resultado = run_experiment(
            name, pipeline, X_train, y_train, X_val, y_val, X_test, y_test, costs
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
    print(f"\nCandidato seleccionado por ganancia por cliente en validación: {mejor['model']}")

    print("-------------------- TEST DATA ------------------------------" )
    print(X_test.head(20))
if __name__ == "__main__":
    main()
