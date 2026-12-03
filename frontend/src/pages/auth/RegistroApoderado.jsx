import { useState } from 'react';
import './AccesoInstitucional.css';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  UserRoundPlus,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Eye,
  EyeOff,
  Circle,
  Check
} from 'lucide-react';

const API = 'http://localhost:3000/api/usuarios/registro-apoderado';

const INICIAL = {
  nombres: '',
  apellidos: '',
  numero_documento: '',
  telefono: '',
  correo: '',
  password: '',
  confirmar_password: ''
};

// Mismos requisitos que valida el backend al crear la cuenta.
const REQUISITOS_CLAVE = [
  { texto: '12 caracteres como mínimo', cumple: clave => clave.length >= 12 },
  { texto: 'Una letra mayúscula', cumple: clave => /\p{Lu}/u.test(clave) },
  { texto: 'Una letra minúscula', cumple: clave => /\p{Ll}/u.test(clave) },
  { texto: 'Un número', cumple: clave => /[0-9]/.test(clave) },
  { texto: 'Un símbolo especial', cumple: clave => /[^\p{L}\p{N}\s]/u.test(clave) }
];

const claveSegura = clave =>
  REQUISITOS_CLAVE.every(regla => regla.cumple(clave)) &&
  new TextEncoder().encode(clave).length <= 72;

// Validaciones funcionales: las mismas reglas se aplican también en la API.
const NOMBRE_VALIDO = /^\p{L}+(?:[ '\u2019-]\p{L}+)*$/u;
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalizarNombre = valor => valor.trim().replace(/\s+/g, ' ');

function validarDatos(datos) {
  const errores = {};
  const nombres = normalizarNombre(datos.nombres);
  const apellidos = normalizarNombre(datos.apellidos);
  const correo = datos.correo.trim().toLowerCase();

  if (nombres.length < 2 || nombres.length > 150 || !NOMBRE_VALIDO.test(nombres)) {
    errores.nombres = 'Ingresa tus nombres reales. Solo letras, espacios, apóstrofes o guiones.';
  }
  if (apellidos.length < 2 || apellidos.length > 150 || !NOMBRE_VALIDO.test(apellidos)) {
    errores.apellidos = 'Ingresa tus apellidos. No se permiten números ni símbolos.';
  }
  if (!/^\d{8}$/.test(datos.numero_documento)) {
    errores.numero_documento = 'El DNI debe contener exactamente 8 dígitos.';
  }
  if (!/^9\d{8}$/.test(datos.telefono)) {
    errores.telefono = 'Ingresa un celular peruano de 9 dígitos que empiece con 9.';
  }
  if (!CORREO_VALIDO.test(correo) || correo.length > 254) {
    errores.correo = 'Ingresa un correo válido, por ejemplo nombre@correo.com.';
  }
  if (new TextEncoder().encode(datos.password).length > 72) {
    errores.password = 'La contraseña es demasiado larga. Elige una más corta.';
  } else if (!claveSegura(datos.password)) {
    errores.password = 'Cumple los requisitos de seguridad indicados debajo.';
  }
  if (!datos.confirmar_password || datos.confirmar_password !== datos.password) {
    errores.confirmar_password = 'Las dos contraseñas deben coincidir.';
  }
  return errores;
}

const estilos = {
  campo: {
    width: '100%',
    padding: '13px 14px',
    border: '1px solid #d5ddeb',
    borderRadius: 10,
    fontSize: 14,
    boxSizing: 'border-box',
    background: '#fff',
    color: '#14243d'
  },
  etiqueta: {
    display: 'block',
    fontSize: 13,
    fontWeight: 700,
    marginBottom: 7,
    color: '#243855'
  }
};

function Campo({
  titulo, nombre, valor, cambiar, salir, error,
  tipo = 'text', deshabilitado = false, ...props
}) {
  const id = `registro-${nombre}`;
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} style={estilos.etiqueta}>{titulo}</label>
      <input
        id={id}
        name={nombre}
        type={tipo}
        value={valor}
        onChange={cambiar}
        onBlur={salir}
        className="registro-senior-input"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        disabled={deshabilitado}
        required
        style={{ ...estilos.campo, borderColor: error ? '#c0392b' : '#d5ddeb' }}
        {...props}
      />
      {error && <p id={errorId} className="registro-senior-error">{error}</p>}
    </div>
  );
}

