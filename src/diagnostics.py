import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import brier_score_loss

from src.features import clean_data, get_feature_lists, split_data
from src.train import build_baseline_pipeline, build_lightgbm_pipeline


def main() -> None:
    # 1. Cargar y limpiar datos
    df = clean_data(pd.read_csv("data/telco_churn.csv"))
    X = df.drop(columns=["Churn"])
    y = df["Churn"]

    # 2. Dividir datos
    X_train, X_val, X_test, y_train, y_val, y_test = split_data(X, y)

    numeric_features, categorical_features = get_feature_lists(X_train)

    # 3. Probar con Regresión Logística
    pipeline = build_baseline_pipeline(numeric_features, categorical_features)

    # 4. Entrenar el modelo base solo con datos de entrenamiento
    pipeline.fit(X_train, y_train)

    # 5. Pedir al modelo sus probabilidades para validación (antes de calibrar)
    proba_antes = pipeline.predict_proba(X_val)[:, 1]

    # 6. Crear el calibrador
    # cv="prefit": el modelo ya está entrenado, solo aprendemos la corrección
    # method="sigmoid": curva suave, mejor con pocos datos
    calibrador = CalibratedClassifierCV(
        estimator=pipeline,
        method="sigmoid",
    )

    # 7. Entrenar el calibrador con las probabilidades del modelo y la realidad
    # Internamente el calibrador hace: proba_val -> calibrador -> probabilidad corregida
    calibrador.fit(X_val, y_val)

    # 8. Obtener probabilidades corregidas
    proba_despues_val = calibrador.predict_proba(X_val)[:, 1]
    proba_antes_test = pipeline.predict_proba(X_test)[:, 1]
    proba_despues_test = calibrador.predict_proba(X_test)[:, 1]

    # 9. Calcular error (Brier score) antes y después
    # El Brier score mide qué tan lejos está la probabilidad de la realidad (0 es perfecto)
    antes_val = brier_score_loss(y_val, proba_antes)
    despues_val = brier_score_loss(y_val, proba_despues_val)
    antes_test = brier_score_loss(y_test, proba_antes_test)
    despues_test = brier_score_loss(y_test, proba_despues_test)

    print("=== Calibración de la Regresión Logística ===")
    print(f"Validación - Antes: {antes_val:.4f} | Después: {despues_val:.4f}")
    print(f"Prueba     - Antes: {antes_test:.4f} | Después: {despues_test:.4f}")

    if despues_val < antes_val:
        print("El calibrador mejoró las probabilidades en validación.")
    else:
        print("El calibrador no mejoró las probabilidades en validación.")


if __name__ == "__main__":
    main()
