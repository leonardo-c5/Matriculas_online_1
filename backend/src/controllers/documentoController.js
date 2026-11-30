
const db = require('../config/database');
const crypto = require('node:crypto');

// ==========================================
// CONFIGURACIÓN Y VALIDACIONES
// ==========================================

const ROLES_PERSONAL = new Set([
  'Administrador',
  'Secretaria'
]);

const esPersonal = (req) =>
  ROLES_PERSONAL.has(req.usuario?.rol);

const idValido = (valor) => {
  const texto = String(valor ?? '');

  return /^\d+$/.test(texto) &&
    Number.isSafeInteger(Number(texto)) &&
    Number(texto) > 0 &&
    Number(texto) <= 2147483647;
};

const manejarError = (res, error, mensaje) => {
  console.error(mensaje, error);

  if (error.code === '23503') {
    return res.status(400).json({
      error: 'El estudiante indicado no existe.'
    });
  }

  if (error.code === '23505') {
    return res.status(409).json({
      error: 'Ya existe un documento con esos datos.'
    });
  }

  if (error.code === '23514') {
    return res.status(400).json({
      error:
        'Los datos no cumplen las restricciones de la base de datos.'
    });
  }

  if (error.code === '42703') {
    return res.status(500).json({
      error:
        'Faltan columnas en documentos. Ejecuta primero la migración SQL.'
    });
  }

  return res.status(500).json({
    error: mensaje
  });
};

// ==========================================
// COMPROBAR ACCESO DEL APODERADO
// ==========================================

const perteneceAlApoderado = async (
  idAlumno,
  idUsuario,
  soloAbiertas = false
) => {
  const resultado = await db.query(
    `SELECT EXISTS (
       SELECT 1
       FROM cuentas_apoderado ca

       JOIN solicitudes_matricula s
         ON s.id_apoderado = ca.id_apoderado

       WHERE ca.id_usuario = $1
         AND s.id_alumno = $2
         ${
           soloAbiertas
             ? "AND s.estado IN ('pendiente', 'en_revision', 'observada')"
             : ''
         }
     ) AS permitido`,
    [idUsuario, idAlumno]
  );

  return resultado.rows[0].permitido;
};

// ==========================================
// 1. CONSULTAR DOCUMENTOS
// PERSONAL AUTORIZADO
// ==========================================

const obtenerDocumentos = async (req, res) => {
  try {
    const resultado = await db.query(
      `SELECT
         d.id_documento,
         d.tipo_documento,
         d.estado,
         d.observacion,
         d.id_alumno,
         d.subido_por,
         d.archivo_nombre,
         d.archivo_mime,
         d.archivo_bytes,
         d.fecha_carga,
         d.fecha_revision,
         d.revisado_por,

         (
           d.archivo_contenido IS NOT NULL
         ) AS tiene_archivo,

         a.numero_documento,
         a.primer_nombre,
         a.apellido_paterno

       FROM documentos d

       JOIN alumnos a
         ON a.id_alumno = d.id_alumno

       ORDER BY d.id_documento DESC`
    );

    res.set('Cache-Control', 'no-store');

    return res.json(resultado.rows);

  } catch (error) {
    return manejarError(
      res,
      error,
      'No se pudieron consultar los documentos.'
    );
  }
};

// ==========================================
// 2. MIS DOCUMENTOS
// APODERADO AUTENTICADO
// ==========================================

const misDocumentos = async (req, res) => {
  try {
    const resultado = await db.query(
      `SELECT DISTINCT
         d.id_documento,
         d.id_alumno,
         d.tipo_documento,
         d.estado,
         d.observacion,
         d.archivo_nombre,
         d.fecha_carga,

         (
           d.archivo_contenido IS NOT NULL
         ) AS tiene_archivo

       FROM documentos d

       JOIN solicitudes_matricula s
         ON s.id_alumno = d.id_alumno

       JOIN cuentas_apoderado ca
         ON ca.id_apoderado = s.id_apoderado

       WHERE ca.id_usuario = $1
         AND d.subido_por = $1

       ORDER BY d.id_documento DESC`,
      [req.usuario.id_usuario]
    );

    res.set('Cache-Control', 'no-store');

    return res.json(resultado.rows);

  } catch (error) {
    return manejarError(
      res,
      error,
      'No se pudieron consultar tus documentos.'
    );
  }
};

