import pandas as pd

def cargar_datos(ruta: str) -> pd.DataFrame:
    """Carga el dataset crudo desde CSV."""
    return pd.read_csv(ruta)


def reporte_dimensiones(df: pd.DataFrame) -> None:
    """Imprime cuántas filas y columnas tiene el dataset."""
    print(f"Dimensiones del dataset: {df.shape[0]} filas, {df.shape[1]} columnas")


def reporte_churn(df: pd.DataFrame) -> None:
    """Imprime el porcentaje de clientes que se fueron (Churn = Yes)."""
    churn_count = df['Churn'].value_counts(normalize=True)
    print(f"Porcentaje de clientes que se fueron (Churn = Yes): {churn_count.get('Yes', 0) * 100:.2f}%")
    print(f"Porcentaje de clientes que se quedaron (Churn = No): {churn_count.get('No', 0) * 100:.2f}%")


def reporte_calidad(df: pd.DataFrame) -> None:
    """Revisa tipos de datos, nulos y columnas raras, especialmente TotalCharges."""
    print("Tipos de datos y conteo de nulos:\n\n\n")
    print(df.info())

    print("Valores únicos de cada columna:\n\n\n")
    for col in df.columns:
        if df[col].dtype == 'string' or df[col].dtype == 'object':
            print(f"{col}: {df[col].nunique()} valores únicos - {df[col].unique()}\n")
            print(df[col].value_counts(normalize=True) * 100)

    print("Frecuencia para SeniorCitizen:\n\n\n")
    print(df["SeniorCitizen"].value_counts(normalize=True) * 100)

    print("Revisando la columna TotalCharges para valores raros:\n\n\n")
    totalcharges_numerico = pd.to_numeric(df["TotalCharges"], errors="coerce")
    # Filtramos las filas donde la conversión falló.
    filas_raras = df[totalcharges_numerico.isna()]

    print("\nFilas con TotalCharges no numérico:", len(filas_raras))
    print(filas_raras[["customerID", "tenure", "TotalCharges"]].head(20))

    # Ahora comparamos con tenure = 0
    filas_tenure_cero = df[df["tenure"] == 0]
    print("\nFilas con tenure = 0:", len(filas_tenure_cero))

    # Verificamos si son las mismas filas usando customerID
    coincidencia = len(filas_raras.merge(filas_tenure_cero, on="customerID"))
    print("Coincidencia entre TotalCharges raro y tenure = 0:", coincidencia)

    if len(filas_raras) == coincidencia:
        print("Todos los casos raros de TotalCharges corresponden a tenure = 0.")

    porcentaje_raros = (len(filas_raras) / len(df)) * 100
    print(f"Porcentaje de filas con TotalCharges raro: {porcentaje_raros:.2f}%")
    


def resumen_numerico(df: pd.DataFrame) -> None:
    """Imprime estadísticas básicas de columnas numéricas."""
    print("Resumen estadístico de columnas numéricas:\n\n\n")
    print(df.describe())


if __name__ == "__main__":
    df = cargar_datos("data/telco_churn.csv")
    print("--------------------------------------------------")
    reporte_dimensiones(df)
    print("\n")
    print("--------------------------------------------------")
    reporte_churn(df)
    print("\n")
    print("--------------------------------------------------")
    reporte_calidad(df)
    print("\n")
    print("--------------------------------------------------")
    resumen_numerico(df)
