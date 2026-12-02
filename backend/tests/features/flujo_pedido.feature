# language: es
# Flujo principal Cliente → Cocina → Repartidor (prueba funcional E2E de la API, SCRUM-142)
# HU-23 confirmar · HU-28 aprobar · HU-29/30 cocina · HU-36 asignación automática ·
# HU-42 a HU-45 entrega · HU-47 seguimiento del cliente
Característica: Flujo principal de un pedido a domicilio
  Como cliente
  Quiero pedir comida a domicilio y que pase por la sede, la cocina y el repartidor
  Para recibirla en mi casa sin desplazarme

  Antecedentes:
    Dado que la sede tiene un operador, una cocina y un repartidor disponible
    Y que mi dirección está en su zona de cobertura con domicilio de $3.000

  # Camino feliz: el pedido recorre los cinco roles de principio a fin
  Escenario: Un pedido pagado con tarjeta llega de principio a fin
    Dado que pedí 2 hamburguesas de $20.000 pagando con "tarjeta"
    Cuando el pedido pasa por el operador, la cocina y el repartidor
    Entonces mi pedido aparece "Entregado" en Mis pedidos
    Y el pedido quedó asignado automáticamente al repartidor disponible
    Y el historial tiene los 7 pasos en orden
    Y la factura de $43.000 queda pagada

  # Alternativo y valores límite: pago en efectivo al recibir; el repartidor no puede
  # cerrar la entrega si recibe menos del total
  Esquema del escenario: Entrega en efectivo según el dinero que recibe el repartidor
    Dado que pedí 2 hamburguesas de $20.000 pagando con "efectivo"
    Y que mi pedido va "En camino" con el repartidor
    Cuando el repartidor lo entrega recibiendo <monto>
    Entonces la entrega <resultado>
    Y el pedido queda "<estado>"

    Ejemplos:
      | caso                 | monto   | resultado     | estado    |
      | un peso menos        | $42.999 | es rechazada  | En camino |
      | exactamente el total | $43.000 | se registra   | Entregado |
      | con cambio           | $50.000 | se registra   | Entregado |

  # Error: los estados no se pueden saltar
  Escenario: La cocina no puede marcar listo un pedido que no preparó
    Dado que pedí 2 hamburguesas de $20.000 pagando con "tarjeta"
    Y que el operador ya aprobó el pedido
    Cuando la cocina intenta marcarlo listo sin prepararlo
    Entonces el cambio es rechazado
    Y el pedido queda "Recibido"

  # Error: cada repartidor solo ve y mueve sus propias entregas
  Escenario: Otro repartidor no puede entregar mi pedido
    Dado que pedí 2 hamburguesas de $20.000 pagando con "tarjeta"
    Y que mi pedido va "En camino" con el repartidor
    Cuando otro repartidor intenta marcarlo entregado
    Entonces no encuentra el pedido
    Y el pedido queda "En camino"