// ==========================================
// 3. DETECTAR TIPO REAL DEL ARCHIVO
// ==========================================

const detectarMime = (buffer) => {
  if (!buffer || buffer.length < 8) {
    return null;
  }

  // PDF
  if (
    buffer.subarray(0, 5).toString('ascii') ===
    '%PDF-'
  ) {
    return 'application/pdf';
  }

  // JPG
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }

  // PNG
  const firmaPNG = Buffer.from([
    137, 80, 78, 71, 13, 10, 26, 10
  ]);

  if (
    buffer.subarray(0, 8).equals(firmaPNG)
  ) {
    return 'image/png';
  }

  return null;
};

// ==========================================
// 4. CARGAR DOCUMENTO
// ==========================================

const cargarDocumento = async (req, res) => {
  const {
    id_alumno,
    tipo_documento
  } = req.body || {};

  if (
    !idValido(id_alumno) ||
    typeof tipo_documento !== 'string' ||
    !tipo_documento.trim() ||
    tipo_documento.trim().length > 80
  ) {
    return res.status(400).json({
      error:
        'Indica un estudiante y tipo de documento válidos.'
    });
  }

  if (!req.file) {
    return res.status(400).json({
      error: 'Adjunta un archivo PDF, JPG o PNG.'
    });
  }

  const mime = detectarMime(req.file.buffer);

  if (!mime) {
    return res.status(400).json({
      error:
        'El contenido del archivo no corresponde a PDF, JPG o PNG.'
    });
  }

  try {
    // Un apoderado no puede cargar documentos
    // para estudiantes ajenos a sus solicitudes.
    if (!esPersonal(req)) {
      const permitido = await perteneceAlApoderado(
        Number(id_alumno),
        req.usuario.id_usuario,
        true
      );

      if (!permitido) {
        return res.status(403).json({
          error:
            'No puedes adjuntar archivos a ese estudiante o trámite.'
        });
      }
    }

    // Huella digital para integridad del archivo.
    const hash = crypto
      .createHash('sha256')
      .update(req.file.buffer)
      .digest('hex');

    const nombre = (
      req.file.originalname || 'documento'
    )
      .replace(/[\\/\x00-\x1f\x7f]/g, '')
      .slice(0, 120);

    const resultado = await db.query(
      `INSERT INTO documentos
       (
         id_alumno,
         tipo_documento,
         estado,
         observacion,
         archivo_contenido,
         archivo_nombre,
         archivo_mime,
         archivo_bytes,
         archivo_sha256,
         fecha_carga,
         subido_por
       )

       VALUES (
         $1,
         $2,
         'Pendiente',
         NULL,
         $3,
         $4,
         $5,
         $6,
         $7,
         NOW(),
         $8
       )

       RETURNING
         id_documento,
         id_alumno,
         tipo_documento,
         estado,
         fecha_carga`,
      [
        Number(id_alumno),
        tipo_documento.trim(),
        req.file.buffer,
        nombre,
        mime,
        req.file.size,
        hash,
        req.usuario.id_usuario
      ]
    );

    return res.status(201).json({
      mensaje: 'Documento recibido para revisión.',
      documento: resultado.rows[0]
    });

  } catch (error) {
    return manejarError(
      res,
      error,
      'No se pudo registrar el documento.'
    );
  }
};

// ==========================================
// 5. DESCARGAR ARCHIVO PROTEGIDO
// ==========================================

