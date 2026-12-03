import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck
} from 'lucide-react';
import './AccesoInstitucional.css';

const API_LOGIN = 'http://localhost:3000/api/usuarios/login';

const RUTAS = {
  Administrador: '/admin',
  Secretaria: '/secretaria',
  Apoderado: '/mi-matricula'
};

export default function PantallaLogin({ setAutorizado }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const manejarLogin = async (e) => {
    e.preventDefault();

    if (cargando) return;

    setError('');

    const correo = email.trim().toLowerCase();

    if (!correo || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    setCargando(true);

    try {
      const respuesta = await fetch(API_LOGIN, {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: correo,
          password
        })
      });

      const datos = await respuesta
        .json()
        .catch(() => null);

      if (!respuesta.ok) {
        throw new Error(
          datos?.error || 'No se pudo iniciar sesión.'
        );
      }

      const usuario = datos?.usuario;
      const token = datos?.token;

      if (
        !token ||
        !usuario?.id_usuario ||
        !RUTAS[usuario.rol]
      ) {
        throw new Error(
          'El servidor devolvió una sesión inválida.'
        );
      }

      // GUARDAR SESIÓN SOLO EN ESTA PESTAÑA

      sessionStorage.setItem('authToken', token);

      sessionStorage.setItem(
        'userAuth',
        JSON.stringify(usuario)
      );

      localStorage.removeItem('userAuth');

      setAutorizado(true);

      // REDIRIGIR SEGÚN ROL

      navigate(RUTAS[usuario.rol], {
        replace: true
      });

    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'No se pudo conectar con el servidor. Verifica que el backend esté funcionando.'
          : err.message || 'No se pudo iniciar sesión.'
      );
    } finally {
      setCargando(false);
    }
  };

  const campo = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '13px 14px',
    border: '1px solid #d9e3f0',
    borderRadius: 10,
    outlineColor: '#2563eb',
    background: '#fbfcff',
    color: '#10294b',
    fontSize: 14
  };

  const etiqueta = {
    display: 'block',
    marginBottom: 8,
    color: '#223d60',
    fontSize: 13,
    fontWeight: 700
  };

  return (
    <main
      className="slg-access slg-access-login"
      style={{
        minHeight: '100vh',
        background:
          'linear-gradient(140deg, #09172d 0%, #112c50 60%, #1c4871 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        boxSizing: 'border-box',
        fontFamily: 'Segoe UI, Arial, sans-serif'
      }}
    >
      <section
        className="slg-access-login-card"
        style={{
          width: '100%',
          maxWidth: 430,
          background: '#ffffff',
          borderRadius: 20,
          padding: '34px 32px',
          boxSizing: 'border-box',
          boxShadow: '0 24px 75px rgba(0,0,0,.22)'
        }}
      >
        <div
          className="slg-access-login-emblem"
          style={{
            width: 65,
            height: 65,
            margin: '0 auto 18px',
            display: 'grid',
            placeItems: 'center',
            background: '#102d51',
            border: '1px solid #c69b4a',
            color: '#eec16c',
            borderRadius: 16
          }}
        >
          <GraduationCap size={33} />
        </div>

        <p
          className="slg-access-login-kicker"
          style={{
            textAlign: 'center',
            color: '#b07b2b',
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 1.6,
            margin: '0 0 9px'
          }}
        >
          ACCESO INSTITUCIONAL
        </p>

        <h1
          className="slg-access-login-title"
          style={{
            textAlign: 'center',
            color: '#10294b',
            fontSize: 25,
            lineHeight: 1.25,
            margin: 0
          }}
        >
          I.E. San Luis Gonzaga
        </h1>

        <p
          className="slg-access-login-subtitle"
          style={{
            textAlign: 'center',
            color: '#7588a3',
            fontSize: 13,
            margin: '10px 0 28px'
          }}
        >
          Sistema Integrado de Matrículas
        </p>

        {error && (
          <div
            role="alert"
            style={{
              background: '#fff0f0',
              color: '#a52635',
              padding: '12px 14px',
              border: '1px solid #ffd2d2',
              borderRadius: 10,
              fontSize: 13,
              marginBottom: 19,
              lineHeight: 1.5
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={manejarLogin} className="slg-access-login-form">
          <div style={{ marginBottom: 19 }}>
            <label
              htmlFor="login-correo"
              style={etiqueta}
            >
              Correo electrónico
            </label>

            <input
              id="login-correo"
              className="slg-access-input"
              type="email"
              autoComplete="username"
              placeholder="usuario@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={cargando}
              style={campo}
              required
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label
              htmlFor="login-clave"
              style={etiqueta}
            >
              Contraseña
            </label>

            <div style={{ position: 'relative' }}>
              <input
                id="login-clave"
                className="slg-access-input"
                type={mostrarPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={cargando}
                style={{
                  ...campo,
                  paddingRight: 48
                }}
                required
              />

              <button
                type="button"
                aria-label={
                  mostrarPassword
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                onClick={() =>
                  setMostrarPassword(!mostrarPassword)
                }
                disabled={cargando}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  color: '#7086a3',
                  cursor: 'pointer',
                  padding: 5
                }}
              >
                {mostrarPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>
          </div>

          {/* RECUPERACIÓN DE CONTRASEÑA */}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginBottom: 22
            }}
          >
            <button
              className="slg-access-forgot"
              type="button"
              onClick={() =>
                navigate('/recuperar-password')
              }
              disabled={cargando}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '4px 0',
                color: '#174fc5',
                fontSize: 13,
                fontWeight: 700,
                cursor: cargando
                  ? 'not-allowed'
                  : 'pointer',
                textDecoration: 'none'
              }}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          {/* BOTÓN DE INICIO DE SESIÓN */}

          <button
            className="slg-access-submit"
            type="submit"
            disabled={cargando}
            style={{
              width: '100%',
              padding: '14px 18px',
              borderRadius: 10,
              border: 'none',
              background: cargando
                ? '#8da5c6'
                : '#174fc5',
              color: '#fff',
              fontSize: 14,
              fontWeight: 800,
              cursor: cargando
                ? 'not-allowed'
                : 'pointer',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 9
            }}
          >
            <LogIn size={18} />
            {cargando
              ? 'Verificando credenciales...'
              : 'Ingresar al sistema'}
          </button>
        </form>

        <div
          className="slg-access-login-foot"
          style={{
            display: 'flex',
            gap: 9,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 25,
            paddingTop: 20,
            borderTop: '1px solid #e8eef6',
            color: '#7b8da7',
            fontSize: 12,
            textAlign: 'center'
          }}
        >
          <ShieldCheck
            size={16}
            color="#11845b"
          />
          Acceso exclusivo para usuarios autorizados
        </div>
      </section>
    </main>
  );
}
