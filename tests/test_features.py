import pandas as pd

from src.features import clean_data, split_data



def test_clean_data_applies_basic_transformations():
    datos_crudos = pd.DataFrame(
        {
            "customerID": ["cliente-1", "cliente-2"],
            "TotalCharges": ["29.85", "56.95"],
            "Churn": ["Yes", "No"],
        }
    )

    datos_limpios = clean_data(datos_crudos)

    assert "customerID" not in datos_limpios.columns
    assert pd.api.types.is_numeric_dtype(datos_limpios["TotalCharges"])
    assert datos_limpios["Churn"].tolist() == [1, 0]


def test_clean_data_drops_row_with_empty_total_charges():
    datos_crudos = pd.DataFrame(
        {
            "TotalCharges": ["", "56.95"],
            "Churn": ["Yes", "No"],
        }
    )

    datos_limpios = clean_data(datos_crudos)

    assert len(datos_limpios) == 1
    assert datos_limpios["TotalCharges"].tolist() == [56.95]

def test_split_data_keeps_rows_in_only_one_split():
    X = pd.DataFrame({"feature": range(40)})
    y = pd.Series([0, 1] * 20)

    X_train, X_val, X_test, _, _, _ = split_data(X, y)

    assert set(X_train.index).isdisjoint(X_val.index)
    assert set(X_train.index).isdisjoint(X_test.index)
    assert set(X_val.index).isdisjoint(X_test.index)

def test_split_data_is_reproducible():
    X = pd.DataFrame({"feature": range(40)})
    y = pd.Series([0, 1] * 20)

    first_split = split_data(X, y)
    second_split = split_data(X, y)

    X_train_1, X_val_1, X_test_1 = first_split[:3]
    X_train_2, X_val_2, X_test_2 = second_split[:3]

    assert X_train_1.index.equals(X_train_2.index)
    assert X_val_1.index.equals(X_val_2.index)
    assert X_test_1.index.equals(X_test_2.index)