const descargarDocumento = async (req, res) => {
  if (!idValido(req.params.id)) {
    return res.status(400).json({
      error: 'Documento inválido.'
    });
  }

  try {
    const resultado = await db.query(
      `SELECT
         id_alumno,
         subido_por,
         archivo_contenido,
         archivo_mime

       FROM documentos

       WHERE id_documento = $1`,
      [Number(req.params.id)]
    );

    const documento = resultado.rows[0];

    if (!documento) {
      return res.status(404).json({
        error: 'Documento no encontrado.'
      });
    }

    // Personal puede examinar expedientes.
    // Apoderado solo puede descargar
    // archivos propios de sus estudiantes.
    if (!esPersonal(req)) {
      const permitido =
        Number(documento.subido_por) ===
          Number(req.usuario.id_usuario) &&
        await perteneceAlApoderado(
          documento.id_alumno,
          req.usuario.id_usuario
        );

      if (!permitido) {
        return res.status(403).json({
          error:
            'No tienes autorización para descargar este documento.'
        });
      }
    }

    if (!documento.archivo_contenido) {
      return res.status(404).json({
        error:
          'Este registro no tiene un archivo asociado.'
      });
    }

    const extensiones = {
      'application/pdf': 'pdf',
      'image/jpeg': 'jpg',
      'image/png': 'png'
    };

    const tipo = extensiones[documento.archivo_mime]
      ? documento.archivo_mime
      : 'application/octet-stream';

    const extension = extensiones[tipo] || 'bin';

    res.set({
      'Content-Type': tipo,

      'Content-Disposition':
        `attachment; filename="documento-${req.params.id}.${extension}"`,

      'Content-Length':
        documento.archivo_contenido.length,

      'Cache-Control': 'no-store, private',

      'X-Content-Type-Options': 'nosniff'
    });

    return res.end(documento.archivo_contenido);

  } catch (error) {
    return manejarError(
      res,
      error,
      'No se pudo obtener el archivo.'
    );
  }
};

// ==========================================
// 6. VALIDAR U OBSERVAR DOCUMENTO
// SOLO ADMINISTRADOR Y SECRETARÍA
// ==========================================

const actualizarDocumento = async (req, res) => {
  if (!idValido(req.params.id)) {
    return res.status(400).json({
      error: 'Documento inválido.'
    });
  }

  const {
    estado,
    observacion
  } = req.body || {};

  if (!['Validado', 'Observado'].includes(estado)) {
    return res.status(400).json({
      error:
        'El estado debe ser Validado u Observado.'
    });
  }

  if (
    observacion != null &&
    typeof observacion !== 'string'
  ) {
    return res.status(400).json({
      error: 'La observación debe ser un texto.'
    });
  }

  const motivo = (observacion || '').trim();

  if (estado === 'Observado' && !motivo) {
    return res.status(400).json({
      error:
        'Debes indicar el motivo de la observación.'
    });
  }

  if (motivo.length > 1000) {
    return res.status(400).json({
      error:
        'La observación no puede superar 1000 caracteres.'
    });
  }

  try {
    const resultado = await db.query(
      `UPDATE documentos

       SET estado = $1,
           observacion = $2,
           revisado_por = $3,
           fecha_revision = NOW()

       WHERE id_documento = $4

         AND (
           $1 <> 'Validado'
           OR archivo_contenido IS NOT NULL
         )

       RETURNING
         id_documento,
         id_alumno,
         tipo_documento,
         estado,
         observacion,
         revisado_por,
         fecha_revision`,
      [
        estado,
        motivo || null,
        req.usuario.id_usuario,
        Number(req.params.id)
      ]
    );

    if (!resultado.rows.length) {
      const existe = await db.query(
        `SELECT id_documento
         FROM documentos
         WHERE id_documento = $1`,
        [Number(req.params.id)]
      );

      return res.status(
        existe.rows.length ? 409 : 404
      ).json({
        error: existe.rows.length
          ? 'No puedes validar un documento sin archivo adjunto.'
          : 'Documento no encontrado.'
      });
    }

    return res.json({
      mensaje: 'Revisión documental registrada.',
      documento: resultado.rows[0]
    });

  } catch (error) {
    return manejarError(
      res,
      error,
      'No se pudo actualizar el documento.'
    );
  }
};

// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {
  obtenerDocumentos,
  misDocumentos,
  cargarDocumento,
  descargarDocumento,
  actualizarDocumento
};
