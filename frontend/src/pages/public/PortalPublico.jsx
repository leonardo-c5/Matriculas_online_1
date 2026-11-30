import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowLeft, Check, CheckCircle2, ShieldCheck, GraduationCap,
  BookOpen, UsersRound, FileText, LockKeyhole, CalendarDays, Info,
  AlertCircle, LoaderCircle, ChevronRight, ClipboardCheck, Headphones,
  MapPin, BadgeCheck, UserRound, Mail, Phone, Fingerprint,
  FileCheck2, School, Shield, ChevronDown, LogIn, UserPlus
} from 'lucide-react';
import './PortalPublico.css';

const INITIAL = {
  primer_nombre: '', segundo_nombre: '', apellido_paterno: '', apellido_materno: '',
  tipo_documento: 'DNI', numero_documento: '', fecha_nacimiento: '', grado: '1° Sec',
  apo_nombres: '', apo_apellidos: '', apo_dni: '', apo_telefono: '', apo_correo: ''
};

const TIPOS = [
  { value: 'nuevo_ingreso', label: 'Nuevo ingreso', desc: 'Primera vez en el colegio', icon: GraduationCap },
  { value: 'continuidad', label: 'Continuidad', desc: 'Ya estudia en San Luis Gonzaga', icon: BookOpen },
  { value: 'traslado', label: 'Traslado', desc: 'Se cambia desde otra institución', icon: ArrowRight }
];

const GRADOS = ['1° Sec', '2° Sec', '3° Sec', '4° Sec', '5° Sec'];
const API_BASE = 'http://localhost:3000/api/matriculas';
const API = `${API_BASE}/enviar`;

const DESTINOS_POR_ROL = {
  Administrador: '/admin',
  Secretaria: '/secretaria',
  Apoderado: '/mi-matricula'
};

