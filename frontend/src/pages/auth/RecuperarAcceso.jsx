import { useState } from 'react';
import './AccesoInstitucional.css';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck
} from 'lucide-react';

const API = 'http://localhost:3000/api/usuarios';

const estiloCampo = {
  width: '100%',
  padding: '13px 14px',
  border: '1px solid #cbd5e1',
  borderRadius: 10,
  fontSize: 15,
  boxSizing: 'border-box',
  background: '#fff',
  color: '#172b4d'
};

const estiloEtiqueta = {
  display: 'block',
  fontSize: 14,
  fontWeight: 600,
  marginBottom: 8
};

export default function RecuperarAcceso({
  modo = 'solicitar'
}) {
  const [params] = useSearchParams();

  const esRestablecer = modo === 'restablecer';
  const token = params.get('token') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const enviarFormulario = async (e) => {
    e.preventDefault();

    if (cargando) return;

    setError('');
    setMensaje('');

    if (esRestablecer) {
      if (!/^[a-f0-9]{64}$/.test(token)) {
        setError(
          'El enlace no es válido. Solicita uno nuevo.'
        );
        return;
      }

      const claveValida =
        password.length >= 12 &&
        new TextEncoder().encode(password).length <= 72 &&
        /\p{Lu}/u.test(password) &&
        /\p{Ll}/u.test(password) &&
        /[0-9]/.test(password) &&
        /[^\p{L}\p{N}\s]/u.test(password);

      if (!claveValida) {
        setError(
          'Usa al menos 12 caracteres, mayúscula, minúscula, número y símbolo.'
        );
        return;
      }

      if (password !== confirmar) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    }

    setCargando(true);

    try {
      const endpoint = esRestablecer
        ? 'restablecer-password'
        : 'recuperar-password';

      const contenido = esRestablecer
        ? {
            token,
            password,
            confirmar_password: confirmar
          }
        : {
            email: email.trim().toLowerCase()
          };

      const respuesta = await fetch(
        `${API}/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(contenido)
        }
      );

      const datos = await respuesta
        .json()
        .catch(() => ({}));

      if (!respuesta.ok) {
        throw new Error(
          datos.error || 'No se pudo completar la operación.'
        );
      }

      setMensaje(
        datos.mensaje || 'Solicitud procesada correctamente.'
      );

      setPassword('');
      setConfirmar('');

    } catch (err) {
      setError(
        err.message || 'No se pudo conectar con el servidor.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <main
      className="slg-access slg-access-recover"
      style={{
        minHeight: '100vh',
        background: '#f2f5fa',
        padding: '50px 16px',
        color: '#172b4d'
      }}
    >
      <div
        className="slg-access-wrap"
        style={{
          maxWidth: 480,
          margin: '0 auto'
        }}
      >
        <Link
          className="slg-access-back"
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            color: '#244b86',
            textDecoration: 'none',
            fontWeight: 600,
            marginBottom: 22
          }}
        >
          <ArrowLeft size={18} />
          Volver al inicio de sesión
        </Link>

        <section
          className="slg-access-card"
          style={{
            background: '#fff',
            borderRadius: 18,
            overflow: 'hidden',
            border: '1px solid #dce3ed',
            boxShadow: '0 12px 32px rgba(15,35,65,.08)'
          }}
        >
          <header
            className="slg-access-card-header"
            style={{
              padding: '30px',
              background:
                'linear-gradient(135deg, #10223f, #24446b)',
              color: '#fff'
            }}
          >
            {esRestablecer ? (
              <KeyRound size={30} color="#e8c47c" />
            ) : (
              <Mail size={30} color="#e8c47c" />
            )}

            <h1
              style={{
                fontSize: 25,
                margin: '16px 0 10px'
              }}
            >
              {esRestablecer
                ? 'Nueva contraseña'
                : 'Recuperar contraseña'}
            </h1>

            <p
              style={{
                color: '#d9e2ee',
                fontSize: 14,
                lineHeight: 1.6,
                margin: 0
              }}
            >
              {esRestablecer
                ? 'Establece una contraseña segura para volver a ingresar al sistema.'
                : 'Ingresa el correo registrado en tu cuenta para recibir un enlace de recuperación.'}
            </p>
          </header>

          <div className="slg-access-form-body" style={{ padding: 30 }}>
            {mensaje ? (
              <>
                <div
                  role="status"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: 15,
                    borderRadius: 10,
                    background: '#e7f6ed',
                    color: '#17603b',
                    lineHeight: 1.6
                  }}
                >
                  <ShieldCheck size={22} />
                  <span>{mensaje}</span>
                </div>

                <Link
                  className="slg-access-link"
                  to="/login"
                  style={{
                    display: 'inline-block',
                    marginTop: 20,
                    color: '#2456b6',
                    fontWeight: 600
                  }}
                >
                  Ir a iniciar sesión
                </Link>
              </>
            ) : (
              <form onSubmit={enviarFormulario}>
                {esRestablecer ? (
                  <>
                    <label
                      htmlFor="nueva-clave"
                      style={estiloEtiqueta}
                    >
                      Nueva contraseña
                    </label>

                    <div
                      style={{
                        position: 'relative',
                        marginBottom: 12
                      }}
                    >
                      <input
                        id="nueva-clave"
                        type={mostrar ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) =>
                          setPassword(e.target.value)
                        }
                        disabled={cargando}
                        required
                        minLength={12}
                        style={{
                          ...estiloCampo,
                          paddingRight: 50
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => setMostrar(!mostrar)}
                        aria-label={
                          mostrar
                            ? 'Ocultar contraseña'
                            : 'Mostrar contraseña'
                        }
                        style={{
                          position: 'absolute',
                          right: 10,
                          top: 10,
                          padding: 6,
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          color: '#55708f'
                        }}
                      >
                        {mostrar ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>

                    <p
                      style={{
                        fontSize: 12,
                        color: '#64748b',
                        marginBottom: 22
                      }}
                    >
                      Mínimo 12 caracteres. Incluye mayúscula,
                      minúscula, número y símbolo.
                    </p>

                    <label
                      htmlFor="confirmar-clave"
                      style={estiloEtiqueta}
                    >
                      Confirmar contraseña
                    </label>

                    <input
                      id="confirmar-clave"
                      type="password"
                      autoComplete="new-password"
                      value={confirmar}
                      onChange={(e) =>
                        setConfirmar(e.target.value)
                      }
                      disabled={cargando}
                      required
                      minLength={12}
                      style={estiloCampo}
                    />
                  </>
                ) : (
                  <>
                    <label
                      htmlFor="correo-recuperacion"
                      style={estiloEtiqueta}
                    >
                      Correo electrónico
                    </label>

                    <input
                      id="correo-recuperacion"
                      type="email"
                      placeholder="correo@ejemplo.com"
                      autoComplete="email"
                      maxLength={254}
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      disabled={cargando}
                      required
                      style={estiloCampo}
                    />
                  </>
                )}

                {error && (
                  <p
                    role="alert"
                    style={{
                      marginTop: 18,
                      padding: 12,
                      background: '#fef2f2',
                      color: '#991b1b',
                      borderRadius: 8,
                      fontSize: 14
                    }}
                  >
                    {error}
                  </p>
                )}

                {esRestablecer && !token && (
                  <p
                    style={{
                      color: '#991b1b',
                      fontSize: 14
                    }}
                  >
                    El enlace no contiene un token de recuperación.
                  </p>
                )}

                <button
                  className="slg-access-submit"
                  type="submit"
                  disabled={
                    cargando ||
                    (esRestablecer && !token)
                  }
                  style={{
                    width: '100%',
                    marginTop: 24,
                    padding: '14px 18px',
                    border: 'none',
                    borderRadius: 10,
                    background: '#214f9a',
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: 700,
                    cursor: cargando
                      ? 'wait'
                      : 'pointer',
                    opacity: cargando ? 0.7 : 1
                  }}
                >
                  {cargando
                    ? 'Procesando...'
                    : esRestablecer
                      ? 'Guardar nueva contraseña'
                      : 'Enviar enlace de recuperación'}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
