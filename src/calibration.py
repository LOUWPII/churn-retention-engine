from sklearn.base import BaseEstimator
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import StratifiedKFold


def build_calibrated_classifier(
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
    )
