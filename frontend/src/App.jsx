
import { useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import PortalPublico from './pages/public/PortalPublico';
import PantallaLogin from './pages/auth/PantallaLogin';
import RegistroApoderado from './pages/auth/RegistroApoderado';
import RecuperarAcceso from './pages/auth/RecuperarAcceso';
import DashboardAdmin from './pages/admin/DashboardAdmin';
import PanelApoderado from './pages/public/PanelApoderado';

// Rutas oficiales según el rol

const RUTAS_POR_ROL = {
  Administrador: '/admin',
  Secretaria: '/secretaria',
  Apoderado: '/mi-matricula'
};

// Recuperar la sesión actual

function recuperarUsuario() {
  try {
    const token = sessionStorage.getItem('authToken');
    const guardado = sessionStorage.getItem('userAuth');

    if (!token || !guardado) {
      return null;
    }

    const usuario = JSON.parse(guardado);

    if (
      !usuario ||
      !Number.isSafeInteger(Number(usuario.id_usuario)) ||
      Number(usuario.id_usuario) <= 0 ||
      !Object.prototype.hasOwnProperty.call(
        RUTAS_POR_ROL,
        usuario.rol
      )
    ) {
      return null;
    }

    return usuario;

  } catch (error) {
    console.error(
      'No se pudo recuperar la sesión:',
      error
    );

    return null;
  }
}

// Proteger las vistas según el rol

function RutaProtegida({
  usuario,
  rolPermitido,
  children
}) {
  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (usuario.rol !== rolPermitido) {
    return (
      <Navigate
        to={RUTAS_POR_ROL[usuario.rol] || '/login'}
        replace
      />
    );
  }

  return children;
}

// Aplicación principal

export default function App() {
  const [usuario, setUsuario] = useState(recuperarUsuario);

  const setAutorizado = (autorizado) => {
    if (!autorizado) {
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('userAuth');

      // Compatibilidad con sesiones antiguas
      localStorage.removeItem('userAuth');

      setUsuario(null);
      return;
    }

    setUsuario(recuperarUsuario());
  };

  const destinoUsuario = usuario
    ? RUTAS_POR_ROL[usuario.rol]
    : null;

  return (
    <BrowserRouter>
      <Routes>

        {/* LANDING INSTITUCIONAL */}

        <Route
          path="/"
          element={<PortalPublico />}
        />

        {/* REGISTRO PÚBLICO DE APODERADOS */}

        <Route
          path="/registro"
          element={
            usuario ? (
              <Navigate
                to={destinoUsuario}
                replace
              />
            ) : (
              <RegistroApoderado />
            )
          }
        />

        {/* INICIO DE SESIÓN */}

        <Route
          path="/login"
          element={
            usuario ? (
              <Navigate
                to={destinoUsuario}
                replace
              />
            ) : (
              <PantallaLogin
                setAutorizado={setAutorizado}
              />
            )
          }
        />

        {/* SOLICITAR RECUPERACIÓN DE CONTRASEÑA */}

        <Route
          path="/recuperar-password"
          element={
            <RecuperarAcceso modo="solicitar" />
          }
        />

        {/* RESTABLECER CONTRASEÑA DESDE EL CORREO */}

        <Route
          path="/restablecer-password"
          element={
            <RecuperarAcceso modo="restablecer" />
          }
        />

        {/* PANEL DEL ADMINISTRADOR */}

        <Route
          path="/admin"
          element={
            <RutaProtegida
              usuario={usuario}
              rolPermitido="Administrador"
            >
              <DashboardAdmin
                setAutorizado={setAutorizado}
                modoSecretaria={false}
              />
            </RutaProtegida>
          }
        />

        {/* PANEL DE SECRETARÍA */}

        <Route
          path="/secretaria"
          element={
            <RutaProtegida
              usuario={usuario}
              rolPermitido="Secretaria"
            >
              <DashboardAdmin
                setAutorizado={setAutorizado}
                modoSecretaria={true}
              />
            </RutaProtegida>
          }
        />

        {/* PANEL DEL APODERADO */}

        <Route
          path="/mi-matricula"
          element={
            <RutaProtegida
              usuario={usuario}
              rolPermitido="Apoderado"
            >
              <PanelApoderado
                setAutorizado={setAutorizado}
              />
            </RutaProtegida>
          }
        />

        {/* RUTAS DESCONOCIDAS */}

        <Route
          path="*"
          element={
            <Navigate
              to={destinoUsuario || '/'}
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}