function CampoClave({
  titulo, nombre, valor, cambiar, salir, error,
  visible, alCambiarVisibilidad, deshabilitado = false, ...props
}) {
  const id = `registro-${nombre}`;
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} style={estilos.etiqueta}>{titulo}</label>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          name={nombre}
          type={visible ? 'text' : 'password'}
          value={valor}
          onChange={cambiar}
          onBlur={salir}
          autoComplete="new-password"
          minLength={12}
          maxLength={72}
          disabled={deshabilitado}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="registro-senior-input"
          required
          style={{ ...estilos.campo, paddingRight: 55,
            borderColor: error ? '#c0392b' : '#d5ddeb' }}
          {...props}
        />
        <button
          type="button"
          onClick={alCambiarVisibilidad}
          disabled={deshabilitado}
          aria-label={visible ? `Ocultar ${titulo.toLowerCase()}` : `Mostrar ${titulo.toLowerCase()}`}
          aria-pressed={visible}
          title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          style={{
            position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)',
            width: 40, height: 40, border: 0, borderRadius: 8,
            background: 'transparent', color: '#52647e', display: 'flex',
            alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
          }}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {error && <p id={errorId} className="registro-senior-error">{error}</p>}
    </div>
  );
}

export default function RegistroApoderado() {
  const [formulario, setFormulario] = useState(INICIAL);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [tocados, setTocados] = useState({});
  const [intentoEnviar, setIntentoEnviar] = useState(false);

  const cambiar = (e) => {
    const { name, value } = e.target;
    const valor = name === 'numero_documento'
      ? value.replace(/\D/g, '').slice(0, 8)
      : name === 'telefono'
        ? value.replace(/\D/g, '').slice(0, 9)
        : value;

    setFormulario(anterior => ({
      ...anterior,
      [name]: valor
    }));
    if (error) setError('');
  };

  const salir = (e) => {
    const { name } = e.target;
    setTocados(previo => ({ ...previo, [name]: true }));
    if (name === 'nombres' || name === 'apellidos') {
      setFormulario(previo => ({ ...previo, [name]: normalizarNombre(previo[name]) }));
    }
    if (name === 'correo') {
      setFormulario(previo => ({ ...previo, correo: previo.correo.trim().toLowerCase() }));
    }
  };

  const erroresCampos = validarDatos(formulario);
  const mensajeCampo = nombre =>
    (intentoEnviar || tocados[nombre]) ? erroresCampos[nombre] : undefined;

  const requisitosCumplidos = formulario.password
    ? REQUISITOS_CLAVE.filter(regla => regla.cumple(formulario.password)).length
    : 0;

  const registrar = async (e) => {
    e.preventDefault();
    if (cargando || registrado) return;
    setError('');
    setIntentoEnviar(true);

    const datosNormalizados = {
      ...formulario,
      nombres: normalizarNombre(formulario.nombres),
      apellidos: normalizarNombre(formulario.apellidos),
      correo: formulario.correo.trim().toLowerCase()
    };
    const errores = validarDatos(datosNormalizados);
    const primerCampo = Object.keys(errores)[0];
    if (primerCampo) {
      document.getElementsByName(primerCampo)[0]?.focus();
      return;
    }

    setCargando(true);

    try {
      const respuesta = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nombres: datosNormalizados.nombres,
          apellidos: datosNormalizados.apellidos,
          numero_documento: datosNormalizados.numero_documento,
          telefono: datosNormalizados.telefono,
          correo: datosNormalizados.correo,
          password: formulario.password,
          confirmar_password: formulario.confirmar_password
        })
      });

      const datos = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        throw new Error(
          datos.error ||
          `No se pudo registrar la cuenta (HTTP ${respuesta.status}).`
        );
      }

      if (!datos.usuario?.id_usuario) {
        throw new Error(
          'No se pudo confirmar el registro de la cuenta.'
        );
      }

      setRegistrado(true);
      setFormulario(INICIAL);
      setMostrarPassword(false);
      setMostrarConfirmacion(false);

    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'No se pudo conectar con el servidor.'
          : err.message
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="slg-access slg-access-register" style={{
      minHeight: '100vh',
      background: '#f2f5fa',
      fontFamily: 'Segoe UI, Arial, sans-serif',
      padding: '28px 16px',
      boxSizing: 'border-box'
    }}>
      <style>{`
        .registro-senior-input { transition: border-color .18s ease, box-shadow .18s ease; }
        .registro-senior-input:focus { outline: none; border-color: #2563eb !important;
          box-shadow: 0 0 0 3px rgba(37,99,235,.14); }
        .registro-senior-input[aria-invalid="true"] { border-color: #c0392b !important; }
        .registro-senior-input[aria-invalid="true"]:focus { box-shadow: 0 0 0 3px rgba(192,57,43,.12); }
        .registro-senior-input:disabled { background: #f1f5f9; cursor: not-allowed; }
        .registro-senior-error { margin: 6px 0 0; font-size: 12px;
          color: #b42318; font-weight: 600; line-height: 1.5; }
        @media (max-width: 600px) {
          .registro-senior-form-body { padding: 22px 18px !important; }
          .registro-senior-header { padding: 26px 20px !important; }
        }
      `}</style>
      <div className="slg-access-wrap" style={{
        maxWidth: 650,
        margin: '0 auto'
      }}>
        <Link
          className="slg-access-back"
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            color: '#334d70',
            textDecoration: 'none',
            fontWeight: 600,
            marginBottom: 20,
            fontSize: 14
          }}
        >
          <ArrowLeft size={17} />
          Volver a la página principal
        </Link>

        <div className="slg-access-card" style={{
          borderRadius: 18,
          overflow: 'hidden',
          background: '#fff',
          border: '1px solid #e0e7f0',
          boxShadow: '0 20px 55px rgba(15,35,65,.08)'
        }}>
          <header className="registro-senior-header slg-access-card-header" style={{
            background: 'linear-gradient(110deg, #10213e, #24456b)',
            padding: '32px',
            color: '#fff'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 22
            }}>
              <GraduationCap size={30} color="#e7bc78" />
              <div>
                <strong style={{ fontSize: 17 }}>
                  I.E. San Luis Gonzaga
                </strong>
                <div style={{
                  fontSize: 12,
                  color: '#d2ddeb'
                }}>
                  Portal de matrícula escolar
                </div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: '#e7bc78',
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: 1
            }}>
              <UserRoundPlus size={18} />
              ACCESO DE APODERADOS
            </div>

            <h1 style={{
              margin: '12px 0 8px',
              fontSize: 29
            }}>
              Crear cuenta
            </h1>

            <p style={{
              margin: 0,
              lineHeight: 1.7,
              color: '#d7e2ef',
              fontSize: 14
            }}>
              Registra tus datos para presentar solicitudes
              de matrícula y consultar su estado.
            </p>
          </header>

          <div className="registro-senior-form-body slg-access-form-body" style={{ padding: '30px' }}>
            {registrado ? (
              <div style={{
                textAlign: 'center',
                padding: '28px 8px'
              }}>
                <CheckCircle2
                  size={58}
                  color="#059669"
                  style={{ marginBottom: 16 }}
                />

                <h2 style={{ color: '#10213e' }}>
                  Cuenta creada correctamente
                </h2>

                <p style={{
                  color: '#64748b',
                  lineHeight: 1.7
                }}>
                  Ya puedes iniciar sesión con tu correo
                  y contraseña para acceder al panel
                  de apoderados.
                </p>

                <Link
                  to="/login"
                  style={{
                    display: 'inline-block',
                    background: '#18365b',
                    color: '#fff',
                    padding: '14px 24px',
                    borderRadius: 9,
                    textDecoration: 'none',
                    fontWeight: 700,
                    marginTop: 15
                  }}
                >
                  Iniciar sesión
                </Link>
              </div>
            ) : (
              <form onSubmit={registrar} noValidate>
                <h2 style={{
                  fontSize: 18,
                  color: '#14243d',
                  margin: '0 0 8px'
                }}>
                  Información personal
                </h2>

                <p style={{
                  color: '#64748b',
                  fontSize: 13,
                  lineHeight: 1.6,
                  margin: '0 0 24px'
                }}>
                  Completa tus datos como aparecen
                  en tu documento de identidad.
                </p>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 20
                }}>
                  <Campo
                    titulo="Nombres *"
                    nombre="nombres"
                    valor={formulario.nombres}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('nombres')}
                    deshabilitado={cargando}
                    placeholder="Ej. María José"
                    autoComplete="given-name"
                    maxLength={150}
                  />

                  <Campo
                    titulo="Apellidos *"
                    nombre="apellidos"
                    valor={formulario.apellidos}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('apellidos')}
                    deshabilitado={cargando}
                    placeholder="Ej. Pérez Ramírez"
                    autoComplete="family-name"
                    maxLength={150}
                  />

                  <Campo
                    titulo="Número de DNI *"
                    nombre="numero_documento"
                    valor={formulario.numero_documento}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('numero_documento')}
                    deshabilitado={cargando}
                    placeholder="8 dígitos"
                    inputMode="numeric"
                    maxLength={8}
                    pattern="[0-9]{8}"
                  />

                  <Campo
                    titulo="Número de celular *"
                    nombre="telefono"
                    valor={formulario.telefono}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('telefono')}
                    deshabilitado={cargando}
                    placeholder="9 dígitos, empieza con 9"
                    tipo="tel"
                    autoComplete="tel"
                    maxLength={9}
                    pattern="9[0-9]{8}"
                  />
                </div>

                <div style={{ marginTop: 20 }}>
                  <Campo
                    titulo="Correo electrónico *"
                    nombre="correo"
                    valor={formulario.correo}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('correo')}
                    deshabilitado={cargando}
                    placeholder="nombre@correo.com"
                    tipo="email"
                    autoComplete="email"
                    maxLength={150}
                  />
                </div>

                <h2 style={{
                  fontSize: 18,
                  color: '#14243d',
                  margin: '30px 0 18px'
                }}>
                  Seguridad de la cuenta
                </h2>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 20
                }}>
                  <CampoClave
                    titulo="Contraseña *"
                    nombre="password"
                    valor={formulario.password}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('password')}
                    deshabilitado={cargando}
                    visible={mostrarPassword}
                    alCambiarVisibilidad={() => setMostrarPassword(valor => !valor)}
                  />
                  <CampoClave
                    titulo="Confirmar contraseña *"
                    nombre="confirmar_password"
                    valor={formulario.confirmar_password}
                    cambiar={cambiar}
                    salir={salir}
                    error={mensajeCampo('confirmar_password')}
                    deshabilitado={cargando}
                    visible={mostrarConfirmacion}
                    alCambiarVisibilidad={() => setMostrarConfirmacion(valor => !valor)}
                  />
                </div>

                <div className="slg-access-password-rules" style={{
                  marginTop: 18,
                  padding: 18,
                  borderRadius: 12,
                  background: '#f5f8fc',
                  border: '1px solid #e0e7f0'
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    marginBottom: 12
                  }}>
                    <strong style={{ color: '#14243d', fontSize: 14 }}>
                      Requisitos de la contraseña
                    </strong>
                    <span aria-live="polite" style={{
                      color: formulario.password && claveSegura(formulario.password)
                        ? '#047857'
                        : '#64748b',
                      fontSize: 12,
                      fontWeight: 600
                    }}>
                      {formulario.password && claveSegura(formulario.password)
                        ? 'Requisitos completos'
                        : `${requisitosCumplidos} de ${REQUISITOS_CLAVE.length} requisitos`}
                    </span>
                  </div>

                  <div style={{
                    height: 6, background: '#dfe7f2', borderRadius: 10,
                    overflow: 'hidden', marginBottom: 15
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${(requisitosCumplidos / REQUISITOS_CLAVE.length) * 100}%`,
                      background: claveSegura(formulario.password)
                        ? '#059669'
                        : '#3764b9',
                      transition: 'width .2s ease'
                    }} />
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: 10
                  }}>
                    {REQUISITOS_CLAVE.map(regla => {
                      const cumple = Boolean(formulario.password) && regla.cumple(formulario.password);
                      return (
                        <div key={regla.texto} style={{
                          display: 'flex', alignItems: 'center', gap: 8,
                          color: cumple ? '#047857' : '#64748b',
                          fontSize: 12
                        }}>
                          {cumple ? <Check size={16} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
                          <span>{regla.texto}</span>
                        </div>
                      );
                    })}
                  </div>

                  {formulario.confirmar_password && (
                    <p role="status" style={{
                      margin: '14px 0 0', fontSize: 12, fontWeight: 600,
                      color: formulario.password === formulario.confirmar_password
                        ? '#047857' : '#b91c1c'
                    }}>
                      {formulario.password === formulario.confirmar_password
                        ? 'Las contraseñas coinciden.'
                        : 'Las contraseñas todavía no coinciden.'}
                    </p>
                  )}
                </div>

                {error && (
                  <div role="alert" style={{
                    marginTop: 20,
                    padding: 14,
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 9,
                    color: '#991b1b',
                    fontSize: 13
                  }}>
                    {error}
                  </div>
                )}

                <button
                  className="slg-access-submit"
                  type="submit"
                  disabled={cargando}
                  style={{
                    width: '100%',
                    background: '#18365b',
                    color: '#fff',
                    border: 0,
                    borderRadius: 10,
                    padding: 15,
                    fontSize: 15,
                    fontWeight: 700,
                    cursor: cargando ? 'wait' : 'pointer',
                    marginTop: 26
                  }}
                >
                  {cargando
                    ? 'Registrando cuenta...'
                    : 'Crear mi cuenta'}
                </button>

                <p style={{
                  textAlign: 'center',
                  color: '#64748b',
                  fontSize: 13,
                  marginTop: 22
                }}>
                  ¿Ya tienes cuenta?{' '}
                  <Link
                    to="/login"
                    style={{
                      color: '#1d4ed8',
                      fontWeight: 700
                    }}
                  >
                    Iniciar sesión
                  </Link>
                </p>

                <div className="slg-access-notice" style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  background: '#f5f8fc',
                  borderRadius: 9,
                  padding: 14,
                  color: '#52647e',
                  fontSize: 12,
                  lineHeight: 1.6,
                  marginTop: 18
                }}>
                  <ShieldCheck
                    size={20}
                    style={{ flexShrink: 0 }}
                  />
                  Crear una cuenta no confirma una matrícula
                  ni verifica automáticamente el parentesco.
                  Los expedientes serán evaluados por la institución.
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
