
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FormularioMatricula } from './PortalPublico';
import './PanelApoderado.css';
import {
  GraduationCap,
  ClipboardList,
  FilePlus2,
  LogOut,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  UserRound,
  FileUp,
  Download,
  FileText,
  ShieldCheck,
  Files
} from 'lucide-react';

const API = 'http://localhost:3000/api/matriculas';
const API_DOCUMENTOS = 'http://localhost:3000/api/documentos';
const TAMANO_MAXIMO = 3 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/png'];

const TIPOS_DOCUMENTO = [
  'DNI del estudiante',
  'DNI del apoderado',
  'Partida de nacimiento',
  'Documento que acredita la tutela',
  'Documento que acredita la representación',
  'Documentación académica de traslado',
  'Declaración jurada',
  'Otro documento'
];

const ESTADOS = {
  pendiente: {
    texto: 'Pendiente',
    color: '#a16207',
    fondo: '#fef9c3'
  },
  en_revision: {
    texto: 'En revisión',
    color: '#1d4ed8',
    fondo: '#dbeafe'
  },
  observada: {
    texto: 'Observada',
    color: '#b45309',
    fondo: '#ffedd5'
  },
  aprobada: {
    texto: 'Aprobada',
    color: '#047857',
    fondo: '#d1fae5'
  },
  rechazada: {
    texto: 'Rechazada',
    color: '#b91c1c',
    fondo: '#fee2e2'
  }
};

const inputStyle = {
  width: '100%',
  padding: '12px',
  border: '1px solid #d6dfeb',
  borderRadius: 10,
  boxSizing: 'border-box',
  fontSize: 14,
  background: '#fff',
  color: '#14233c'
};

const labelStyle = {
  display: 'block',
  fontSize: 13,
  fontWeight: 700,
  marginBottom: 7,
  color: '#334155'
};

const botonPrincipal = {
  background: '#1d4ed8',
  border: 'none',
  borderRadius: 10,
  padding: '13px 20px',
  color: '#fff',
  fontWeight: 700,
  cursor: 'pointer'
};

const tarjeta = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 18,
  padding: 24,
  boxShadow: '0 8px 25px rgba(15,23,42,.04)'
};

const nombreEstudiante = (s) => {
  if (s.nombre_alumno) return s.nombre_alumno;
  if (s.nombre_estudiante) return s.nombre_estudiante;

  const nombre = [
    s.primer_nombre,
    s.segundo_nombre,
    s.apellido_paterno,
    s.apellido_materno
  ].filter(Boolean).join(' ');

  return nombre || `Estudiante de solicitud #${s.id_solicitud}`;
};

