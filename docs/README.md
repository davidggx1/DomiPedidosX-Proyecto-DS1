# Documentación de DomiPedidosX

## Estructura del backend

El backend está dividido en 6 apps de Django:

| App | Qué contiene |
|---|---|
| `sedes` | Ciudad, Sede, ZonaCobertura, CapacidadSede, HorarioSede, Feriado |
| `usuarios` | Usuario, Cliente, Empleado, Repartidor, DireccionEntrega |
| `menu` | CategoriaMenu, Producto, ProductoTamano, Insumo, Adicion, ProductoAdicion, ProductoInsumo |
| `inventario` | InventarioProducto, InventarioInsumo |
| `promociones` | Combo, ComboProducto, ComboSede |
| `pedidos` | Pedido, HistorialEstadoPedido, Factura, DetallePedido, DetallePedidoAdicion, ConsumoCupoCombo, Notificacion |

## Dependencias entre apps

Las dependencias van en un solo sentido, para evitar importaciones circulares:

- `usuarios` depende de `sedes`
- `inventario` depende de `sedes` y `menu`
- `promociones` depende de `sedes` y `menu`
- `pedidos` depende de `sedes`, `usuarios`, `menu` y `promociones`

Las relaciones entre apps se escriben como texto (`"sedes.Sede"`) y al usuario siempre se referencia con `settings.AUTH_USER_MODEL`.

## Convenciones

- Campos de los modelos en `snake_case`.
- Clave primaria automática de Django (`id`).
- Dinero en `DecimalField`.
- Estados como listas cerradas (`TextChoices`).

## Documentos

- [Arquitectura del sistema](arquitectura.md): diagrama de las piezas en producción y cómo se comunican.
- [Diagrama entidad-relación](diagrama-er.md): modelo relacional completo de 37 tablas generado desde Django, organizado en 6 módulos.
- [Manual de usuario](manual-usuario.md): guía operativa paso a paso para los 5 roles del sistema (Cliente, Operador, Cocina, Repartidor y Administrador).
- [Documentación de la API](api.md): Swagger, Postman y cómo autenticarse.
- [Tareas asíncronas](tareas-asincronas.md): Celery, Redis, correos y vencimiento de pedidos (SCRUM-119).
- [Despliegue en la nube](despliegue.md): Render, Supabase y Brevo, paso a paso (SCRUM-143).
- [Seguridad](seguridad.md): límite de intentos de login, decoradores en vistas delicadas y configuración de producción (Clase 10).
- [Casos de prueba](pruebas/casos-de-prueba.md): pruebas automáticas, escenarios Gherkin, casos E2E con evidencias y defectos (SCRUM-142, Clase 11).