const NOMBRE_VALIDO = /^[\p{L}][\p{L}\s'-]*$/u;

function obtenerCuenta() {
  try {
    const token = sessionStorage.getItem('authToken');
    const usuario = JSON.parse(sessionStorage.getItem('userAuth') || 'null');

    return token && usuario?.id_usuario && DESTINOS_POR_ROL[usuario.rol]
      ? usuario
      : null;
  } catch {
    return null;
  }
}

function hoyLocal() {
  const hoy = new Date();
  return [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'), String(hoy.getDate()).padStart(2, '0')].join('-');
}

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  if (Number.isNaN(fecha.getTime())) return false;
  return fecha.toISOString().slice(0, 10) === valor && valor <= hoyLocal();
}

function Campo({ formData, onValueChange, label, name, required = false, type = 'text', placeholder = '', icon: Icon, ...rest }) {
  return (
    <label className="slg-field">
      <span className="slg-field-label">{label} {required && <b aria-hidden="true">*</b>}</span>
      <span className="slg-input-wrap">
        {Icon && <Icon size={18} aria-hidden="true" className="slg-field-icon" />}
        <input
          name={name} type={type} value={formData[name]}
          onChange={onValueChange} placeholder={placeholder} required={required}
          className={Icon ? 'slg-input slg-with-icon' : 'slg-input'}
          {...rest}
        />
      </span>
    </label>
  );
}


export default function PortalPublico() {
  const [cuenta] = useState(obtenerCuenta);
  const destinoCuenta = cuenta ? DESTINOS_POR_ROL[cuenta.rol] : '/login';
  const destinoSolicitud = cuenta ? destinoCuenta : '/registro';

  return (
    <div className="slg-site slg-portal-home">
      <div className="slg-home-utility">
        <div className="slg-container slg-home-utility-inner">
          <span>Institución Educativa Emblemática · Ica, Perú</span>
          <span><ShieldCheck size={13} aria-hidden="true"/> Matrícula escolar</span>
        </div>
      </div>

      <header className="slg-home-header">
        <div className="slg-container slg-home-header-inner">
          <Link to="/" className="slg-home-brand" aria-label="Ir al inicio del portal">
            <span className="slg-home-brand-mark" aria-hidden="true">
              <Shield size={41} strokeWidth={1.5}/><b>SLG</b>
            </span>
            <span className="slg-home-brand-name">
              <strong>I.E. San Luis Gonzaga de Ica</strong>
              <small>Institución Educativa Emblemática</small>
            </span>
          </Link>

          <nav className="slg-home-nav" aria-label="Información del portal">
            <a href="#inicio">Inicio</a>
            <a href="#proceso">Proceso</a>
            <a href="#modalidades">Modalidades</a>
            <a href="#informacion">Información</a>
          </nav>

          <div className="slg-home-header-access">
            {cuenta ? (
              <Link to={destinoCuenta} className="slg-home-access-primary">
                <UserRound size={17} aria-hidden="true"/> Mi panel
              </Link>
            ) : (
              <>
                <Link className="slg-home-access-outline" to="/login">
                  <LogIn size={16} aria-hidden="true"/> Iniciar sesión
                </Link>
                <Link to="/registro" className="slg-home-access-primary">
                  <UserPlus size={16} aria-hidden="true"/> Registrarse
                </Link>
              </>
            )}
            <details className="slg-home-mobile-menu" onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
            }}>
              <summary aria-label="Abrir menú de acceso"><UserRound size={20}/><ChevronDown size={14}/></summary>
              <div className="slg-home-mobile-dropdown">
                {cuenta ? (
                  <Link to={destinoCuenta}><UserRound size={16}/> Mi panel</Link>
                ) : (
                  <>
                    <Link to="/login"><LogIn size={16}/> Iniciar sesión</Link>
                    <Link to="/registro"><UserPlus size={16}/> Registrarse</Link>
                  </>
                )}
                <a href="#proceso">Proceso de matrícula</a>
                <a href="#modalidades">Modalidades</a>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main>
        <section className="slg-home-hero" id="inicio" aria-labelledby="slg-home-heading">
          <div className="slg-container slg-home-hero-inner">
            <div className="slg-home-hero-content">
              <div className="slg-home-eyebrow"><span/> GESTIÓN ESCOLAR DIGITAL</div>
              <h1 id="slg-home-heading">Una nueva forma de <span>iniciar tu matrícula.</span></h1>
              <p>
                Conoce cómo presentar una solicitud de matrícula, revisa las modalidades disponibles
                y realiza el seguimiento de tu expediente desde tu cuenta de apoderado.
              </p>
              <div className="slg-home-hero-ctas">
                <Link to={destinoSolicitud} className="slg-home-main-cta">
                  <ClipboardCheck size={19} aria-hidden="true"/>
                  {cuenta ? 'Ir a mi panel' : 'Solicitar matrícula'}
                  <ArrowRight size={18} aria-hidden="true"/>
                </Link>
                <a className="slg-home-quiet-cta" href="#proceso">
                  ¿Cómo funciona? <ChevronRight size={18} aria-hidden="true"/>
                </a>
              </div>
              <div className="slg-home-hero-points">
                <span><CheckCircle2 size={16}/> Registro organizado</span>
                <span><ShieldCheck size={16}/> Acceso personal</span>
                <span><FileCheck2 size={16}/> Seguimiento del trámite</span>
              </div>
            </div>
            <div className="slg-home-hero-card" aria-label="Portal institucional de educación secundaria">
              <span className="slg-home-hero-card-icon" aria-hidden="true"><GraduationCap size={31}/></span>
              <span className="slg-home-hero-card-label">PORTAL INSTITUCIONAL</span>
              <strong>Educación secundaria</strong>
              <p>Un espacio digital para presentar solicitudes y consultar su estado desde tu cuenta.</p>
              <div className="slg-home-hero-card-location"><MapPin size={16} aria-hidden="true"/> Ica · Perú</div>
            </div>
          </div>
        </section>

        <section className="slg-home-section slg-home-process" id="proceso" aria-labelledby="slg-home-process-title">
          <div className="slg-container">
            <div className="slg-home-section-heading">
              <span>PROCESO DIGITAL</span>
              <h2 id="slg-home-process-title">¿Cómo funciona?</h2>
              <p>Un proceso claro para presentar tu solicitud y consultar su resultado.</p>
            </div>
            <div className="slg-home-steps">
              <article className="slg-home-step">
                <div className="slg-home-step-icon"><UserRound size={26}/></div>
                <div><span className="slg-home-step-number">PASO 01</span><h3>Crea tu cuenta o ingresa</h3><p>Regístrate como apoderado con tu correo y contraseña, o inicia sesión si ya tienes una cuenta.</p></div>
              </article>
              <article className="slg-home-step">
                <div className="slg-home-step-icon"><ClipboardCheck size={26}/></div>
                <div><span className="slg-home-step-number">PASO 02</span><h3>Presenta tu solicitud</h3><p>Completa los datos del estudiante y envía la solicitud. Podrás adjuntar documentos desde tu panel personal.</p></div>
              </article>
              <article className="slg-home-step">
                <div className="slg-home-step-icon"><BadgeCheck size={26}/></div>
                <div><span className="slg-home-step-number">PASO 03</span><h3>Consulta el estado</h3><p>Revisa el avance del expediente y atiende posibles observaciones.</p></div>
              </article>
            </div>
          </div>
        </section>

        <section className="slg-home-section slg-home-modalities" id="modalidades" aria-labelledby="slg-home-modalities-title">
          <div className="slg-container">
            <div className="slg-home-section-heading">
              <span>TIPOS DE TRÁMITE</span>
              <h2 id="slg-home-modalities-title">Modalidades de matrícula</h2>
              <p>Identifica cuál corresponde a la situación del estudiante.</p>
            </div>
            <div className="slg-home-modality-grid">
              <article className="slg-home-modality">
                <div className="slg-home-modality-icon"><GraduationCap size={27}/></div>
                <h3>Nuevo ingreso</h3>
                <p>Para estudiantes que solicitan ingresar por primera vez a la institución.</p>
                <small>Ejemplo: ingreso a 1.º de secundaria.</small>
              </article>
              <article className="slg-home-modality">
                <div className="slg-home-modality-icon"><ArrowRight size={27}/></div>
                <h3>Traslado</h3>
                <p>Para estudiantes que provienen de otra institución educativa.</p>
                <small>Ejemplo: cambio de colegio durante secundaria.</small>
              </article>
              <article className="slg-home-modality">
                <div className="slg-home-modality-icon"><BookOpen size={27}/></div>
                <h3>Continuidad</h3>
                <p>Para estudiantes que ya pertenecen al colegio y continúan sus estudios.</p>
                <small>Ejemplo: continuar al siguiente grado escolar.</small>
              </article>
            </div>
          </div>
        </section>

        <section className="slg-home-section slg-home-information" id="informacion" aria-labelledby="slg-home-info-title">
          <div className="slg-container">
            <div className="slg-home-section-heading">
              <span>ORIENTACIÓN INSTITUCIONAL</span>
              <h2 id="slg-home-info-title">Antes de comenzar</h2>
              <p>Ten presente estas consideraciones durante el proceso.</p>
            </div>
            <div className="slg-home-information-grid">
              <article className="slg-home-information-card">
                <div className="slg-home-information-icon"><FileText size={23}/></div>
                <div><h3>Documentos y requisitos</h3><p>La institución comunicará los documentos requeridos según la modalidad. El personal autorizado revisará cada expediente.</p></div>
              </article>
              <article className="slg-home-information-card">
                <div className="slg-home-information-icon"><Info size={23}/></div>
                <div><h3>Condiciones del proceso</h3><p>Las fechas y las vacantes se informarán cuando sean confirmadas. Presentar una solicitud no garantiza su aprobación.</p></div>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="slg-home-footer">
        <div className="slg-container slg-home-footer-inner">
          <span className="slg-home-footer-brand"><ShieldCheck size={19}/> I.E. Emblemática San Luis Gonzaga · Ica, Perú</span>
          <small>Portal de matrícula escolar</small>
          <Link to={cuenta ? destinoCuenta : '/login'}><LockKeyhole size={15}/> Acceso de apoderados</Link>
        </div>
      </footer>
    </div>
  );
}

