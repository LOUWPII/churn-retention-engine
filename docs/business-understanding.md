# Business Understanding — Churn & Retention Decision Engine

## 1. Problema de negocio

El **churn** es el abandono de un cliente de la empresa. Cuando un cliente cancela su servicio, la empresa deja de recibir sus ingresos futuros. Por eso, retener clientes no solo protege los ingresos, sino que permite usar mejor los recursos de retención, como descuentos o campañas específicas.

## 2. Objetivo del proyecto

Predecir la **probabilidad de churn** de clientes actuales para apoyar decisiones de retención. El objetivo no es solo describir el pasado, sino estimar el riesgo futuro y usarlo para:

- Retener ingresos.
- Optimizar el presupuesto de incentivos.
- Identificar qué factores se relacionan con el abandono y priorizar acciones de negocio.

## 3. Decisión que apoya el modelo

El modelo no debe limitarse a entregar una probabilidad. Esa probabilidad se traduce en decisiones:

- Si el riesgo es **alto**, puede tener sentido ofrecer un incentivo de retención.
- Si el riesgo es **moderado**, puede ser mejor contactar al cliente, entender sus inquietudes y decidir después.
- Si el riesgo es **bajo**, no se gastan recursos en descuentos innecesarios.

La predicción es una entrada para una decisión de negocio, no una orden automática de dar descuentos.

## 4. Errores y costo

Hay dos errores distintos:

- **Falso negativo:** el modelo dice que el cliente no se irá, pero sí se va. Es el error más costoso porque la empresa pierde ingresos sin haber intentado retenerlo.
- **Falso positivo:** el modelo dice que el cliente se irá, pero no se iba. Cuesta recursos en incentivos que no eran necesarios.

Por eso priorizamos **recall** de la clase churn: queremos detectar la mayor cantidad posible de clientes que realmente se irán. Aun así, no podemos ignorar los falsos positivos, porque regalar descuentos también tiene costo.

## 5. Datos disponibles

Usamos información disponible **antes** de que el cliente cancele:

- Género.
- Si es adulto mayor.
- Si tiene pareja o dependientes.
- Meses en la compañía (`tenure`).
- Servicios contratados.
- Tipo de contrato.
- Cargos mensuales y acumulados.

**No usamos `customerID`** porque es solo un identificador, no una característica predictiva. Tampoco usamos datos que solo existen porque el cliente ya canceló.

## 6. Criterio de éxito

El proyecto es útil si el modelo logra **detectar bien a los clientes con mayor riesgo de churn** y permite tomar mejores decisiones de retención. No se trata de que nunca falle, sino de que sus aciertos y errores tengan un costo razonable para la empresa: más ingresos retenidos y mejor uso del presupuesto de incentivos.
