from dataclasses import dataclass
import numpy as np
from sklearn.metrics import confusion_matrix, make_scorer
from sklearn.model_selection import TunedThresholdClassifierCV


@dataclass
class BusinessCosts:
    """Parámetros de negocio para evaluar costo/beneficio de retención."""
    #cargos mensuales promedio × 12 meses × probabilidad de que el incentivo retenga al cliente
    value_per_retained_customer: float = 65.0 * 12 * 0.3

    #descuento del 15% sobre cargos anuales
    cost_per_false_incentive: float = 65.0 * 0.15 * 12

    #cargos anuales perdidos
    cost_per_missed_churn: float = 65.0 * 12


def business_gain(tn: int, fp: int, fn: int, tp: int, costs: BusinessCosts) -> float:
    """Calcula la ganancia esperada según la matriz de confusión."""
    gain = (
        tp * costs.value_per_retained_customer
        - fp * costs.cost_per_false_incentive
        - fn * costs.cost_per_missed_churn
    )
    return gain


def find_best_threshold_manual(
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

    # - Para cada threshold, genera y_pred con (y_proba >= threshold)
    for threshold in thresholds:
        #Generar las predicciones
        y_pred = (y_proba >= threshold).astype(int)
        #Calcula matriz de confusión
        cm = confusion_matrix(y_true, y_pred)
        #obtener lo valores de la matriz de confusión
        tn, fp, fn, tp = cm.ravel()
        #calcular la ganancia de negocio
        gain = business_gain(tn, fp, fn, tp, costs)

        results[float(threshold)] = {
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "tn": tn,
            "gain": gain,
        }

        #Evaluar si la ganancia calculada es mejor que la mejor ganancia encontrada hasta ahora
        if gain > best_gain:
            best_gain = gain
            best_threshold = float(threshold)

    return best_threshold, best_gain, results


def find_best_threshold_sklearn(
    pipeline,
    X_train,
    y_train,
    costs: BusinessCosts,
    cv: int = 5,
) -> tuple[float, TunedThresholdClassifierCV]:
    """Encuentra el threshold óptimo usando TunedThresholdClassifierCV."""

    def gain_scorer(y_true, y_pred):
        """Función de scoring personalizada para maximizar la ganancia de negocio."""
        cm = confusion_matrix(y_true, y_pred)
        tn, fp, fn, tp = cm.ravel()
        return business_gain(tn, fp, fn, tp, costs)
        

    scorer = make_scorer(gain_scorer, greater_is_better=True)

    tuned = TunedThresholdClassifierCV(
        estimator=pipeline,
        scoring=scorer,
        cv=cv,
        refit=True,
    )
    tuned.fit(X_train, y_train)

    return float(tuned.best_threshold_), tuned