export function FormularioMatricula({ onEnviada }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(INITIAL);
  const [tipoMatricula, setTipoMatricula] = useState('nuevo_ingreso');
  const [paso, setPaso] = useState(1);
  const [terminosAceptados, setTerminosAceptados] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');
  const [confirmacion, setConfirmacion] = useState(null);
  const [cuentaApoderado] = useState(() => {
    const actual = obtenerCuenta();
    return actual?.rol === 'Apoderado' ? actual : null;
  });
  const [perfilApoderado, setPerfilApoderado] = useState(null);
  const [cargandoPerfil, setCargandoPerfil] = useState(Boolean(cuentaApoderado));
  const [errorPerfil, setErrorPerfil] = useState('');
  const [revisionPerfil, setRevisionPerfil] = useState(0);

  useEffect(() => {
    if (!cuentaApoderado) return;
    const token = sessionStorage.getItem('authToken');
    if (!token) return;

    const controller = new AbortController();
    const cargarPerfil = async () => {
      setCargandoPerfil(true);
      setErrorPerfil('');
      setPerfilApoderado(null);
      try {
        const respuesta = await fetch(`${API_BASE}/perfil`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        });
        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
          throw new Error(datos.error || (respuesta.status === 401
            ? 'Tu sesión venció. Vuelve a iniciar sesión.'
            : 'No se pudo consultar tu cuenta de apoderado.'));
        }
        const perfil = datos?.perfil || datos?.apoderado || datos;
        if (!perfil?.id_apoderado) {
          throw new Error('Tu cuenta todavía no tiene un perfil de apoderado vinculado.');
        }
        if (!controller.signal.aborted) {
          setPerfilApoderado(perfil);
          setFormData((prev) => ({
            ...prev,
            apo_nombres: perfil.nombres || '',
            apo_apellidos: perfil.apellidos || '',
            apo_dni: String(perfil.numero_documento || ''),
            apo_telefono: String(perfil.telefono || ''),
            apo_correo: perfil.correo || ''
          }));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorPerfil(error.message || 'No se pudo consultar tu perfil.');
        }
      } finally {
        if (!controller.signal.aborted) setCargandoPerfil(false);
      }
    };
    cargarPerfil();
    return () => controller.abort();
  }, [cuentaApoderado, revisionPerfil]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let limpio = value;
    if (['primer_nombre', 'segundo_nombre', 'apellido_paterno', 'apellido_materno'].includes(name)) {
      limpio = value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]/g, '');
    }
    if (name === 'numero_documento') limpio = value.replace(/\D/g, '').slice(0, 8);
    setFormData((prev) => ({ ...prev, [name]: limpio }));
    if (mensajeError) setMensajeError('');
  };

  const validarPaso = (actual) => {
    if (actual === 1) {
      for (const [etiqueta, campo] of [
        ['primer nombre', formData.primer_nombre],
        ['apellido paterno', formData.apellido_paterno],
        ['apellido materno', formData.apellido_materno]
      ]) {
        if (campo.trim().length < 2 || !NOMBRE_VALIDO.test(campo.trim())) {
          return `Revisa el ${etiqueta} del estudiante: utiliza al menos dos letras.`;
        }
      }
      if (formData.segundo_nombre && !NOMBRE_VALIDO.test(formData.segundo_nombre.trim())) {
        return 'El segundo nombre contiene caracteres no válidos.';
      }
      if (!/^\d{8}$/.test(formData.numero_documento)) {
        return 'El DNI del estudiante debe tener exactamente 8 dígitos.';
      }
      if (!fechaValida(formData.fecha_nacimiento)) {
        return 'Ingresa una fecha de nacimiento válida y no futura.';
      }
      if (!GRADOS.includes(formData.grado) || !TIPOS.some((t) => t.value === tipoMatricula)) {
        return 'Selecciona un grado y una modalidad de matrícula válidos.';
      }
    }
    if (actual === 2) {
      if (cargandoPerfil) return 'Estamos verificando tu cuenta de apoderado.';
      if (errorPerfil || !perfilApoderado) return 'No se pudo verificar tu perfil. Actualízalo antes de continuar.';
      if (!formData.apo_nombres.trim() || !formData.apo_apellidos.trim()) {
        return 'Tu cuenta no tiene nombres y apellidos completos. Consulta con Secretaría.';
      }
      if (!/^\d{8}$/.test(formData.apo_dni)) {
        return 'Tu cuenta no tiene un DNI de 8 dígitos. Consulta con Secretaría.';
      }
      if (!/^9\d{8}$/.test(formData.apo_telefono)) {
        return 'Tu cuenta no tiene un celular válido. Consulta con Secretaría.';
      }
      if (formData.apo_correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.apo_correo)) {
        return 'El correo de tu cuenta es inválido. Consulta con Secretaría.';
      }
      if (formData.apo_dni !== String(perfilApoderado.numero_documento)) {
        return 'La identidad del apoderado no coincide con la cuenta autenticada.';
      }
    }
    return '';
  };

  const siguiente = () => {
    if (!cuentaApoderado) {
      setMensajeError('Inicia sesión como apoderado o crea una cuenta desde la página principal.');
      return;
    }
    const error = validarPaso(paso);
    if (error) { setMensajeError(error); return; }
    setMensajeError('');
    setPaso((actual) => Math.min(actual + 1, 3));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const anterior = () => {
    setMensajeError('');
    setPaso((actual) => Math.max(actual - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (paso !== 3 || enviando) return;
    setMensajeError('');

    const error = validarPaso(1) || validarPaso(2);
    if (error) {
      setMensajeError(error);
      return;
    }
    if (!terminosAceptados) {
      setMensajeError('Debes aceptar la declaración antes de continuar.');
      return;
    }

    let usuario;
    try {
      usuario = JSON.parse(sessionStorage.getItem('userAuth') || 'null');
    } catch {
      usuario = null;
    }
    const token = sessionStorage.getItem('authToken');
    if (!token || usuario?.rol !== 'Apoderado' || !perfilApoderado) {
      setMensajeError('Debes iniciar sesión y tener un perfil de apoderado vinculado para enviar solicitudes.');
      return;
    }

    // Comprobar que el DNI visible corresponda al apoderado vinculado a la sesión.
    if (
      perfilApoderado?.numero_documento &&
      formData.apo_dni !== String(perfilApoderado.numero_documento)
    ) {
      setMensajeError('El DNI del apoderado debe coincidir con el de tu cuenta registrada.');
      return;
    }

    setEnviando(true);
    try {
      // Solo enviamos datos del estudiante: el servidor obtiene id_apoderado desde JWT.
      const cuerpo = {
        primer_nombre: formData.primer_nombre.trim(),
        segundo_nombre: formData.segundo_nombre.trim(),
        apellido_paterno: formData.apellido_paterno.trim(),
        apellido_materno: formData.apellido_materno.trim(),
        numero_documento: formData.numero_documento.trim(),
        fecha_nacimiento: formData.fecha_nacimiento,
        grado: formData.grado,
        tipo_matricula: tipoMatricula
      };

      const respuesta = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(cuerpo)
      });
      const datos = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        throw new Error(
          datos.error || datos.mensaje ||
          (respuesta.status === 401
            ? 'Tu sesión venció. Vuelve a iniciar sesión.'
            : `No se pudo enviar la solicitud (HTTP ${respuesta.status}).`)
        );
      }

      const idSolicitud = datos.solicitud?.id_solicitud ?? datos.id_solicitud;
      if (!idSolicitud) {
        throw new Error('No se confirmó el número de solicitud. Revisa Mis solicitudes antes de intentar nuevamente.');
      }

      setConfirmacion({
        id: idSolicitud,
        nombre: formData.primer_nombre.trim()
      });
      // Conservar los datos de contacto, pero limpiar los del estudiante enviado.
      setFormData((prev) => ({
        ...INITIAL,
        apo_nombres: prev.apo_nombres,
        apo_apellidos: prev.apo_apellidos,
        apo_dni: prev.apo_dni,
        apo_telefono: prev.apo_telefono,
        apo_correo: prev.apo_correo
      }));
      setTipoMatricula('nuevo_ingreso');
      setTerminosAceptados(false);
      setPaso(1);
    } catch (err) {
      setMensajeError(err.message || 'No se pudo enviar la solicitud.');
    } finally {
      setEnviando(false);
    }
  };


  return (
    <div className="slg-site slg-formulario-interno" style={{ minHeight: 'auto', background: 'transparent' }}>
        <section id="registro" className="slg-main-area" style={{ margin: 0, padding: 0, background: 'transparent' }}>
          <div className="slg-container slg-content-grid" style={{ margin: '0 auto', transform: 'none', maxWidth: '100%' }}>
            <aside className="slg-aside">
              <div className="slg-aside-card">
                <div className="slg-aside-heading"><span className="slg-mini-icon"><ClipboardCheck size={20}/></span><div><h2>Tu solicitud</h2><p>Completa los tres pasos</p></div></div>
                <div className="slg-step-list">
                  {[
                    { id: 1, title: 'Datos del estudiante', desc: 'Identidad y grado solicitado' },
                    { id: 2, title: 'Datos del apoderado', desc: 'Confirmación de identidad' },
                    { id: 3, title: 'Revisión y envío', desc: 'Confirma antes de registrar' }
                  ].map((s) => (
                    <div key={s.id} className={`slg-step ${paso === s.id ? 'is-active' : ''} ${paso > s.id ? 'is-done' : ''}`}>
                      <div className="slg-step-index">{paso > s.id ? <Check size={16}/> : String(s.id).padStart(2,'0')}</div>
                      <div><strong>{s.title}</strong><small>{s.desc}</small></div>
                    </div>
                  ))}
                </div>
                <div className="slg-aside-bottom"><Info size={18}/><p>Este portal recibe solicitudes pendientes de revisión. La matrícula oficial requiere aprobación institucional.</p></div>
              </div>
              <div className="slg-assist-card"><Headphones size={20}/><div><strong>¿Tienes alguna duda?</strong><p>Consulta los requisitos con la Secretaría de la institución.</p></div></div>
            </aside>

            <div className="slg-form-card">
              <div className="slg-form-top"><div><span className="slg-form-overline">SOLICITUD DE MATRÍCULA</span><h2>{paso === 1 ? 'Información del estudiante' : paso === 2 ? 'Información del apoderado' : 'Revisa tu información'}</h2><p>{paso === 1 ? 'Ingresa los datos tal como figuran en sus documentos.' : paso === 2 ? 'Confirma los datos asociados a tu cuenta.' : 'Verifica los datos antes de enviar la solicitud.'}</p></div><span className="slg-step-badge">PASO {paso} DE 3</span></div>
              <div className="slg-progress"><div style={{width:`${paso / 3 * 100}%`}}/></div>
              <div className="slg-form-body">
                {!cuentaApoderado && (
                  <div className="slg-information-note" role="status">
                    <LockKeyhole size={21}/>
                    <div>
                      <strong>Inicia sesión como apoderado antes de solicitar una matrícula.</strong>
                      <p>El expediente se vinculará automáticamente a tu cuenta. <Link to="/login">Iniciar sesión</Link> · <Link to="/registro">Crear cuenta</Link></p>
                    </div>
                  </div>
                )}
                {cuentaApoderado && (
                  <div className="slg-information-note" role="status">
                    <ShieldCheck size={21}/>
                    <div>
                      <strong>{cargandoPerfil ? 'Verificando tu cuenta...' : perfilApoderado ? 'Cuenta de apoderado vinculada' : 'No se pudo verificar tu cuenta'}</strong>
                      <p>{errorPerfil || (perfilApoderado
                        ? `Solicitud vinculada a ${cuentaApoderado.nombres || 'tu cuenta'}.`
                        : 'Estamos consultando tus datos registrados.')}</p>
                      {errorPerfil && (
                        <button type="button" onClick={() => setRevisionPerfil((n) => n + 1)}>
                          Reintentar consulta
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {mensajeError && <div role="alert" aria-live="assertive" className="slg-error"><AlertCircle size={19}/><span>{mensajeError}</span></div>}
                <form onSubmit={handleSubmit} noValidate>
                  {paso === 1 && <>
                    <div className="slg-section-heading"><div className="slg-section-icon"><UserRound size={19}/></div><div><h3>Datos personales</h3><p>Información del postulante a educación secundaria</p></div></div>
                    <div className="slg-fields-grid">
                      <Campo formData={formData} onValueChange={handleChange} label="Primer nombre" name="primer_nombre" required placeholder="Ej. José" maxLength={80} />
                      <Campo formData={formData} onValueChange={handleChange} label="Segundo nombre" name="segundo_nombre" placeholder="Opcional" maxLength={80} />
                      <Campo formData={formData} onValueChange={handleChange} label="Apellido paterno" name="apellido_paterno" required placeholder="Ej. Ramírez" maxLength={80} />
                      <Campo formData={formData} onValueChange={handleChange} label="Apellido materno" name="apellido_materno" required placeholder="Ej. Torres" maxLength={80} />
                      <Campo formData={formData} onValueChange={handleChange} label="Número de DNI" name="numero_documento" required icon={Fingerprint} placeholder="8 dígitos" inputMode="numeric" maxLength={8}/>
                      <Campo formData={formData} onValueChange={handleChange} label="Fecha de nacimiento" name="fecha_nacimiento" required icon={CalendarDays} type="date" max={hoyLocal()}/>
                    </div>
                    <div className="slg-section-divider"/>
                    <div className="slg-section-heading"><div className="slg-section-icon"><School size={19}/></div><div><h3>Información académica</h3><p>Selecciona el tipo de registro y el grado</p></div></div>
                    <div className="slg-type-cards" role="group" aria-label="Tipo de matrícula">
                      {TIPOS.map(({value,label,desc,icon:Icon})=><button key={value} type="button" aria-pressed={tipoMatricula===value} className={`slg-type-card ${tipoMatricula===value ? 'selected' : ''}`} onClick={()=>setTipoMatricula(value)}><Icon size={19}/><strong>{label}</strong><small>{desc}</small><span className="slg-type-radio">{tipoMatricula===value && <Check size={12}/>}</span></button>)}
                    </div>
                    <p className="slg-field-note"><Info size={14}/> El tipo elegido se registrará en tu solicitud y será evaluado por el personal.</p>
                    <label className="slg-field slg-grade"><span className="slg-field-label">Grado solicitado <b>*</b></span><select className="slg-input" name="grado" value={formData.grado} onChange={handleChange}>{GRADOS.map((g,i)=><option value={g} key={g}>{i+1}° de secundaria</option>)}</select></label>
                  </>}

                  {paso === 2 && <>
                    <div className="slg-section-heading"><div className="slg-section-icon"><UsersRound size={19}/></div><div><h3>Datos de tu cuenta</h3><p>Datos registrados del apoderado responsable</p></div></div>
                    <div className="slg-fields-grid">
                      <Campo formData={formData} onValueChange={handleChange} label="Nombres completos" name="apo_nombres" required placeholder="Ej. María Elena" readOnly />
                      <Campo formData={formData} onValueChange={handleChange} label="Apellidos completos" name="apo_apellidos" required placeholder="Ej. Flores Mendoza" readOnly />
                      <Campo formData={formData} onValueChange={handleChange} label="DNI del apoderado" name="apo_dni" required icon={Fingerprint} placeholder="8 dígitos" inputMode="numeric" maxLength={8} readOnly />
                      <Campo formData={formData} onValueChange={handleChange} label="Número de celular" name="apo_telefono" required icon={Phone} placeholder="9XXXXXXXX" inputMode="numeric" maxLength={9} readOnly />
                      <div className="slg-grid-full"><Campo formData={formData} onValueChange={handleChange} label="Correo electrónico" name="apo_correo" type="email" icon={Mail} placeholder="nombre@correo.com (opcional)" readOnly /></div>
                    </div>
                    <div className="slg-information-note"><ShieldCheck size={21}/><div><strong>Información protegida</strong><p>Estos datos proceden de tu cuenta y no se editan aquí. Si necesitas corregirlos, solicita la actualización a Secretaría.</p></div></div>
                  </>}

                  {paso === 3 && <>
                    <div className="slg-review-heading"><div className="slg-review-mark"><FileCheck2 size={27}/></div><div><h3>Todo listo para revisar</h3><p>Comprueba que la información ingresada sea correcta.</p></div></div>
                    <div className="slg-review-grid">
                      <div className="slg-review-box"><div className="slg-review-box-title"><UserRound size={16}/> Estudiante <button type="button" onClick={()=>setPaso(1)}>Editar</button></div><strong>{[formData.primer_nombre,formData.segundo_nombre,formData.apellido_paterno,formData.apellido_materno].filter(Boolean).join(' ')}</strong><small>DNI: {formData.numero_documento}</small><small>{GRADOS.indexOf(formData.grado)+1}° de secundaria</small></div>
                      <div className="slg-review-box"><div className="slg-review-box-title"><UsersRound size={16}/> Apoderado <button type="button" onClick={()=>setPaso(2)}>Editar</button></div><strong>{formData.apo_nombres} {formData.apo_apellidos}</strong><small>DNI: {formData.apo_dni}</small><small>Celular: {formData.apo_telefono}</small></div>
                    </div>
                    <div className="slg-status-note"><Info size={19}/><p><strong>Ten presente:</strong> al enviar se crea un expediente de solicitud en estado pendiente. El envío no garantiza una vacante ni constituye una matrícula aprobada.</p></div>
                    <label className="slg-consent"><input type="checkbox" checked={terminosAceptados} onChange={(e)=>setTerminosAceptados(e.target.checked)} /><span><strong>Declaración y tratamiento de información.</strong> Declaro que los datos proporcionados son correctos y autorizo su uso para evaluar esta solicitud de matrícula. Comprendo que la institución revisará la documentación y verificará el vínculo familiar antes de resolver el trámite.</span></label>
                  </>}

                  <div className="slg-form-actions">
                    {paso > 1 ? <button className="slg-btn-back" type="button" onClick={anterior}><ArrowLeft size={17}/> Volver</button> : <div className="slg-required-note">* Campos obligatorios</div>}
                    {paso < 3 ? <button className="slg-btn-next" type="button" onClick={siguiente}>Continuar <ArrowRight size={18}/></button> : <button className="slg-btn-next" type="submit" disabled={enviando || !terminosAceptados || !perfilApoderado || cargandoPerfil}>{enviando ? <><LoaderCircle className="slg-spin" size={18}/> Enviando...</> : <><CheckCircle2 size={18}/> Enviar solicitud de matrícula</>}</button>}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      {confirmacion && <div className="slg-modal-backdrop" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="slg-ok-title" className="slg-modal"><div className="slg-modal-icon"><CheckCircle2 size={36}/></div><span className="slg-modal-eyebrow">SOLICITUD RECIBIDA</span><h2 id="slg-ok-title">Solicitud enviada correctamente</h2><p>Se registró la solicitud de <strong>{confirmacion.nombre}</strong> para revisión.</p><div className="slg-modal-code"><span>Número de solicitud</span><strong>#{String(confirmacion.id).padStart(5,'0')}</strong></div><div className="slg-modal-notice"><Info size={16}/><span>El expediente está pendiente de revisión. No se ha asignado una vacante.</span></div><button type="button" autoFocus onClick={()=>{ setConfirmacion(null); if (onEnviada) onEnviada(); else navigate('/mi-matricula'); }}>Ver mis solicitudes <ChevronRight size={17}/></button></section></div>}
    </div>
  );
}