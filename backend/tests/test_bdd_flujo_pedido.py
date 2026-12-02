"""
Pasos de tests/features/flujo_pedido.feature: el flujo principal Cliente → Cocina →
Repartidor como prueba funcional de punta a punta sobre la API real.

Cada rol usa su propio cliente HTTP con su usuario, como en la app: el cliente
confirma, el operador aprueba, la cocina prepara, el sistema asigna al repartidor
(HU-36, corre al confirmar la transacción) y el repartidor entrega.
"""
from datetime import date
from decimal import Decimal
from types import SimpleNamespace

import pytest
from django.contrib.auth.models import Group
from pytest_bdd import given, parsers, scenarios, then, when
from rest_framework.test import APIClient

from menu.models import CategoriaMenu, Producto
from pedidos.models import EstadoFactura, EstadoPedido as E, Factura, HistorialEstadoPedido, Pedido
from sedes.models import Ciudad, Sede, ZonaCobertura
from usuarios.models import Cliente, DireccionEntrega, Empleado, Repartidor, Usuario
from usuarios.roles import COCINA, OPERADOR, REPARTIDOR

pytestmark = pytest.mark.django_db

scenarios("features/flujo_pedido.feature")

CONFIRMAR = "/api/pedidos/confirmar/"
ESTADO_POR_NOMBRE = {etiqueta: valor for valor, etiqueta in E.choices}
PASOS_DEL_FLUJO = [
    E.PENDIENTE_APROBACION, E.RECIBIDO, E.EN_PREPARACION, E.LISTO_DESPACHO,
    E.RECOGIDO, E.EN_CAMINO, E.ENTREGADO,
]


def pesos(texto):
    """'$43.000' -> Decimal('43000'). En Colombia el punto separa los miles."""
    return Decimal(texto.replace("$", "").replace(".", "").strip())


def api_de(usuario):
    api = APIClient()
    api.force_authenticate(user=usuario)
    return api


def personal(rol, email, sede):
    usuario = Usuario.objects.create_user(username=email, email=email, password="Clave2026x")
    usuario.groups.add(Group.objects.get_or_create(name=rol)[0])
    empleado = Empleado.objects.create(
        usuario=usuario, sede=sede, tipo_documento="CC", num_documento=email[:10],
        nombres=email.split("@")[0].capitalize(), apellidos="Prueba", celular="3001234567",
        direccion="Calle 4",
    )
    return usuario, empleado


def entregar(usuario, pedido, estado, **extra):
    return api_de(usuario).patch(
        f"/api/pedidos/mis-entregas/{pedido.pk}/entrega/", {"estado": estado, **extra}, format="json"
    )


# --- Antecedentes ---------------------------------------------------------------


@given("que la sede tiene un operador, una cocina y un repartidor disponible", target_fixture="ctx")
def sede_con_personal():
    ciudad = Ciudad.objects.create(nombre="Cali")
    sede = Sede.objects.create(
        ciudad=ciudad, nombre="Centro", direccion="Calle 1 # 2-3", latitud=3.45,
        longitud=-76.53, barrio="San Pedro", telefono="3000000000", correo="centro@correo.com",
    )
    operador, _ = personal(OPERADOR, "olga@correo.com", sede)
    cocina, _ = personal(COCINA, "carla@correo.com", sede)
    repartidor, empleado = personal(REPARTIDOR, "rafa@correo.com", sede)
    perfil_repartidor = Repartidor.objects.create(empleado=empleado, disponible=True)
    return SimpleNamespace(
        ciudad=ciudad, sede=sede, operador=operador, cocina=cocina, repartidor=repartidor,
        perfil_repartidor=perfil_repartidor, pedido=None, respuesta=None,
    )


@given(parsers.parse("que mi dirección está en su zona de cobertura con domicilio de {domicilio}"))
def zona_y_cliente(ctx, domicilio):
    ZonaCobertura.objects.create(
        sede=ctx.sede, nombre="Zona 1", radio=5, centro_latitud=3.45, centro_longitud=-76.53,
        tarifa_domicilio=pesos(domicilio), tiempo_estimado=40, pedido_minimo=Decimal("0"),
    )
    usuario = Usuario.objects.create_user(username="ana@correo.com", email="ana@correo.com", password="Clave2026x")
    cliente = Cliente.objects.create(
        usuario=usuario, tipo_documento="CC", num_documento="1000000001", nombres="Ana",
        apellidos="Gómez", celular="3101112233", fecha_nacimiento=date(2000, 1, 1),
    )
    ctx.cliente = usuario
    ctx.direccion = DireccionEntrega.objects.create(
        ciudad=ctx.ciudad, cliente=cliente, direccion="Calle 5 # 6-7", latitud=3.46, longitud=-76.53,
    )


# --- Dado ---------------------------------------------------------------------------


@given(parsers.parse('que pedí 2 hamburguesas de {precio} pagando con "{metodo}"'))
def pedido_confirmado(ctx, precio, metodo):
    producto = Producto.objects.create(
        categoria=CategoriaMenu.objects.create(nombre="Hamburguesas"), nombre="Hamburguesa",
        precio_base=pesos(precio), tiempo_preparacion=15,
    )
    respuesta = api_de(ctx.cliente).post(
        CONFIRMAR,
        {"sede_id": ctx.sede.pk, "direccion_id": ctx.direccion.pk, "metodo_pago": metodo,
         "items": [{"producto_id": producto.pk, "cantidad": 2}]},
        format="json",
    )
    assert respuesta.status_code == 201, respuesta.data
    ctx.pedido = Pedido.objects.get()
    assert ctx.pedido.estado == E.PENDIENTE_APROBACION


