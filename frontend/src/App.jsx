import { Route, Routes } from 'react-router-dom'
import { ROLES } from './auth/roles.js'
import RutaProtegida from './auth/RutaProtegida.jsx'
import Layout from './components/layout/Layout.jsx'
import Carrito from './pages/cliente/Carrito.jsx'
import CategoriasMenu from './pages/CategoriasMenu.jsx'
import GuiaEstilo from './pages/GuiaEstilo.jsx'
import Inicio from './pages/Inicio.jsx'
import Login from './pages/Login.jsx'
import Registro from './pages/Registro.jsx'
import NoAutorizado from './pages/NoAutorizado.jsx'
import NoEncontrada from './pages/NoEncontrada.jsx'
import RecuperarContrasena from './pages/RecuperarContrasena.jsx'
import RestablecerContrasena from './pages/RestablecerContrasena.jsx'
import Adiciones from './pages/operador/Adiciones.jsx'
import Ingredientes from './pages/operador/Ingredientes.jsx'
import Inventario from './pages/operador/Inventario.jsx'
import MapaEntregas from './pages/operador/MapaEntregas.jsx'
import Productos from './pages/operador/Productos.jsx'
import DetalleEntrega from './pages/repartidor/DetalleEntrega.jsx'
import HistorialEntregas from './pages/repartidor/HistorialEntregas.jsx'
import MisEntregas from './pages/repartidor/MisEntregas.jsx'
import Direcciones from './pages/cliente/Direcciones.jsx'
import Menu from './pages/cliente/Menu.jsx'
import MisPedidos from './pages/cliente/MisPedidos.jsx'
import Perfil from './pages/cliente/Perfil.jsx'
import SeguimientoPedido from './pages/cliente/SeguimientoPedido.jsx'
import Clientes from './pages/admin/Clientes.jsx'
import Cuentas from './pages/admin/Cuentas.jsx'
import HistorialPedidos from './pages/admin/HistorialPedidos.jsx'
import NotificacionesSede from './pages/admin/NotificacionesSede.jsx'
import PanelIndicadores from './pages/admin/PanelIndicadores.jsx'
import PedidosDelDia from './pages/admin/PedidosDelDia.jsx'
import Reportes from './pages/admin/Reportes.jsx'
import CrearPedidoOperador from './pages/operador/CrearPedidoOperador.jsx'
import PedidosEnCurso from './pages/operador/PedidosEnCurso.jsx'
import Despacho from './pages/operador/Despacho.jsx'
import PedidosEntrantes from './pages/operador/PedidosEntrantes.jsx'
import ProductosCocina from './pages/cocina/ProductosCocina.jsx'
import TableroCocina from './pages/cocina/TableroCocina.jsx'
import RegistrarEmpleado from "./pages/admin/RegistrarEmpleado.jsx";
import PersonalDashboard from "./pages/admin/PersonalDashboard.jsx";
import ConfirmarPedido from "./pages/cliente/ConfirmarPedido.jsx";
import ConfiguracionHorarios from "./pages/admin/ConfiguracionHorarios.jsx";
import Sedes from "./pages/admin/Sedes.jsx";
import ZonasCobertura from "./pages/admin/ZonasCobertura.jsx";
import EstadoRepartidores from './pages/operador/EstadoRepartidores.jsx';
import Promociones from './pages/operador/Promociones.jsx'
import Combos from './pages/operador/Combos.jsx'
import EditarEmpleado from './pages/admin/EditarEmpleado.jsx'

// Rutas de la aplicación. Cada grupo protegido solo deja entrar a su rol.
// Al implementar una HU, reemplaza <EnConstruccion> por la página real.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="login" element={<Login />} />
        <Route path="registro" element={<Registro />} />
        <Route path="recuperar-contrasena" element={<RecuperarContrasena />} />
        <Route path="restablecer-contrasena" element={<RestablecerContrasena />} />
        <Route path="guia-estilo" element={<GuiaEstilo />} />
        <Route path="no-autorizado" element={<NoAutorizado />} />

        {/* Menú público: un visitante ve el menú y arma su carrito; para confirmar inicia sesión */}
        <Route element={<RutaProtegida roles={[ROLES.CLIENTE]} permitirInvitado />}>
          <Route path="menu" element={<Menu />} />
          <Route path="carrito" element={<Carrito />} />
        </Route>

        <Route element={<RutaProtegida roles={[ROLES.CLIENTE]} />}>
          <Route path="direcciones" element={<Direcciones />} />
          <Route path="mis-pedidos" element={<MisPedidos />} />
          <Route path="mis-pedidos/:id" element={<SeguimientoPedido />} />
          <Route path="perfil" element={<Perfil />} />
          <Route path="checkout" element={<ConfirmarPedido />} />
        </Route>

        <Route element={<RutaProtegida roles={[ROLES.OPERADOR]} />}>
          <Route path="operador" element={<PedidosEntrantes />} />
          <Route path="operador/crear-pedido" element={<CrearPedidoOperador />} />
          <Route path="operador/en-curso" element={<PedidosEnCurso />} />
          <Route path="operador/mapa" element={<MapaEntregas />} />
          <Route path="operador/menu" element={<CategoriasMenu />} />
          <Route path="operador/productos" element={<Productos />} />
          <Route path="operador/adiciones" element={<Adiciones />} />
          <Route path="operador/ingredientes" element={<Ingredientes />} />
          <Route path="operador/inventario" element={<Inventario />} />
          <Route path="operador/repartidores" element={<Despacho />} />
          <Route path="operador/pedidos-del-dia" element={<PedidosDelDia />} />
          <Route path="operador/repartidores/estado" element={<EstadoRepartidores />} />
          <Route path="operador/promociones" element={<Promociones />} />
          <Route path="operador/combos" element={<Combos />} />
        </Route>

        <Route element={<RutaProtegida roles={[ROLES.COCINA]} />}>
          <Route path="cocina" element={<TableroCocina />} />
          <Route path="cocina/productos" element={<ProductosCocina />} />
        </Route>

        <Route element={<RutaProtegida roles={[ROLES.REPARTIDOR]} />}>
          <Route path="repartidor" element={<MisEntregas />} />
          <Route path="repartidor/historial" element={<HistorialEntregas />} />
          <Route path="repartidor/entregas/:id" element={<DetalleEntrega />} />
        </Route>

        <Route element={<RutaProtegida roles={[ROLES.ADMINISTRADOR]} />}>
          <Route path="admin" element={<PanelIndicadores />} />
          <Route path="admin/pedidos" element={<PedidosDelDia />} />
          <Route path="admin/historial" element={<HistorialPedidos />} />
          <Route path="admin/sedes" element={<Sedes />} />
          <Route path="admin/zonas" element={<ZonasCobertura />} />
          <Route path="admin/notificaciones" element={<NotificacionesSede />} />
          <Route path="admin/reportes" element={<Reportes />} />
          <Route path="admin/horarios" element={<ConfiguracionHorarios />} />
          <Route path="admin/personal" element={<PersonalDashboard />} />
          <Route path="admin/personal/nuevo" element={<RegistrarEmpleado />} />
          <Route path="admin/personal/:id/editar" element={<EditarEmpleado />} />
          <Route path="admin/cuentas" element={<Cuentas />} />
          <Route path="admin/clientes" element={<Clientes />} />
          <Route path="admin/promociones" element={<Promociones />} />
          <Route path="admin/combos" element={<Combos />} />
        </Route>

        <Route path="*" element={<NoEncontrada />} />
      </Route>
    </Routes>
  )
}
