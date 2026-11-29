from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.contrib.auth.models import Group
from rest_framework.test import APIClient

from menu.models import CategoriaMenu, Producto
from promociones.models import Combo, ComboSede
from sedes.models import Ciudad, Sede
from usuarios.models import Empleado, Usuario

URL = "/api/combos/"
pytestmark = pytest.mark.django_db


def _sede(nombre):
    ciudad, _ = Ciudad.objects.get_or_create(nombre="Cali")
    return Sede.objects.create(
        ciudad=ciudad, nombre=nombre, direccion="Calle 1 # 2-3", latitud=3.45,
        longitud=-76.53, barrio="Granada", telefono="3000000000", correo="s@correo.com",
    )


def _http(email, rol, sede=None):
    usuario = Usuario.objects.create_user(username=email, email=email, password="ClaveSegura2026")
    usuario.groups.add(Group.objects.get_or_create(name=rol)[0])
    if sede:
        Empleado.objects.create(
            usuario=usuario, sede=sede, tipo_documento="CC", num_documento=email[:10],
            nombres="N", apellidos="A", celular="3001234567", direccion="Calle 4",
        )
    c = APIClient()
    c.force_authenticate(user=usuario)
    return c


@pytest.fixture
def m(db):
    categoria = CategoriaMenu.objects.create(nombre="Platos")
    p1 = Producto.objects.create(
        categoria=categoria, nombre="Hamburguesa", precio_base=Decimal("10000"), tiempo_preparacion=10
    )
    p2 = Producto.objects.create(
        categoria=categoria, nombre="Papas", precio_base=Decimal("10000"), tiempo_preparacion=10
    )
    a, b, c = _sede("Norte"), _sede("Sur"), _sede("Este")
    return type("M", (), {"p1": p1, "p2": p2, "a": a, "b": b, "c": c})


def _cuerpo(m, **extra):
    hoy = date.today()
    return {
        "nombre": "Combo Doble", "precio": "15000",
        "fecha_inicio": hoy.isoformat(), "fecha_vencimiento": (hoy + timedelta(days=30)).isoformat(),
        "productos": [{"producto": m.p1.pk, "cantidad": 1}, {"producto": m.p2.pk, "cantidad": 1}],
        **extra,
    }


def _activas(combo):
    return set(
        ComboSede.objects.filter(combo=combo, activo=True).values_list("sede_id", flat=True)
    )


def test_admin_crea_un_combo_en_varias_sedes(m):
    admin = _http("admin@correo.com", "administrador")
    r = admin.post(URL, _cuerpo(m, sedes=[m.a.pk, m.b.pk], cupo_max_diario=5), format="json")
    assert r.status_code == 201
    assert sorted(r.data["sedes_ids"]) == sorted([m.a.pk, m.b.pk])
    assert _activas(Combo.objects.get()) == {m.a.pk, m.b.pk}
    assert set(ComboSede.objects.values_list("cupo_max_diario", flat=True)) == {5}


def test_admin_debe_elegir_al_menos_una_sede(m):
    admin = _http("admin@correo.com", "administrador")
    assert admin.post(URL, _cuerpo(m), format="json").status_code == 400
    assert admin.post(URL, _cuerpo(m, sedes=[]), format="json").status_code == 400
    assert not Combo.objects.exists()


def test_operador_crea_solo_en_su_sede_aunque_mande_otras(m):
    operador = _http("op@correo.com", "operador", m.a)
    r = operador.post(URL, _cuerpo(m, sedes=[m.b.pk, m.c.pk]), format="json")
    assert r.status_code == 201
    assert _activas(Combo.objects.get()) == {m.a.pk}


def test_admin_agrega_y_quita_sedes_al_editar(m):
    admin = _http("admin@correo.com", "administrador")
    combo_id = admin.post(URL, _cuerpo(m, sedes=[m.a.pk, m.b.pk]), format="json").data["id"]

    r = admin.patch(f"{URL}{combo_id}/", {"sedes": [m.b.pk, m.c.pk]}, format="json")
    assert r.status_code == 200
    combo = Combo.objects.get(pk=combo_id)
    assert _activas(combo) == {m.b.pk, m.c.pk}
    assert ComboSede.objects.filter(combo=combo, sede=m.a, activo=False).exists()  # no se borra

    r = admin.patch(f"{URL}{combo_id}/", {"sedes": [m.a.pk]}, format="json")
    assert r.status_code == 200
    assert _activas(combo) == {m.a.pk}


def test_editar_otros_campos_no_toca_las_sedes(m):
    admin = _http("admin@correo.com", "administrador")
    combo_id = admin.post(URL, _cuerpo(m, sedes=[m.a.pk, m.b.pk]), format="json").data["id"]
    assert admin.patch(f"{URL}{combo_id}/", {"descripcion": "Nueva"}, format="json").status_code == 200
    assert _activas(Combo.objects.get(pk=combo_id)) == {m.a.pk, m.b.pk}


def test_operador_no_puede_cambiar_las_sedes(m):
    operador = _http("op@correo.com", "operador", m.a)
    combo_id = operador.post(URL, _cuerpo(m), format="json").data["id"]
    r = operador.patch(f"{URL}{combo_id}/", {"sedes": [m.a.pk, m.b.pk]}, format="json")
    assert r.status_code == 400
    assert _activas(Combo.objects.get(pk=combo_id)) == {m.a.pk}


def test_operador_no_edita_un_combo_que_esta_en_varias_sedes(m):
    admin = _http("admin@correo.com", "administrador")
    combo_id = admin.post(URL, _cuerpo(m, sedes=[m.a.pk, m.b.pk]), format="json").data["id"]
    operador = _http("op@correo.com", "operador", m.a)
    r = operador.patch(f"{URL}{combo_id}/", {"descripcion": "x"}, format="json")
    assert r.status_code == 400