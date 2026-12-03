# Manual de Usuario — DomiPedidosX

Este manual describe los flujos operativos y funcionalidades disponibles para los **5 roles** del sistema **DomiPedidosX**: **Cliente**, **Operador**, **Cocina**, **Repartidor** y **Administrador**.

---

## 1. Acceso al Sistema (Todos los Roles)

1. Ingrese a la aplicación web e inicie sesión con su correo electrónico y contraseña en la pantalla de **Inicio de Sesión**.
2. El sistema identifica automáticamente el rol asignado a su cuenta y redirige al panel correspondiente.
3. Si es un usuario nuevo sin cuenta, seleccione **Registrarse** para crear un perfil de **Cliente**.

---

## 2. Rol: Cliente

El **Cliente** puede registrar direcciones dentro de zonas de cobertura, explorar el catálogo, personalizar productos, persistir su carrito y hacer seguimiento en tiempo real de sus pedidos.

### 2.1 Gestión de Direcciones y Cobertura
1. Diríjase a **Mi Perfil > Mis Direcciones**.
2. Registre una dirección indicando calle, barrio, ciudad, indicaciones adicionales y punto en el mapa.
3. El sistema valida automáticamente si la dirección se encuentra dentro de una **Zona de Cobertura** activa y asigna la **Sede** correspondiente junto con la tarifa de domicilio y el tiempo estimado.

![Registro y validación de dirección de entrega](pruebas/evidencias/e2e-01-direccion.png)

### 2.2 Exploración del Menú, Personalización y Carrito
1. En la vista de **Menú**, filtre productos por categoría o revise las secciones de **Combos** y **Promociones**.
2. Seleccione un producto para elegir su **tamaño**, agregar **adiciones** (hasta el máximo permitido) o marcar **exclusiones** de ingredientes.
3. Pulse **Agregar al carrito**. El carrito queda guardado en el servidor para retomarlo desde cualquier sesión.

![Carrito guardado en el servidor](pruebas/evidencias/cp-01-carrito-servidor.jpg)

### 2.3 Confirmación (Checkout) y Seguimiento del Pedido
1. Abra el **Carrito**, verifique los ítems, seleccione su dirección de entrega y aplique una promoción vigente si dispone de una.
2. Seleccione el método de pago y confirme el pedido. Si la sede alcanzó su límite de capacidad operativa en esa franja horaria, el sistema notificará el bloqueo temporal.

![Proceso de checkout del cliente](pruebas/evidencias/e2e-02-checkout.jpg)

3. Una vez confirmado el pedido, consulte su número de orden, el estado en tiempo real (`Pendiente`, `Confirmado`, `En preparación`, `Listo para entrega`, `En camino`, `Entregado`), el historial de estados y la **Factura**.

![Pedido confirmado](pruebas/evidencias/e2e-03-confirmado.png)

![Seguimiento en tiempo real del pedido por el cliente](pruebas/evidencias/e2e-08-seguimiento-cliente.jpg)

---

## 3. Rol: Operador

El **Operador** gestiona la bandeja de pedidos de su sede, registra pedidos manuales (telefónicos o en punto) y coordina el despacho con cocina y repartidores.

### 3.1 Gestión de Bandeja de Pedidos
1. Ingrese al **Panel de Operador** para visualizar los pedidos entrantes de la sede asignada.
2. Revise los detalles del pedido, dirección de entrega y observaciones del cliente.
3. Valide y confirme los pedidos pendientes para enviarlos a la cola de **Cocina**, o gestione cancelaciones justificadas registrando el motivo.

![Bandeja de pedidos entrantes del operador](pruebas/evidencias/e2e-04-operador-entrante.jpg)

![Gestión de pedido cancelado](pruebas/evidencias/cp-02-cancelado.jpg)

### 3.2 Creación Manual de Pedidos y Control de Agotados
1. Seleccione **Nuevo Pedido Manual**, busque o registre los datos del cliente y su dirección dentro de la cobertura de la sede, y agregue los ítems solicitados.
2. Cuando un pedido pase a estado **Listo para entrega**, asigne un **Repartidor** disponible de la sede.
3. Si un producto o insumo se agota durante el turno, repórtelo en **Inventario / Agotados** para suspender temporalmente su disponibilidad.

---

## 4. Rol: Cocina

El personal de **Cocina** visualiza en tiempo real las comandas confirmadas y actualiza el avance de preparación.

### 4.1 Tablero de Comandas
1. Acceda al **Panel de Cocina** de su sede.
2. Visualice las órdenes organizadas por orden de llegada y tiempo estimado de preparación, con tamaños, adiciones y exclusiones detalladas.
3. Cambie el estado de la orden a **En preparación** al iniciar la elaboración.
4. Una vez empacado el pedido, márquelo como **Listo para entrega** para habilitar su despacho.

![Pedido marcado como listo en cocina](pruebas/evidencias/e2e-05-cocina-listo.jpg)

---

## 5. Rol: Repartidor

El **Repartidor** gestiona su disponibilidad en turno y actualiza el estado de las entregas asignadas hasta la recepción por parte del cliente.

### 5.1 Disponibilidad y Flujo de Entrega
1. En el **Panel de Repartidor**, active su estado **Disponible** al iniciar turno.
2. Cuando se le asigne un pedido, consulte el número de orden, datos del cliente, teléfono, dirección exacta e indicaciones de entrega.

![Pedido asignado al repartidor](pruebas/evidencias/e2e-06-repartidor-asignado.jpg)

3. Al salir de la sede con el pedido, marque la orden como **En camino**.

![Pedido en camino hacia el cliente](pruebas/evidencias/e2e-07-en-camino.jpg)

4. Al finalizar la entrega en el domicilio del cliente, confirme el estado **Entregado** para cerrar el ciclo del pedido.

![Pedido entregado confirmado por el repartidor](pruebas/evidencias/e2e-09-entregado.jpg)

---

## 6. Rol: Administrador

El **Administrador** supervisa la operación global o por sede, configura catálogo, tarifas, inventario, capacidades y consulta analítica de ventas y demanda.

### 6.1 Configuración de Sedes, Cobertura y Capacidad
1. En **Administración > Sedes**, cree o edite sedes, horarios de atención y días feriados.
2. En **Zonas de Cobertura**, delimite los polígonos de entrega, costos de domicilio y tiempos estimados.
3. En **Capacidad de Sede**, defina el máximo de pedidos simultáneos por franja horaria para activar el **bloqueo automático por capacidad** cuando se alcance el umbral.

### 6.2 Gestión de Menú, Promociones e Inventario
1. En **Catálogo**, administre categorías, productos, tamaños, recetas de insumos y adiciones permitidas.
2. En **Promociones y Combos**, configure ofertas con fechas de vigencia, sedes habilitadas y cupos máximos de redención.
3. En **Inventario**, supervise el stock de productos e insumos por sede y atienda las **Alertas de Inventario** generadas por stock bajo.

### 6.3 Gestión de Usuarios y Analítica de Demanda
1. En **Usuarios y Empleados**, cree cuentas internas, asígnelas a una sede y defina su rol (`Administrador`, `Operador`, `Cocina`, `Repartidor`) o desactive cuentas inactivas.
2. En **Reportes y Analítica**, consulte métricas de ventas, desempeño por sede y el **Mapa de Calor / Demanda** geográfica.

![Analítica y reporte de demanda](pruebas/evidencias/cp-03-demanda.jpg)