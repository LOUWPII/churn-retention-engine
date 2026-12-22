from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.calibration import calibration_curve

from src.features import clean_data, get_feature_lists, split_data
from src.train import build_baseline_pipeline, build_lightgbm_pipeline, out_of_fold_probabilities

REPORTS = Path("reports")


def guardar_grafico_distribucion(y_true, proba, nombre_modelo: str) -> None:
    """Muestra cómo se separan los clientes que se fueron de los que se quedaron."""
    df = pd.DataFrame({"y": y_true, "p": proba})
    churn = df[df["y"] == 1]["p"]
    no_churn = df[df["y"] == 0]["p"]

    plt.figure(figsize=(8, 5))
    plt.hist(no_churn, bins=20, alpha=0.6, label="No se fueron", color="steelblue")
    plt.hist(churn, bins=20, alpha=0.6, label="Se fueron", color="indianred")
    plt.xlabel("Probabilidad de churn predicha")
    plt.ylabel("Cantidad de clientes")
    plt.title(f"Distribución de probabilidades - {nombre_modelo}")
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(REPORTS / f"distribucion_{nombre_modelo}.png", dpi=120)
    plt.close()


def guardar_curva_calibracion(y_true, proba, nombre_modelo: str) -> None:
    """Muestra si las probabilidades del modelo coinciden con la realidad."""
    fraccion_real, prob_media = calibration_curve(y_true, proba, n_bins=10, strategy="quantile")

    plt.figure(figsize=(6, 6))
    plt.plot([0, 1], [0, 1], "k--", label="Calibración perfecta")
    plt.plot(prob_media, fraccion_real, marker="o", label=nombre_modelo)
    plt.xlabel("Probabilidad predicha")
    plt.ylabel("Churn real observado")
    plt.title(f"Curva de calibración - {nombre_modelo}")
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(REPORTS / f"calibracion_{nombre_modelo}.png", dpi=120)
    plt.close()


def guardar_lift_por_decil(y_true, proba, nombre_modelo: str) -> None:
    """Muestra cuánto churn concentran los clientes de mayor riesgo,
    junto con el rango de probabilidades predichas en cada decil."""
    df = pd.DataFrame({"y": y_true, "p": proba})
    df = df.sort_values("p", ascending=False).reset_index(drop=True)
    df["decil"] = np.arange(len(df)) * 10 // len(df) + 1

    tabla = df.groupby("decil", as_index=False).agg(
        clientes=("y", "size"),
        churn_real=("y", "sum"),
        p_min=("p", "min"),
        p_max=("p", "max"),
        prob_media_predicha=("p", "mean"),
    )
    tabla["tasa_churn_real"] = tabla["churn_real"] / tabla["clientes"]
    tabla["lift"] = tabla["tasa_churn_real"] / df["y"].mean()

    plt.figure(figsize=(9, 5))
    barras = plt.bar(
        tabla["decil"],
        tabla["tasa_churn_real"],
        color="steelblue",
        alpha=0.8,
        label="Tasa real observada",
    )

    # Línea de tasa promedio general
    plt.axhline(df["y"].mean(), color="red", linestyle="--", label="Tasa promedio general")

    # Anotar el rango de probabilidades sobre cada barra
    for _, fila in tabla.iterrows():
        decil = fila["decil"]
        tasa = fila["tasa_churn_real"]
        p_min = fila["p_min"]
        p_max = fila["p_max"]
        plt.text(
            decil,
            tasa + 0.02,
            f"{p_max:.2f}–{p_min:.2f}",
            ha="center",
            va="bottom",
            fontsize=8,
            rotation=0,
            color="black",
        )

    plt.xlabel("Decil de riesgo (1 = mayor riesgo)")
    plt.ylabel("Tasa de churn observada (probabilidad real)")
    plt.title(f"Probabilidad real de churn por decil de riesgo - {nombre_modelo}")
    plt.legend()
    plt.grid(True, alpha=0.3, axis="y")
    plt.tight_layout()
    plt.savefig(REPORTS / f"lift_{nombre_modelo}.png", dpi=120)
    plt.close()


def main() -> None:
    REPORTS.mkdir(exist_ok=True)

    df = clean_data(pd.read_csv("data/telco_churn.csv"))
    X = df.drop(columns=["Churn"])
    y = df["Churn"]

    X_train, X_val, X_test, y_train, y_val, y_test = split_data(X, y)
    numeric_features, categorical_features = get_feature_lists(X_train)

    pipeline = build_baseline_pipeline(numeric_features, categorical_features)
    pipeline.fit(X_train, y_train)

    proba = pipeline.predict_proba(X_test)[:, 1]

    nombre_modelo = "regresion_logistica"

    guardar_grafico_distribucion(y_test, proba, nombre_modelo)
    guardar_curva_calibracion(y_test, proba, nombre_modelo)
    guardar_lift_por_decil(y_test, proba, nombre_modelo)

    print("Imágenes guardadas en reports/:")
    print("  - distribucion_regresion_logistica.png")
    print("  - calibracion_regresion_logistica.png")
    print("  - lift_regresion_logistica.png")


if __name__ == "__main__":
    main()