export default function PanelApoderado({
  setAutorizado
}) {
  const navigate = useNavigate();

  const [perfil, setPerfil] = useState(null);
  const [solicitudes, setSolicitudes] = useState([]);
  const [vista, setVista] = useState('solicitudes');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Gestión documental del apoderado (JWT obligatorio)
  const [documentos, setDocumentos] = useState([]);
  const [cargandoDocumentos, setCargandoDocumentos] = useState(false);
  const [subiendoDocumento, setSubiendoDocumento] = useState(false);
  const [descargandoDocumento, setDescargandoDocumento] = useState(null);
  const [documentoAlumno, setDocumentoAlumno] = useState('');
  const [documentoTipo, setDocumentoTipo] = useState(TIPOS_DOCUMENTO[0]);
  const [documentoArchivo, setDocumentoArchivo] = useState(null);
  const [archivoKey, setArchivoKey] = useState(0);
  const [errorDocumentos, setErrorDocumentos] = useState('');
  const [mensajeDocumentos, setMensajeDocumentos] = useState('');

  const solicitar = async (ruta, opciones = {}) => {
    const token = sessionStorage.getItem('authToken');

    if (!token) {
      throw new Error('Tu sesión no está activa.');
    }

    const respuesta = await fetch(`${API}${ruta}`, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(opciones.headers || {})
      }
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (respuesta.status === 401) {
      setAutorizado(false);
      navigate('/login', { replace: true });
      throw new Error('Tu sesión ha expirado.');
    }

    if (!respuesta.ok) {
      throw new Error(
        datos.error ||
        datos.mensaje ||
        `Error HTTP ${respuesta.status}`
      );
    }

    return datos;
  };

  // No enviar Content-Type al subir FormData: el navegador genera
  // automáticamente el boundary multipart/form-data necesario.
  const solicitarDocumento = async (ruta, opciones = {}) => {
    const token = sessionStorage.getItem('authToken');
    if (!token) {
      setAutorizado(false);
      navigate('/login', { replace: true });
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }

    let respuesta;
    try {
      respuesta = await fetch(`${API_DOCUMENTOS}${ruta}`, {
        ...opciones,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(opciones.headers || {})
        }
      });
    } catch {
      throw new Error('No se pudo conectar al servidor de documentos. Comprueba que el backend esté encendido.');
    }

    if (respuesta.status === 401) {
      setAutorizado(false);
      navigate('/login', { replace: true });
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }

    if (!respuesta.ok) {
      const datos = await respuesta.json().catch(() => ({}));
      throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
    }
    return respuesta;
  };

  const cargarDocumentos = async () => {
    setCargandoDocumentos(true);
    setErrorDocumentos('');
    try {
      const respuesta = await solicitarDocumento('/mios');
      const datos = await respuesta.json();
      setDocumentos(Array.isArray(datos) ? datos : []);
    } catch (err) {
      setErrorDocumentos(err.message);
    } finally {
      setCargandoDocumentos(false);
    }
  };

  // Solo las solicitudes abiertas admiten documentos nuevos.
  // La identidad del estudiante y la propiedad se revalidan en el backend.
  const solicitudesConCarga = solicitudes.filter((s) =>
    ['pendiente', 'en_revision', 'observada'].includes(s.estado) &&
    Number.isInteger(Number(s.id_alumno)) &&
    Number(s.id_alumno) > 0
  );

  const estudiantesDisponibles = Array.from(
    new Map(
      solicitudesConCarga.map((s) => [String(s.id_alumno), s])
    ).values()
  );

  const abrirDocumentos = (idAlumno) => {
    if (idAlumno !== undefined && idAlumno !== null) {
      setDocumentoAlumno(String(idAlumno));
    }
    setVista('documentos');
    setError('');
    setMensajeDocumentos('');
    cargarDocumentos();
  };

  const subirDocumento = async (e) => {
    e.preventDefault();
    setErrorDocumentos('');
    setMensajeDocumentos('');

    if (!estudiantesDisponibles.some((s) => String(s.id_alumno) === String(documentoAlumno))) {
      setErrorDocumentos('Selecciona un estudiante con una solicitud en trámite.');
      return;
    }
    if (!TIPOS_DOCUMENTO.includes(documentoTipo)) {
      setErrorDocumentos('Selecciona un tipo de documento válido.');
      return;
    }
    if (!documentoArchivo) {
      setErrorDocumentos('Selecciona un archivo para adjuntar.');
      return;
    }
    if (!TIPOS_PERMITIDOS.includes(documentoArchivo.type)) {
      setErrorDocumentos('Solo se permiten documentos PDF, JPG o PNG.');
      return;
    }
    if (documentoArchivo.size > TAMANO_MAXIMO || documentoArchivo.size <= 0) {
      setErrorDocumentos('El archivo debe tener un tamaño superior a 0 y no mayor a 3 MB.');
      return;
    }

    const datos = new FormData();
    datos.append('id_alumno', String(documentoAlumno));
    datos.append('tipo_documento', documentoTipo);
    datos.append('archivo', documentoArchivo);

    setSubiendoDocumento(true);
    try {
      const respuesta = await solicitarDocumento('/cargar', {
        method: 'POST',
        body: datos
      });
      const resultado = await respuesta.json();
      setMensajeDocumentos(
        resultado.mensaje || 'Documento enviado. Secretaría revisará el archivo.'
      );
      setDocumentoArchivo(null);
      setArchivoKey((prev) => prev + 1);
      await cargarDocumentos();
    } catch (err) {
      setErrorDocumentos(err.message);
    } finally {
      setSubiendoDocumento(false);
    }
  };

  const descargarArchivo = async (documento) => {
    setErrorDocumentos('');
    setDescargandoDocumento(documento.id_documento);
    try {
      const respuesta = await solicitarDocumento(`/${documento.id_documento}/archivo`);
      const blob = await respuesta.blob();
      const tipo = (respuesta.headers.get('content-type') || '').split(';')[0];
      const extensiones = {
        'application/pdf': 'pdf',
        'image/jpeg': 'jpg',
        'image/png': 'png'
      };
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `documento-${documento.id_documento}.${extensiones[tipo] || 'bin'}`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setErrorDocumentos(err.message);
    } finally {
      setDescargandoDocumento(null);
    }
  };

  const cargarSolicitudes = async () => {
    const datos = await solicitar('/mias');

    const lista = Array.isArray(datos)
      ? datos
      : datos.solicitudes || datos.data || [];

    setSolicitudes(Array.isArray(lista) ? lista : []);
  };

  const cargarDatos = async () => {
    setCargando(true);
    setError('');

    try {
      const [respuestaPerfil, respuestaSolicitudes] =
        await Promise.allSettled([
          solicitar('/perfil'),
          solicitar('/mias')
        ]);

      if (respuestaPerfil.status === 'fulfilled') {
        const datos = respuestaPerfil.value;

        setPerfil(
          datos.apoderado ||
          datos.perfil ||
          datos
        );
      }

      if (respuestaSolicitudes.status === 'fulfilled') {
        const datos = respuestaSolicitudes.value;

        const lista = Array.isArray(datos)
          ? datos
          : datos.solicitudes || datos.data || [];

        setSolicitudes(
          Array.isArray(lista) ? lista : []
        );
      }

      if (
        respuestaPerfil.status === 'rejected' ||
        respuestaSolicitudes.status === 'rejected'
      ) {
        const fallo = [
          respuestaPerfil,
          respuestaSolicitudes
        ].find((r) => r.status === 'rejected');

        setError(
          fallo.reason?.message ||
          'No se pudo cargar toda la información.'
        );
      }

    } catch (err) {
      setError(err.message);

    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    // Mantener la selección solo si el estudiante todavía
    // tiene una solicitud abierta, sin elegir otro apoderado.
    setDocumentoAlumno((anterior) => {
      const actuales = solicitudes.filter((s) =>
        ['pendiente', 'en_revision', 'observada'].includes(s.estado) &&
        Number(s.id_alumno) > 0
      );
      if (actuales.some((s) => String(s.id_alumno) === anterior)) {
        return anterior;
      }
      return actuales.length ? String(actuales[0].id_alumno) : '';
    });
  }, [solicitudes]);

  const cerrarSesion = () => {
    setAutorizado(false);
    navigate('/login', { replace: true });
  };

  const total = solicitudes.length;

  const aprobadas = solicitudes.filter(
    (s) => s.estado === 'aprobada'
  ).length;

  const enProceso = solicitudes.filter(
    (s) => ['pendiente', 'en_revision'].includes(s.estado)
  ).length;

  const nombre = perfil?.nombres ||
    (() => {
      try {
        return JSON.parse(
          sessionStorage.getItem('userAuth')
        ).nombres || 'Apoderado';
      } catch {
        return 'Apoderado';
      }
    })();

  return (
    <div
      className="slga-panel"
      style={{
        minHeight: '100vh',
        background: '#f3f6fb',
        fontFamily: 'Segoe UI, Arial, sans-serif',
        color: '#14233c'
      }}
    >
      {/* CABECERA */}

      <header
        className="slga-header"
        style={{
          background: '#0d1930',
          color: 'white',
          padding: '18px max(4%, 20px)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div
          className="slga-brand"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <div
            className="slga-brand-icon"
            style={{
              width: 48,
              height: 48,
              background: '#183765',
              border: '1px solid #d9b36e',
              borderRadius: 12,
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <GraduationCap color="#e6bd75" size={27} />
          </div>

          <div>
            <div style={{ fontSize: 17, fontWeight: 800 }}>
              I.E. San Luis Gonzaga
            </div>

            <div
              style={{
                color: '#a9bad3',
                fontSize: 12,
                marginTop: 3
              }}
            >
              Sistema Integrado de Matrículas
            </div>
          </div>
        </div>

        <button
          className="slga-logout"
          onClick={cerrarSesion}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#243650',
            border: '1px solid #435875',
            borderRadius: 9,
            padding: '10px 14px',
            color: '#fff',
            cursor: 'pointer'
          }}
        >
          <LogOut size={17} />
          Cerrar sesión
        </button>
      </header>

      <main
        className="slga-main"
        style={{
          maxWidth: 1150,
          margin: 'auto',
          padding: '36px 20px 70px'
        }}
      >
        {/* PRESENTACIÓN */}

        <div className="slga-hero" style={{ marginBottom: 26 }}>
          <div
            className="slga-overline"
            style={{
              color: '#b08043',
              textTransform: 'uppercase',
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: 2
            }}
          >
            Portal del apoderado
          </div>

          <h1
            className="slga-hero-title"
            style={{
              fontSize: 'clamp(24px, 4vw, 34px)',
              margin: '10px 0'
            }}
          >
            Bienvenido, {nombre}
          </h1>

          <p className="slga-hero-description" style={{ color: '#64748b', margin: 0 }}>
            Gestiona y consulta tus solicitudes de matrícula.
          </p>
        </div>

        {/* RESUMEN */}

        <div
          className="slga-stats"
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 16,
            marginBottom: 24
          }}
        >
          {[
            {
              titulo: 'Mis solicitudes',
              numero: total,
              icono: <ClipboardList size={25} />,
              color: '#2563eb'
            },
            {
              titulo: 'En proceso',
              numero: enProceso,
              icono: <Clock3 size={25} />,
              color: '#d97706'
            },
            {
              titulo: 'Aprobadas',
              numero: aprobadas,
              icono: <CheckCircle2 size={25} />,
              color: '#059669'
            }
          ].map((item) => (
            <div
              key={item.titulo}
              className="slga-stat-card"
              style={{
                ...tarjeta,
                display: 'flex',
                alignItems: 'center',
                gap: 17
              }}
            >
              <div className="slga-stat-icon" style={{ color: item.color }}>
                {item.icono}
              </div>

              <div>
                <div
                  className="slga-stat-value"
                  style={{
                    fontSize: 26,
                    fontWeight: 800
                  }}
                >
                  {item.numero}
                </div>

                <div
                  className="slga-stat-label"
                  style={{
                    fontSize: 13,
                    color: '#64748b'
                  }}
                >
                  {item.titulo}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* MENSAJES */}

        {mensaje && (
          <div
            role="status"
            style={{
              background: '#ecfdf5',
              border: '1px solid #86efac',
              color: '#166534',
              padding: 16,
              borderRadius: 12,
              marginBottom: 20
            }}
          >
            {mensaje}
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              background: '#fff7ed',
              border: '1px solid #fdba74',
              color: '#9a3412',
              padding: 16,
              borderRadius: 12,
              marginBottom: 20,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10
            }}
          >
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* NAVEGACIÓN */}

        <div
          className="slga-tabs"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 20
          }}
        >
          <button
            className="slga-tab"
            data-active={vista === 'solicitudes'}
            onClick={() => setVista('solicitudes')}
            style={{
              ...botonPrincipal,
              background:
                vista === 'solicitudes'
                  ? '#1d4ed8'
                  : '#e2e8f0',
              color:
                vista === 'solicitudes'
                  ? '#fff'
                  : '#334155',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <ClipboardList size={18} />
            Mis solicitudes
          </button>

          <button
            className="slga-tab"
            data-active={vista === 'nueva'}
            onClick={() => {
              setVista('nueva');
              setError('');
            }}
            style={{
              ...botonPrincipal,
              background:
                vista === 'nueva'
                  ? '#1d4ed8'
                  : '#e2e8f0',
              color:
                vista === 'nueva'
                  ? '#fff'
                  : '#334155',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <FilePlus2 size={18} />
            Nueva matrícula
          </button>

          <button
            className="slga-tab"
            data-active={vista === 'documentos'}
            type="button"
            onClick={() => abrirDocumentos()}
            style={{
              ...botonPrincipal,
              background: vista === 'documentos' ? '#1d4ed8' : '#e2e8f0',
              color: vista === 'documentos' ? '#fff' : '#334155',
              display: 'flex', alignItems: 'center', gap: 8
            }}
          >
            <Files size={18} />
            Mis documentos
          </button>
        </div>

        {/* SOLICITUDES */}

        {vista === 'solicitudes' && (
          <section className="slga-surface slga-requests-section" style={tarjeta}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 20
              }}
            >
              <div>
                <h2 style={{ margin: '0 0 7px' }}>
                  Seguimiento de matrículas
                </h2>

                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: '#64748b'
                  }}
                >
                  Consulta el estado de las solicitudes registradas.
                </p>
              </div>

              <button
                className="slga-refresh"
                onClick={cargarDatos}
                disabled={cargando}
                style={{
                  ...botonPrincipal,
                  background: '#e9eff9',
                  color: '#1e40af',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <RefreshCw size={17} />
                Actualizar
              </button>
            </div>

            {cargando ? (
              <p>Consultando solicitudes...</p>
            ) : solicitudes.length === 0 ? (
              <div
                className="slga-empty"
                style={{
                  textAlign: 'center',
                  padding: '45px 15px',
                  background: '#f8fafc',
                  borderRadius: 12
                }}
              >
                <ClipboardList
                  size={38}
                  color="#94a3b8"
                  style={{ marginBottom: 12 }}
                />

                <h3>Todavía no hay solicitudes</h3>

                <p style={{ color: '#64748b' }}>
                  Registra una nueva matrícula para comenzar.
                </p>

                <button
                  className="slga-cta"
                  style={botonPrincipal}
                  onClick={() => setVista('nueva')}
                >
                  Nueva solicitud
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: 14
                }}
              >
                {solicitudes.map((solicitud, index) => {
                  const estado =
                    ESTADOS[solicitud.estado] ||
                    ESTADOS.pendiente;

                  return (
                    <article
                      className="slga-request"
                      key={solicitud.id_solicitud || index}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: 12,
                        padding: 18,
                        background: '#fcfdff'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 12
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: 12,
                              color: '#64748b',
                              marginBottom: 6
                            }}
                          >
                            Solicitud #{solicitud.id_solicitud}
                          </div>

                          <strong
                            style={{ fontSize: 17 }}
                          >
                            {nombreEstudiante(solicitud)}
                          </strong>

                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 8,
                              marginTop: 14
                            }}
                          >
                            {[
                              ['Grado', solicitud.grado || 'Por definir'],

                              ...(solicitud.estado === 'aprobada'
                                ? [
                                  ['Sección', solicitud.seccion || 'Por asignar'],
                                  ['Turno', solicitud.turno || 'Por definir']
                                ]
                                : []),

                              ['Periodo', solicitud.nombre_periodo || 'No definido']
                            ].map(([etiqueta, valor]) => (
                              <div
                                key={etiqueta}
                                className="slga-request-meta"
                                style={{
                                  padding: '9px 12px',
                                  background: '#f1f5fb',
                                  border: '1px solid #e0e8f3',
                                  borderRadius: 9,
                                  fontSize: 12,
                                  color: '#475569'
                                }}
                              >
                                <span style={{ fontWeight: 700, color: '#14233c' }}>
                                  {etiqueta}:
                                </span>{' '}
                                {valor}
                              </div>
                            ))}
                          </div>

                        </div>

                        <span
                          className="slga-state"
                          style={{
                            background: estado.fondo,
                            color: estado.color,
                            borderRadius: 99,
                            padding: '8px 13px',
                            height: 'fit-content',
                            fontSize: 12,
                            fontWeight: 800
                          }}
                        >
                          {estado.texto}
                        </span>
                      </div>

                      {['pendiente', 'en_revision', 'observada'].includes(solicitud.estado) && (
                        <button
                          className="slga-action-secondary"
                          type="button"
                          onClick={() => abrirDocumentos(solicitud.id_alumno)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 7,
                            marginTop: 8, padding: '9px 12px', border: '1px solid #bfdbfe',
                            borderRadius: 9, background: '#eff6ff', color: '#1d4ed8',
                            fontSize: 13, fontWeight: 700, cursor: 'pointer'
                          }}
                        >
                          <FileUp size={16} /> Adjuntar documentos
                        </button>
                      )}

                      {solicitud.observacion && (
                        <div
                          style={{
                            marginTop: 10,
                            padding: 12,
                            background: '#fff7ed',
                            borderRadius: 8,
                            fontSize: 13
                          }}
                        >
                          <strong>Observación:</strong>{' '}
                          {solicitud.observacion}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* DOCUMENTACIÓN DEL APODERADO */}

        {vista === 'documentos' && (
          <section className="slga-surface slga-documents-section" style={tarjeta}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#b08043', fontWeight: 800, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1.3 }}>
                  <ShieldCheck size={18} /> Expediente digital
                </div>
                <h2 style={{ margin: '8px 0', fontSize: 24, color: '#10213d' }}>Mis documentos</h2>
                <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                  Adjunta documentos del trámite y consulta las observaciones de Secretaría.
                </p>
              </div>
              <button
                className="slga-refresh"
                type="button"
                onClick={cargarDocumentos}
                disabled={cargandoDocumentos || subiendoDocumento}
                style={{ ...botonPrincipal, background: '#eef4ff', color: '#1e40af', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <RefreshCw size={17} /> Actualizar
              </button>
            </div>

            <div className="slga-notice" style={{ background: '#f8f4ed', color: '#835923', border: '1px solid #ead8ba', borderRadius: 12, padding: 15, marginBottom: 20, fontSize: 13, lineHeight: 1.7 }}>
              <strong>Importante:</strong> cargar un archivo no confirma la matrícula ni acredita automáticamente el parentesco.
              Secretaría revisará la identidad y los documentos conforme a los requisitos del colegio.
              Para las pruebas, utiliza documentos ficticios.
            </div>

            {mensajeDocumentos && (
              <div role="status" style={{ padding: 14, marginBottom: 16, border: '1px solid #86efac', background: '#ecfdf5', color: '#166534', borderRadius: 10 }}>
                {mensajeDocumentos}
              </div>
            )}
            {errorDocumentos && (
              <div role="alert" style={{ padding: 14, marginBottom: 16, border: '1px solid #fca5a5', background: '#fef2f2', color: '#991b1b', borderRadius: 10 }}>
                {errorDocumentos}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 18 }}>
              <form className="slga-upload-form" onSubmit={subirDocumento} style={{ padding: 20, border: '1px solid #dbe4f0', borderRadius: 14, background: '#fcfdff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 17 }}>
                  <FileUp size={20} color="#1d4ed8" />
                  <h3 style={{ margin: 0, fontSize: 17 }}>Adjuntar documento</h3>
                </div>
                <div style={{ marginBottom: 15 }}>
                  <label htmlFor="doc-alumno" style={labelStyle}>Estudiante / solicitud</label>
                  <select
                    id="doc-alumno"
                    value={documentoAlumno}
                    onChange={(e) => setDocumentoAlumno(e.target.value)}
                    style={inputStyle}
                    disabled={subiendoDocumento || estudiantesDisponibles.length === 0}
                    required
                  >
                    {estudiantesDisponibles.length === 0 && <option value="">Sin solicitudes abiertas</option>}
                    {estudiantesDisponibles.map((s) => (
                      <option key={s.id_alumno} value={String(s.id_alumno)}>
                        {nombreEstudiante(s)} · solicitud #{s.id_solicitud}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ marginBottom: 15 }}>
                  <label htmlFor="doc-tipo" style={labelStyle}>Tipo de documento</label>
                  <select
                    id="doc-tipo"
                    value={documentoTipo}
                    onChange={(e) => setDocumentoTipo(e.target.value)}
                    style={inputStyle}
                    disabled={subiendoDocumento}
                  >
                    {TIPOS_DOCUMENTO.map((tipo) => (
                      <option key={tipo} value={tipo}>{tipo}</option>
                    ))}
                  </select>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <label htmlFor="doc-archivo" style={labelStyle}>Archivo PDF, JPG o PNG</label>
                  <input
                    key={archivoKey}
                    id="doc-archivo"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={(e) => setDocumentoArchivo(e.target.files?.[0] || null)}
                    disabled={subiendoDocumento || estudiantesDisponibles.length === 0}
                    required
                    style={{ ...inputStyle, padding: 10 }}
                  />
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 7 }}>
                    Tamaño máximo: 3 MB. Solo archivos que deban formar parte del expediente.
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={subiendoDocumento || estudiantesDisponibles.length === 0}
                  style={{ ...botonPrincipal, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, width: '100%', marginTop: 9, opacity: subiendoDocumento || !estudiantesDisponibles.length ? 0.55 : 1, cursor: subiendoDocumento ? 'wait' : 'pointer' }}
                >
                  <FileUp size={18} /> {subiendoDocumento ? 'Enviando archivo...' : 'Enviar para revisión'}
                </button>
                {!estudiantesDisponibles.length && (
                  <p style={{ color: '#9a3412', fontSize: 12, marginBottom: 0, lineHeight: 1.5 }}>
                    Primero debes tener una solicitud pendiente, en revisión u observada para adjuntar archivos.
                  </p>
                )}
              </form>

              <div className="slga-documents-list" style={{ padding: 20, border: '1px solid #dbe4f0', borderRadius: 14, background: 'white' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 16 }}>
                  <FileText size={20} color="#1d4ed8" />
                  <h3 style={{ margin: 0, fontSize: 17 }}>Historial documental</h3>
                  <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '3px 8px', borderRadius: 20, fontSize: 12, fontWeight: 800 }}>
                    {documentos.length}
                  </span>
                </div>
                {cargandoDocumentos ? (
                  <p style={{ color: '#64748b' }}>Consultando documentos...</p>
                ) : documentos.length === 0 ? (
                  <div style={{ background: '#f8fafc', borderRadius: 10, padding: 24, textAlign: 'center' }}>
                    <Files size={31} color="#94a3b8" />
                    <p style={{ color: '#64748b', marginBottom: 0, fontSize: 14 }}>
                      Aún no has adjuntado documentos desde esta cuenta.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {documentos.map((doc) => {
                      const color = doc.estado === 'Validado'
                        ? { bg: '#dcfce7', text: '#166534' }
                        : doc.estado === 'Observado'
                          ? { bg: '#ffedd5', text: '#9a3412' }
                          : { bg: '#fef3c7', text: '#92400e' };
                      return (
                        <article className="slga-document-item" key={doc.id_documento} style={{ border: '1px solid #e2e8f0', padding: 13, borderRadius: 11 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                            <strong style={{ color: '#14233c', fontSize: 14 }}>{doc.tipo_documento}</strong>
                            <span style={{ padding: '5px 9px', background: color.bg, color: color.text, borderRadius: 20, fontSize: 11, fontWeight: 800 }}>
                              {doc.estado || 'Pendiente'}
                            </span>
                          </div>
                          <p style={{ color: '#64748b', fontSize: 12, overflowWrap: 'anywhere', margin: '8px 0' }}>
                            {doc.archivo_nombre || `Documento #${doc.id_documento}`}
                          </p>
                          {doc.observacion && (
                            <p style={{ background: '#fff7ed', color: '#9a3412', borderRadius: 8, padding: 10, fontSize: 12, lineHeight: 1.5 }}>
                              <strong>Observación:</strong> {doc.observacion}
                            </p>
                          )}
                          {doc.tiene_archivo && (
                            <button
                              className="slga-action-secondary"
                              type="button"
                              onClick={() => descargarArchivo(doc)}
                              disabled={descargandoDocumento === doc.id_documento}
                              style={{ border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', borderRadius: 8, padding: '8px 11px', fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 7 }}
                            >
                              <Download size={15} /> {descargandoDocumento === doc.id_documento ? 'Descargando...' : 'Descargar archivo'}
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* FORMULARIO INSTITUCIONAL DE TRES PASOS REUTILIZADO */}
        {vista === 'nueva' && (
          <FormularioMatricula
            onEnviada={() => {
              setVista('solicitudes');
              cargarDatos();
            }}
          />
        )}
      </main>

      {/* Cierre institucional: contenido exclusivamente visual, sin eventos ni lógica. */}
      <footer className="slga-footer" aria-label="Pie de página institucional">
        <div className="slga-footer-inner">
          <div className="slga-footer-identity">
            <span className="slga-footer-icon" aria-hidden="true">
              <GraduationCap size={24} />
            </span>
            <div>
              <strong>I.E. Emblemática San Luis Gonzaga de Ica</strong>
              <small>Portal del apoderado · Sistema de Matrículas</small>
            </div>
          </div>
          <p>La revisión y aprobación de solicitudes corresponde al personal autorizado de la institución.</p>
        </div>
        <div className="slga-footer-bottom">
          <span>San Luis Gonzaga de Ica · Educación secundaria</span>
          <span>Gestión y seguimiento de matrículas</span>
        </div>
      </footer>
    </div>
  );
}
