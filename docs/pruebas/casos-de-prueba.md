# Casos de prueba · DomiPedidosX (SCRUM-142)

Plan, ejecución y resultados de las pruebas del producto final, siguiendo la Clase 11 de DS1
(pruebas funcionales en aplicaciones web). Fecha de ejecución: 26 de noviembre de 2026; las
pruebas automáticas se volvieron a correr el 1 de diciembre de 2026.

El resultado: **todas las pruebas automáticas pasan**, los **25 escenarios Gherkin** de los
criterios de aceptación pasan, y los **15 casos manuales** (10 E2E y 5 complementarios)
pasaron. Se encontraron 4 hallazgos; los 3 defectos ya están corregidos y verificados.

## Contenido

1. [Objetivo y alcance](#1-objetivo-y-alcance)
2. [Ambiente de prueba](#2-ambiente-de-prueba)
3. [Pruebas automáticas](#3-pruebas-automáticas)
4. [Criterios de aceptación con escenarios (Gherkin)](#4-criterios-de-aceptación-con-escenarios-gherkin)
5. [Casos E2E del flujo principal (manuales)](#5-casos-e2e-del-flujo-principal-manuales)
6. [Casos complementarios](#6-casos-complementarios)
7. [Evidencias](#7-evidencias)
8. [Hallazgos y defectos](#8-hallazgos-y-defectos)

## 1. Objetivo y alcance

Cerrar la tarea SCRUM-142 con tres evidencias: la suite de pruebas automáticas en verde, el
flujo principal **Cliente → Cocina → Repartidor** probado de punta a punta (manual y automático)
y los casos de prueba con su resultado y evidencia.

- **Incluye:** el flujo del pedido a domicilio por los cinco roles (cliente, operador, cocina,
  repartidor y administrador), la cancelación, el pedido mínimo, el inicio de sesión, el carrito
  entre dispositivos y los reportes del administrador.
- **No incluye:** las HU marcadas WON'T (HU-51 chat, HU-52 y HU-53 calificaciones), que el
  grupo dejó en el backlog como mejoras futuras.
- **Cómo se lee:** cada caso tiene un ID (E2E-xx manual, CP-xx complementario), la HU que
  valida, los pasos, el resultado esperado, el obtenido y su evidencia.

## 2. Ambiente de prueba

| Componente | Versión o valor |
| --- | --- |
| Backend | Django 5.2 + DRF, Python 3.14 |
| Base de datos | PostgreSQL 18 (local); PostgreSQL 16 en el CI |
| Frontend | React 19 + Vite 8, Node 22 |
| Navegador (pruebas manuales) | Chromium, escritorio y vista de celular de 375 px |
| Datos | Sede Centro y Sede Sur, activas, con zona de cobertura y franja de capacidad |

Usuarios por rol (cuentas de prueba locales, no existen en producción):

| Rol | Cuenta |
| --- | --- |
| Administrador | admin@domipedidosx.local |
| Operador | operador.prueba@domipedidosx.test (Sede Centro) |
| Cocina | cocina.prueba@domipedidosx.test (Sede Centro) |
| Repartidor | repartidor.prueba@domipedidosx.test (Sede Centro) |
| Cliente | cliente.prueba@domipedidosx.test |

## 3. Pruebas automáticas

Siguen la pirámide de pruebas de la clase: la mayoría son unitarias y de integración (API), y el
flujo crítico tiene además escenarios de punta a punta sobre la API.

| Suite | Herramienta | Pruebas | Resultado |
| --- | --- | --- | --- |
| Backend (Django) | pytest + pytest-django, PostgreSQL | 1.329 en 99 archivos (incluye los 25 escenarios) | todas aprobadas, 0 fallidas (9 min 18 s) |
| Criterios de aceptación | pytest-bdd (Gherkin, dentro del backend) | 25 escenarios | todos aprobados |
| Frontend (React) | Vitest | 321 en 39 archivos | todas aprobadas, 0 fallidas |
| Frontend | ESLint | todo el código | sin errores |
| Frontend | Build de producción (Vite) | — | compila sin errores |

El **CI de GitHub** (`.github/workflows/ci.yml`) corre las dos suites en cada PR a `develop` y a
`main`: el job `test` (backend, con `check --deploy` y `pip-audit`) y el job `frontend` (lint,
Vitest y build). Es la **regresión** automática: un cambio que rompa algo aparece en rojo antes de
integrarse.

```bash
cd backend && pytest -q                                   # backend + escenarios Gherkin
cd backend && pytest tests/test_bdd_*.py -v               # solo los escenarios, con su nombre
cd frontend && npm run lint && npm test && npm run build  # frontend
```

## 4. Criterios de aceptación con escenarios (Gherkin)

El flujo principal y tres HU tienen sus criterios escritos como escenarios en Gherkin, en español
(`# language: es`, Dado / Cuando / Entonces), en `backend/tests/features/`. **pytest-bdd** los
ejecuta contra la API real; los pasos están en `backend/tests/test_bdd_*.py`. Cada archivo cubre
los cuatro tipos de escenario de la clase y usa «Esquema del escenario» con tablas de ejemplos
para los valores límite.

| Archivo | HU | Camino feliz | Alternativo | Error | Límite | Escenarios |
| --- | --- | --- | --- | --- | --- | --- |
| `flujo_pedido.feature` | HU-23, 28, 29/30, 36, 42–45, 47 | Cliente → operador → cocina → repartidor → entregado: asignación automática, 7 pasos en el historial, factura pagada | Pago en efectivo al recibir | La cocina no puede saltarse «En preparación»; otro repartidor no puede entregar | $42.999 se rechaza; $43.000 y $50.000 cierran la entrega | 6 |
| `pedido_minimo.feature` | HU-57 | Pedido sobre el mínimo | Zona sin mínimo | Bajo el mínimo, informa cuánto falta; el domicilio no cuenta | $9.999 se rechaza; $10.000 y $10.001 se aceptan | 7 |
| `cancelar_pedido.feature` | HU-25 | Cancelar en Pendiente o Recibido; vuelve el inventario | — | Ya cancelado; pedido de otro cliente | «En preparación», el primer estado en que ya no se puede | 7 |
| `iniciar_sesion.feature` | HU-03 | Credenciales correctas | Correo con mayúsculas | Contraseña incorrecta; cuenta inactiva | 4 fallos todavía entra, 5 fallos bloquea | 5 |

Ejemplo, el camino feliz del flujo principal (`flujo_pedido.feature`):

```gherkin
Escenario: Un pedido pagado con tarjeta llega de principio a fin
  Dado que pedí 2 hamburguesas de $20.000 pagando con "tarjeta"
  Cuando el pedido pasa por el operador, la cocina y el repartidor
  Entonces mi pedido aparece "Entregado" en Mis pedidos
  Y el pedido quedó asignado automáticamente al repartidor disponible
  Y el historial tiene los 7 pasos en orden
  Y la factura de $43.000 queda pagada
```

## 5. Casos E2E del flujo principal (manuales)

El pedido de prueba **P-20261126-0001** recorrió los cinco roles en el navegador, del registro de
la dirección a la entrega (26 nov, 18:53 a 18:58). Los 10 casos pasaron; dos tuvieron una
observación de presentación, ya corregida (H-01).

| ID | HU | Rol | Pasos | Resultado esperado | Resultado obtenido | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E2E-01 | HU-06 | Cliente | Mis direcciones → alias y dirección → Buscar en el mapa → elegir coincidencia → Guardar | Solo guarda tras confirmar el pin; queda en la lista | Pidió confirmar el pin («Sí, es aquí»); guardó «Casa», Carrera 4 # 12-50, San Antonio | Aprobado | [e2e-01](evidencias/e2e-01-direccion.png) |
| E2E-02 | HU-22, HU-48 | Cliente | Carrito con 4 gaseosas → Proceder a la compra | Valida cobertura; muestra subtotal, domicilio, total, sede y tiempo estimado | Cobertura a 3,03 km; $20.000 + $4.000 = $24.000; Sede Centro; 55-65 min | Aprobado | [e2e-02](evidencias/e2e-02-checkout.jpg) |
| E2E-03 | HU-23 | Cliente | Pago con tarjeta (simulado) → nota → Confirmar y pagar | Crea el pedido pendiente de aprobación y vacía el carrito | P-20261126-0001 creado, $24.000, carrito en 0 | Aprobado con observación (H-01) | [e2e-03](evidencias/e2e-03-confirmado.png) |
| E2E-04 | HU-27, HU-28 | Operador | Pedidos entrantes → Aprobar → confirmar en el modal | Llega sin recargar; al aprobar pasa a cocina | Llegó con el tablero «Conectado»; modal de confirmación; salió de la lista | Aprobado con observación (H-01) | [e2e-04](evidencias/e2e-04-operador-entrante.jpg) |
| E2E-05 | HU-29, HU-30 | Cocina | Tablero → Iniciar preparación → Marcar como listo | Recibido → En preparación → Listo; muestra la nota | Recorrió las 3 columnas; etiqueta «Con notas» | Aprobado | [e2e-05](evidencias/e2e-05-cocina-listo.jpg) |
| E2E-06 | HU-36, HU-39 | Sistema / Cocina | Marcar listo con repartidores disponibles | Se asigna un repartidor solo y la cocina lo ve | Asignación automática; la cocina muestra «va en camino a la sede» | Aprobado | [e2e-05](evidencias/e2e-05-cocina-listo.jpg) |
| E2E-07 | HU-42, HU-43, HU-39 | Repartidor | Mis entregas → Ver detalle → Llegué a la sede → Recogí el pedido | Ve la entrega con dirección, indicaciones, nota y pago | Todo visible; «Pagado con tarjeta, no cobres nada»; llegada registrada | Aprobado | [e2e-06](evidencias/e2e-06-repartidor-asignado.jpg) |
| E2E-08 | HU-45 | Repartidor | Voy en camino → confirmar | El pedido pasa a En camino | Estado En camino; botón «Marcar como entregado» | Aprobado | [e2e-07](evidencias/e2e-07-en-camino.jpg) |
| E2E-09 | HU-47, HU-25 | Cliente | Mis pedidos → abrir el pedido | Seguimiento en vivo con la hora de cada paso; ya no se puede cancelar | «En vivo», 6 pasos con hora, llegada estimada; cancelación bloqueada con su motivo | Aprobado | [e2e-08](evidencias/e2e-08-seguimiento-cliente.jpg) |
| E2E-10 | HU-47 | Cliente | Con el seguimiento abierto, el repartidor marca Entregado | La página cambia sola, sin recargar | Pasó a «Entregado · ¡Disfruta tu pedido!» en 2,5 s | Aprobado | [e2e-09](evidencias/e2e-09-entregado.jpg) |

**Limitación:** el mapa con la ubicación en vivo del repartidor (HU-38 y HU-49) necesita el
permiso de ubicación de un celular y HTTPS. En el navegador de prueba se verificó el aviso; falta
verlo en un celular con la app desplegada.

## 6. Casos complementarios

| ID | HU | Rol | Pasos | Resultado esperado | Resultado obtenido | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CP-01 | HU-21 | Cliente | Agregar una hamburguesa → borrar el carrito del navegador → recargar /carrito | El carrito vuelve desde el servidor, con su sede | Volvió «Hamburguesa clásica x1», Sede Centro, $22.000 | Aprobado | [cp-01](evidencias/cp-01-carrito-servidor.jpg) |
| CP-02 | HU-25 | Cliente | Confirmar P-20261126-0002 en efectivo → Cancelar pedido → confirmar | Se cancela mientras está pendiente, con confirmación previa | Modal «¿Cancelar el pedido?»; estado Cancelado y aviso de correo | Aprobado con observación (H-02) | [cp-02](evidencias/cp-02-cancelado.jpg) |
| CP-03 | HU-71 | Admin | Reportes → Ventas, 26 nov | Cuenta solo pedidos no cancelados con factura | 1 pedido, $24.000; el cancelado no suma | Aprobado | — |
| CP-04 | HU-72 | Admin | Reportes → Tiempos y desempeño, 26 nov | Cuenta solo pedidos entregados | 1 entregado, ciclo promedio 2,7 min | Aprobado | — |
| CP-05 | HU-74, HU-73 | Admin | Patrones de demanda, 1 al 26 nov → Exportar CSV | Mapa de calor por día y hora con fechas; CSV UTF-8 | «Jue 18:00–19:00: 2 pedidos (19 nov, 26 nov)»; CSV de 168 filas con BOM y columna Fechas | Aprobado | [cp-03](evidencias/cp-03-demanda.jpg) |

## 7. Evidencias

Capturas de la ejecución del 26 de noviembre, en el orden del flujo.

**e2e-01 · Dirección guardada (HU-06)**

![Dirección «Casa» guardada en San Antonio](evidencias/e2e-01-direccion.png)

**e2e-02 · Checkout con cobertura, total y tiempo estimado (HU-22, HU-48)**

![Checkout con cobertura confirmada, total $24.000 y 55-65 min](evidencias/e2e-02-checkout.jpg)

**e2e-03 · Pedido confirmado (HU-23)**

![Pedido P-20261126-0001 confirmado](evidencias/e2e-03-confirmado.png)

**e2e-04 · Pedido entrante para el operador (HU-27, HU-28)**

![Pedido en Pedidos entrantes con el tablero conectado](evidencias/e2e-04-operador-entrante.jpg)

**e2e-05 · Cocina: listo para despacho y repartidor asignado (HU-29, HU-30, HU-36, HU-39)**

![Tablero de cocina con el pedido listo y el repartidor en camino a la sede](evidencias/e2e-05-cocina-listo.jpg)

**e2e-06 · Entrega asignada al repartidor (HU-42)**

![Mis entregas del repartidor con el pedido asignado](evidencias/e2e-06-repartidor-asignado.jpg)

**e2e-07 · Pedido en camino (HU-43, HU-45)**

![Detalle de la entrega en camino, pagado con tarjeta](evidencias/e2e-07-en-camino.jpg)

**e2e-08 · Seguimiento en vivo del cliente (HU-47)**

![Seguimiento del cliente en camino, con mapa y llegada aproximada](evidencias/e2e-08-seguimiento-cliente.jpg)

**e2e-09 · Entregado, actualizado sin recargar (HU-47)**

![Seguimiento con los 7 pasos completados y Entregado](evidencias/e2e-09-entregado.jpg)

**cp-01 · Carrito recuperado del servidor (HU-21)**

![Carrito con la hamburguesa recuperado del servidor](evidencias/cp-01-carrito-servidor.jpg)

**cp-02 · Pedido cancelado por el cliente (HU-25)**

![Pedido P-20261126-0002 cancelado](evidencias/cp-02-cancelado.jpg)

**cp-03 · Patrones de demanda (HU-74)**

![Mapa de calor de demanda del 1 al 26 de noviembre](evidencias/cp-03-demanda.jpg)

**H-01 y H-02 corregidos · Confirmación de un pedido en efectivo**

![Confirmación con «Pendiente de aprobación» y «Total a pagar al recibir»](evidencias/h01-h02-confirmacion-corregida.jpg)

## 8. Hallazgos y defectos

Cada defecto siguió el ciclo de la clase: **Nuevo → Corregido → Verificado → Cerrado**, y su
prueba quedó en la suite como regresión.

| ID | Severidad | Dónde | Qué pasaba | Qué debe pasar | Estado |
| --- | --- | --- | --- | --- | --- |
| H-04 | Media | Iniciar sesión (todos los roles) | Con el correo en mayúsculas («ANA@Correo.com») respondía «Credenciales inválidas» aunque la contraseña fuera correcta. Lo encontró el escenario Gherkin «Correo escrito con mayúsculas» | El correo no distingue mayúsculas | Cerrado: corregido y verificado en el [PR #133](https://github.com/davidggx1/DomiPedidosX-Proyecto-DS1/pull/133); el escenario queda como regresión |
| H-01 | Baja | Confirmación del pedido y Pedidos entrantes | El estado se mostraba como código interno: `PENDIENTE_APROBACION` | La etiqueta legible, «Pendiente de aprobación» | Cerrado: corregido y verificado en el [PR #132](https://github.com/davidggx1/DomiPedidosX-Proyecto-DS1/pull/132) |
| H-02 | Baja | Confirmación de un pedido en efectivo | Decía «Total pagado» aunque el cliente paga al recibir | «Total a pagar al recibir» | Cerrado: corregido y verificado en el [PR #132](https://github.com/davidggx1/DomiPedidosX-Proyecto-DS1/pull/132) |
| H-03 | Datos de prueba | Tablero de cocina (base local) | Dos comandas de pruebas anteriores seguían en Recibido | No es un defecto: limpiar la base local antes de la demostración | Abierto (no afecta producción) |

**Pendiente de probar en celular:** ubicación en vivo del repartidor (HU-38 y HU-49), con el
permiso de ubicación y la app desplegada en HTTPS.
