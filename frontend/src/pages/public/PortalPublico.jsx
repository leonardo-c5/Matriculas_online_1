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
  // El portal es informativo: el trámite real se realiza en el panel del apoderado.
  const [cuenta] = useState(obtenerCuenta);
  const destinoCuenta = cuenta ? DESTINOS_POR_ROL[cuenta.rol] : '/login';
  const destinoMatricula = cuenta ? destinoCuenta : '/registro';

  return (
    <div className="slg-site slg-portal-home slg-v3-home">
      <header className="slg-v3-header">
        <div className="slg-container slg-v3-header-inner">
          <Link to="/" className="slg-v3-brand" aria-label="Inicio, San Luis Gonzaga de Ica">
            <span className="slg-v3-shield" aria-hidden="true"><Shield size={44} strokeWidth={1.6}/><b>S.L.G.</b></span>
            <span><small>I.E. Emblemática</small><strong>San Luis Gonzaga</strong><small>de Ica</small></span>
          </Link>

          <nav className="slg-v3-navigation" aria-label="Navegación principal">
            <a href="#inicio" className="is-current">Inicio</a>
            <a href="#institucion">El colegio</a>
            <a href="#proceso">Proceso de matrícula</a>
            <a href="#orientacion">Orientación</a>
            <a href="#institucion">Información</a>
          </nav>

          <div className="slg-v3-access">
            {cuenta ? (
              <Link to={destinoCuenta} className="slg-v3-signup"><UserRound size={17}/> Mi panel</Link>
            ) : (
              <>
                <Link to="/login" className="slg-v3-signin"><LogIn size={17}/> Iniciar sesión</Link>
                <Link to="/registro" className="slg-v3-signup"><UserPlus size={18}/> Registrarse</Link>
              </>
            )}
            <details className="slg-v3-mobile-menu">
              <summary aria-label="Abrir menú de navegación"><ChevronDown size={20}/></summary>
              <div>
                <a href="#institucion">El colegio</a>
                <a href="#proceso">Proceso de matrícula</a>
                <a href="#orientacion">Orientación</a>
                {cuenta ? <Link to={destinoCuenta}>Mi panel</Link> : <>
                  <Link to="/login">Iniciar sesión</Link>
                  <Link to="/registro">Registrarse</Link>
                </>}
              </div>
            </details>
          </div>
        </div>
      </header>

      <main>
        <section id="inicio" className="slg-v3-hero" aria-labelledby="slg-v3-title">
          <div className="slg-v3-hero-building" aria-hidden="true">
            <img src="/colegio-ilustrativo-slg.webp" alt="" loading="eager" decoding="async" />
          </div>
          <div className="slg-v3-hero-sweep" aria-hidden="true" />
          <div className="slg-container slg-v3-hero-inner">
            <div className="slg-v3-hero-copy">
              <span className="slg-v3-eyebrow">PORTAL DE MATRÍCULA ESCOLAR</span>
              <h1 id="slg-v3-title">I.E. Emblemática <span>San Luis Gonzaga de Ica</span></h1>
              <p>Registra tu solicitud de matrícula desde tu cuenta de apoderado, adjunta los documentos correspondientes y consulta el estado de tu trámite.</p>
              <div className="slg-v3-hero-actions">
                <Link to={destinoMatricula} className="slg-v3-btn slg-v3-btn-accent"><ClipboardCheck size={20}/> {cuenta ? 'Ir a mi panel' : 'Iniciar matrícula'} <ArrowRight size={19}/></Link>
                <a href="#proceso" className="slg-v3-btn slg-v3-btn-outline"><Info size={18}/> Conoce el proceso</a>
              </div>
            </div>
          </div>
          <div className="slg-container slg-v3-benefits">
            <div><ShieldCheck size={26}/><span>Registro de solicitudes<br/>con cuenta personal</span></div>
            <div><ClipboardCheck size={26}/><span>Revisión por<br/>Secretaría</span></div>
            <div><FileCheck2 size={26}/><span>Documentos<br/>del expediente</span></div>
            <div><CheckCircle2 size={26}/><span>Seguimiento del<br/>estado del trámite</span></div>
          </div>
          <span className="slg-v3-illustration-note">Imagen ilustrativa del colegio, no fotografía oficial.</span>
        </section>

        <section id="proceso" className="slg-v3-process" aria-labelledby="slg-v3-process-title">
          <div className="slg-container slg-v3-process-inner">
            <div className="slg-v3-process-intro">
              <span className="slg-v3-process-icon"><CalendarDays size={30}/></span>
              <div><h2 id="slg-v3-process-title">Proceso de matrícula <span>en 3 pasos</span></h2><p>Un trámite organizado, desde la cuenta de apoderado.</p></div>
            </div>
            <ol className="slg-v3-steps">
              <li><span className="slg-v3-step-icon"><UserPlus size={26}/></span><div><b>01</b><strong>Registra tu cuenta</strong><p>Crea una cuenta de apoderado o inicia sesión.</p></div></li>
              <li><span className="slg-v3-step-icon"><ClipboardCheck size={26}/></span><div><b>02</b><strong>Presenta la solicitud</strong><p>Completa los datos del estudiante y adjunta documentos.</p></div></li>
              <li><span className="slg-v3-step-icon"><CheckCircle2 size={26}/></span><div><b>03</b><strong>Consulta el estado</strong><p>Revisa la decisión y las observaciones de Secretaría.</p></div></li>
            </ol>
          </div>
        </section>

        <section id="institucion" className="slg-v3-institution" aria-labelledby="slg-v3-school-title">
          <div className="slg-container slg-v3-institution-grid">
            <div className="slg-v3-institution-intro">
              <div className="slg-v3-institution-icon"><School size={33}/></div>
              <h2 id="slg-v3-school-title">Sobre la institución</h2>
              <p>San Luis Gonzaga forma parte de la historia educativa de Ica. Su trayectoria se remonta al siglo XVIII y fue reconocida como institución educativa emblemática en 2010.</p>
              <a href="https://identicole.minedu.gob.pe/colegio/02754380" target="_blank" rel="noopener noreferrer">Consultar ficha del MINEDU <ArrowRight size={17}/></a>
            </div>
            <div className="slg-v3-school-facts">
              <div><CalendarDays size={29}/><span>Trayectoria</span><strong>Siglo XVIII</strong><p>Antecedentes históricos del colegio.</p></div>
              <div><MapPin size={29}/><span>Dirección</span><strong>Av. José Matías Manzanilla 187</strong><p>Ica, Perú.</p></div>
              <div><School size={29}/><span>Gestión educativa</span><strong>UGEL Ica</strong><p>Institución pública.</p></div>
              <div><GraduationCap size={29}/><span>Nivel educativo</span><strong>Secundaria</strong><p>1.º a 5.º grado.</p></div>
              <div><UsersRound size={29}/><span>Turnos</span><strong>Mañana y tarde</strong><p>Educación secundaria de varones.</p></div>
            </div>
          </div>
        </section>

        <section id="orientacion" className="slg-v3-guidance" aria-labelledby="slg-v3-guidance-title">
          <div className="slg-container slg-v3-guidance-inner">
            <div><span>ORIENTACIÓN PARA APODERADOS</span><h2 id="slg-v3-guidance-title">¿Necesitas información antes de comenzar?</h2><p>Los requisitos y la asignación de vacantes deben ser revisados por el personal autorizado.</p></div>
            <div className="slg-v3-guidance-actions">
              <a href="#proceso" className="slg-v3-btn slg-v3-btn-outline"><BookOpen size={19}/> Ver los pasos</a>
              <Link to={destinoMatricula} className="slg-v3-btn slg-v3-btn-accent"><UserPlus size={19}/> {cuenta ? 'Mi panel' : 'Crear cuenta'} <ArrowRight size={18}/></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="slg-v3-footer">
        <div className="slg-container slg-v3-footer-grid">
          <div className="slg-v3-footer-school"><div className="slg-v3-footer-shield"><Shield size={33}/><b>SLG</b></div><div><strong>I.E. Emblemática<br/>San Luis Gonzaga de Ica</strong><p>Portal de registro y seguimiento de solicitudes.</p></div></div>
          <div className="slg-v3-footer-details"><strong>Ubicación</strong><span><MapPin size={17}/> Av. José Matías Manzanilla 187, Ica</span><span><School size={17}/> UGEL Ica · Secundaria</span></div>
          <div className="slg-v3-footer-links"><strong>Accesos</strong><Link to="/login">Iniciar sesión</Link><Link to="/registro">Registro de apoderado</Link><a href="#proceso">Proceso de matrícula</a></div>
          <div className="slg-v3-footer-links"><strong>Fuentes institucionales</strong><a href="https://identicole.minedu.gob.pe/colegio/02754380" target="_blank" rel="noopener noreferrer">Ficha MINEDU <ArrowRight size={14}/></a><a href="https://museo-escuelaperuana.pucp.edu.pe/historias/colegio-san-luis-gonzaga/" target="_blank" rel="noopener noreferrer">Historia del colegio <ArrowRight size={14}/></a></div>
        </div>
        <div className="slg-container slg-v3-footer-bottom"><span>San Luis Gonzaga de Ica · Portal de matrícula</span><span>Presentar una solicitud no significa que haya sido aprobada.</span></div>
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