@given("que el operador ya aprobó el pedido")
def ya_aprobado(ctx):
    assert api_de(ctx.operador).patch(f"/api/pedidos/{ctx.pedido.pk}/aprobar/", format="json").status_code == 200


@given(parsers.parse('que mi pedido va "{estado}" con el repartidor'))
def pedido_en_camino(ctx, estado):
    Pedido.objects.filter(pk=ctx.pedido.pk).update(
        estado=ESTADO_POR_NOMBRE[estado], repartidor=ctx.perfil_repartidor,
    )


# --- Cuando -------------------------------------------------------------------------


@when("el pedido pasa por el operador, la cocina y el repartidor")
def recorre_el_flujo(ctx, django_capture_on_commit_callbacks):
    pedido = ctx.pedido
    estado_url = f"/api/pedidos/{pedido.pk}/estado/"

    # Operador: aprueba (HU-28)
    assert api_de(ctx.operador).patch(f"/api/pedidos/{pedido.pk}/aprobar/", format="json").status_code == 200
    # Cocina: prepara y marca listo (HU-29/30). Al quedar listo, el sistema asigna
    # repartidor al confirmar la transacción (HU-36): por eso se ejecutan los on_commit.
    cocina = api_de(ctx.cocina)
    assert cocina.patch(estado_url, {"estado": E.EN_PREPARACION}, format="json").status_code == 200
    with django_capture_on_commit_callbacks(execute=True):
        assert cocina.patch(estado_url, {"estado": E.LISTO_DESPACHO}, format="json").status_code == 200
    # Repartidor: recoge, sale y entrega (HU-42 a HU-45)
    for estado in (E.RECOGIDO, E.EN_CAMINO, E.ENTREGADO):
        respuesta = entregar(ctx.repartidor, pedido, estado)
        assert respuesta.status_code == 200, (estado, respuesta.data)


@when(parsers.parse("el repartidor lo entrega recibiendo {monto}"))
def entrega_en_efectivo(ctx, monto):
    ctx.respuesta = entregar(ctx.repartidor, ctx.pedido, E.ENTREGADO, monto_recaudado=str(pesos(monto)))


@when("la cocina intenta marcarlo listo sin prepararlo")
def cocina_salta_paso(ctx):
    ctx.respuesta = api_de(ctx.cocina).patch(
        f"/api/pedidos/{ctx.pedido.pk}/estado/", {"estado": E.LISTO_DESPACHO}, format="json"
    )


@when("otro repartidor intenta marcarlo entregado")
def otro_repartidor(ctx):
    otro, empleado = personal(REPARTIDOR, "otro@correo.com", ctx.sede)
    Repartidor.objects.create(empleado=empleado, disponible=True)
    ctx.respuesta = entregar(otro, ctx.pedido, E.ENTREGADO)


# --- Entonces -----------------------------------------------------------------------


@then(parsers.parse('mi pedido aparece "{estado}" en Mis pedidos'))
def visto_por_el_cliente(ctx, estado):
    mios = api_de(ctx.cliente).get("/api/pedidos/mios/").data
    assert [(p["id"], p["estado_nombre"]) for p in mios] == [(ctx.pedido.pk, estado)]


@then("el pedido quedó asignado automáticamente al repartidor disponible")
def asignado(ctx):
    ctx.pedido.refresh_from_db()
    assert ctx.pedido.repartidor == ctx.perfil_repartidor
    assert ctx.pedido.asignacion_automatica is True


@then("el historial tiene los 7 pasos en orden")
def historial_completo(ctx):
    pasos = list(
        HistorialEstadoPedido.objects.filter(pedido=ctx.pedido).order_by("fecha_hora", "pk").values_list("estado", flat=True)
    )
    assert pasos == PASOS_DEL_FLUJO


@then(parsers.parse("la factura de {total} queda pagada"))
def factura_pagada(ctx, total):
    factura = Factura.objects.get(pedido=ctx.pedido)
    assert factura.total == pesos(total)
    assert factura.estado_factura == EstadoFactura.PAGADA


@then("la entrega es rechazada")
def entrega_rechazada(ctx):
    assert ctx.respuesta.status_code == 400
    assert Factura.objects.get(pedido=ctx.pedido).estado_factura == EstadoFactura.PENDIENTE


@then("la entrega se registra")
def entrega_registrada(ctx):
    assert ctx.respuesta.status_code == 200, ctx.respuesta.data
    assert Factura.objects.get(pedido=ctx.pedido).estado_factura == EstadoFactura.PAGADA


@then("el cambio es rechazado")
def cambio_rechazado(ctx):
    assert ctx.respuesta.status_code == 400


@then("no encuentra el pedido")
def no_lo_encuentra(ctx):
    assert ctx.respuesta.status_code == 404


@then(parsers.parse('el pedido queda "{estado}"'))
def estado_final(ctx, estado):
    ctx.pedido.refresh_from_db()
    assert ctx.pedido.estado == ESTADO_POR_NOMBRE[estado]
