# Diagrama Entidad-Relación — DomiPedidosX

El modelo relacional de **DomiPedidosX** está compuesto por **37 tablas** generadas a partir de los modelos de Django, organizadas en **6 módulos funcionales**. No se incluyen las tablas internas del framework (`auth_*`, `django_*`); el rol de cada usuario se gestiona mediante grupos de Django (`auth_group`).

![Diagrama Entidad-Relación de DomiPedidosX](diagrama-er.jpg)

## Resumen de Entidades por Módulo

### 1. Módulo Usuarios (6 tablas)
* **`Usuario`**: Credenciales de acceso, estado de la cuenta, último ingreso y vinculación con su rol (`auth_group`).
* **`Cliente`**: Perfil del comprador (documento, nombres, teléfono, fecha de nacimiento).
* **`Empleado`**: Datos del personal interno asignado a una sede (administradores, operadores y cocina).
* **`Repartidor`**: Perfil de domiciliarios, disponibilidad operativa y coordenadas de ubicación en tiempo real.
* **`DireccionEntrega`**: Direcciones registradas por el cliente con coordenadas geográficas, barrio e indicaciones.
* **`CarritoGuardado`**: Persistencia en formato JSON del carrito activo del cliente entre sesiones.

### 2. Módulo Sedes (7 tablas)
* **`Ciudad`**: Catálogo de ciudades donde opera el sistema.
* **`Sede`**: Puntos de venta físicos con coordenadas, dirección, teléfono y estado operativo.
* **`HorarioSede`**: Franjas de apertura y cierre por día de la semana para cada sede.
* **`Feriado`**: Fechas especiales o festivos con horarios diferenciados o cierre por sede.
* **`ZonaCobertura`**: Polígonos geográficos (JSON), tarifas de domicilio, tiempos estimados y pedidos mínimos por sede.
* **`CapacidadSede`**: Parámetros de capacidad operativa, pedidos simultáneos máximos y umbral de bloqueo automático por franja horaria.
* **`SuscripcionNotificacion`**: Registro de alertas solicitadas por clientes ante cambios de disponibilidad o cobertura.

### 3. Módulo Menú (7 tablas)
* **`CategoriaMenu`**: Agrupación lógica de productos (hamburguesas, pizzas, bebidas, etc.).
* **`Producto`**: Ítems del catálogo con precio base, tiempo de preparación, imagen y disponibilidad.
* **`ProductoTamano`**: Variantes de tamaño por producto con su precio diferencial.
* **`Insumo`**: Materias primas e ingredientes base con unidad de medida y estado.
* **`Adicion`**: Toppings o extras configurables con precio adicional.
* **`ProductoInsumo`**: Receta o composición de insumos requeridos por cada producto y si son excluibles.
* **`ProductoAdicion`**: Relación de adiciones permitidas por producto y cantidad máxima.

### 4. Módulo Inventario (4 tablas)
* **`InventarioProducto`**: Existencias actuales y stock mínimo de productos terminados por sede.
* **`InventarioInsumo`**: Existencias actuales y stock mínimo de insumos por sede.
* **`AlertaInventario`**: Alertas generadas automáticamente cuando un producto o insumo cae por debajo del umbral mínimo.
* **`ReporteAgotado`**: Registro de productos o insumos marcados como agotados en una sede específica.

### 5. Módulo Promociones (5 tablas)
* **`Combo`**: Agrupaciones comerciales de productos con precio especial y vigencia.
* **`ComboProducto`**: Productos y cantidades que integran cada combo.
* **`ComboSede`**: Habilitación y cupo diario de cada combo por sede.
* **`Promocion`**: Descuentos porcentuales, de monto fijo o envío gratis con vigencia y condiciones.
* **`ConsumoCupoPromocion`**: Control de redenciones realizadas por pedido/cliente sobre una promoción.

### 6. Módulo Pedidos (8 tablas)
* **`Pedido`**: Cabecera del pedido con número único, canal de origen, estado actual, sede asignada, repartidor, dirección, totales y tiempos estimados.
* **`DetallePedido`**: Líneas del pedido (producto, tamaño o combo, cantidad y subtotales).
* **`DetallePedidoAdicion`**: Extras agregados a una línea específica del pedido.
* **`DetallePedidoExclusion`**: Ingredientes removidos por solicitud del cliente en una línea del pedido.
* **`ConsumoCupoCombo`**: Registro de consumo de cupos de combos aplicados en el pedido.
* **`Factura`**: Comprobante generado con subtotal, IVA, costo de domicilio, descuentos, método y estado de pago.
* **`HistorialEstadoPedido`**: Auditoría cronológica de cada transición de estado del pedido y el usuario responsable.
* **`Notificacion`**: Mensajes enviados al usuario sobre actualizaciones de su pedido.