from typing import Tuple

import pandas as pd
from sklearn.model_selection import train_test_split


def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    """Limpia el DataFrame crudo: elimina columnas no predictivas y corrige tipos.

    No hace split ni encoding: eso va en etapas posteriores para evitar data leakage.
    """
    df = df.drop(columns=["customerID"], errors="ignore")

    # TotalCharges llega como texto; las filas no numéricas corresponden a tenure = 0.
    totalcharges_numerico = pd.to_numeric(df["TotalCharges"], errors="coerce")
    filas_raras = df[totalcharges_numerico.isna()]
    df = df.drop(filas_raras.index)
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")

    # Variable objetivo en formato binario.
    df["Churn"] = df["Churn"].map({"Yes": 1, "No": 0})

    return df


def split_data(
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
    return X_train, X_val, X_test, y_train, y_val, y_test


def get_feature_lists(df: pd.DataFrame) -> Tuple[list, list]:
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
        
    return numeric_features, categorical_features



def main() -> None:
    df = clean_data(pd.read_csv("data/telco_churn.csv"))
    print(df.head())
    print("\n\n\n")
    print("---------------------------------------------------")
    print(df.info())

if __name__ == "__main__":
    main()
