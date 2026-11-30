
'use strict';

const db = require('../config/database');

// ==========================================
// CONFIGURACIÓN GENERAL
// ==========================================

const TIPOS = [
  'continuidad',
  'nuevo_ingreso',
  'traslado'
];

const GRADOS = [
  '1° Sec',
  '2° Sec',
  '3° Sec',
  '4° Sec',
  '5° Sec'
];

const ABIERTOS = [
  'pendiente',
  'en_revision',
  'observada'
];

const PARENTESCOS = [
  'Padre',
  'Madre',
  'Tutor',
  'Otro familiar'
];

const TURNOS = ['Mañana', 'Tarde'];

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

const idValido = (valor) => {
  if (
    valor === null ||
    valor === undefined ||
    valor === ''
  ) {
    return null;
  }

  const n = Number(valor);

  return Number.isSafeInteger(n) &&
    n > 0 &&
    n <= 2147483647
      ? n
      : null;
};

const texto = (valor, max = 80) =>
  typeof valor === 'string'
    ? valor.trim().slice(0, max)
    : '';

const fechaValida = (valor) => {
  if (
    typeof valor !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(valor)
  ) {
    return false;
  }

  const fecha = new Date(`${valor}T00:00:00Z`);

  return !Number.isNaN(fecha.getTime()) &&
    fecha.toISOString().slice(0, 10) === valor &&
    fecha.getTime() <= Date.now();
};

const denegar = async (
  cliente,
  res,
  codigo,
  error
) => {
  await cliente.query('ROLLBACK');

  return res.status(codigo).json({ error });
};

const errorSQL = async (
  cliente,
  res,
  error,
  mensaje
) => {
  if (cliente) {
    await cliente.query('ROLLBACK')
      .catch(console.error);
  }

  console.error(mensaje, error);

  return res.status(
    error.code === '23505' ? 409 : 500
  ).json({
    error: error.code === '23505'
      ? 'El registro ya existe.'
      : mensaje
  });
};

const obtenerApoderado = async (
  executor,
  idUsuario
) => {
  const resultado = await executor.query(
    `SELECT
       p.id_apoderado,
       p.nombres,
       p.apellidos,
       p.tipo_documento,
       p.numero_documento,
       p.telefono,
       p.correo,
       p.direccion

     FROM cuentas_apoderado c

     JOIN apoderados p
       ON p.id_apoderado = c.id_apoderado

     WHERE c.id_usuario = $1`,
    [idUsuario]
  );

  return resultado.rows[0] || null;
};

// ==========================================
// VALIDACIÓN DOCUMENTAL
// ==========================================

// Reglas iniciales del prototipo.
// Deben ajustarse a los requisitos oficiales
// del colegio y a los procedimientos de
// regularización documental.
//
// Validar un archivo significa que personal
// autorizado registró su revisión, no que
// su autenticidad se comprobó automáticamente.

const documentosNecesarios = (
  tipoMatricula,
  parentesco
) => {
  const lista = [
    'DNI del estudiante',
    'DNI del apoderado'
  ];

  // PADRE O MADRE
  if (
    parentesco === 'Padre' ||
    parentesco === 'Madre'
  ) {
    lista.push('Partida de nacimiento');
  }

  // TUTOR LEGAL
  if (parentesco === 'Tutor') {
    lista.push(
      'Documento que acredita la tutela'
    );
  }

  // OTRO FAMILIAR
  if (parentesco === 'Otro familiar') {
    lista.push(
      'Documento que acredita la representación'
    );
  }

  // ESTUDIANTE PROCEDENTE DE OTRO COLEGIO
  if (tipoMatricula === 'traslado') {
    lista.push(
      'Documentación académica de traslado'
    );
  }

  return lista;
};

const consultarEvidencias = async (
  executor,
  idsAlumnos,
  bloquear = false
) => {
  if (!idsAlumnos.length) {
    return [];
  }

  const resultado = await executor.query(
    `SELECT
       d.id_alumno,
       d.tipo_documento,
       d.estado,

       (
         d.archivo_contenido IS NOT NULL
       ) AS tiene_archivo,

       d.fecha_revision,
       d.revisado_por,

       ca.id_apoderado AS apoderado_origen,
       u.rol AS rol_origen

     FROM documentos d

     LEFT JOIN cuentas_apoderado ca
       ON ca.id_usuario = d.subido_por

     LEFT JOIN usuarios u
       ON u.id_usuario = d.subido_por

     WHERE d.id_alumno = ANY($1::integer[])

     ${
       bloquear
         ? 'FOR SHARE OF d'
         : ''
     }`,
    [idsAlumnos]
  );

  return resultado.rows;
};

const evaluarEvidencias = (
  documentos,
  solicitud,
  parentesco
) => {
  const validados = new Set();

  for (const documento of documentos) {
    const propio =
      Number(documento.apoderado_origen) ===
      Number(solicitud.id_apoderado);

    const personal = [
      'Administrador',
      'Secretaria'
    ].includes(documento.rol_origen);

    if (
      documento.estado !== 'Validado' ||
      !documento.tiene_archivo ||
      !documento.fecha_revision ||
      !documento.revisado_por ||
      (!propio && !personal)
    ) {
      continue;
    }

    // El DNI del apoderado debe proceder
    // de su propia cuenta vinculada.

    if (
      documento.tipo_documento ===
        'DNI del apoderado' &&
      !propio
    ) {
      continue;
    }

    validados.add(
      documento.tipo_documento
    );
  }

  const faltantes = documentosNecesarios(
    solicitud.tipo_matricula,
    parentesco
  ).filter(
    tipo => !validados.has(tipo)
  );

  return {
    completo: faltantes.length === 0,
    faltantes
  };
};

const evaluarUnaSolicitud = async (
  cliente,
  solicitud,
  parentesco
) => {
  const documentos = await consultarEvidencias(
    cliente,
    [Number(solicitud.id_alumno)],
    true
  );

  return evaluarEvidencias(
    documentos,
    solicitud,
    parentesco
  );
};

const agregarResumenDocumental = async (
  executor,
  solicitudes
) => {
  if (!solicitudes.length) {
    return solicitudes;
  }

  const ids = [
    ...new Set(
      solicitudes.map(
        solicitud => Number(solicitud.id_alumno)
      )
    )
  ];

  const documentos = await consultarEvidencias(
    executor,
    ids
  );

  const porAlumno = new Map();

  for (const documento of documentos) {
    const id = Number(documento.id_alumno);

    if (!porAlumno.has(id)) {
      porAlumno.set(id, []);
    }

    porAlumno.get(id).push(documento);
  }

  return solicitudes.map(solicitud => {
    const documentosAlumno =
      porAlumno.get(
        Number(solicitud.id_alumno)
      ) || [];

    const parentesco =
      PARENTESCOS.includes(
        solicitud.parentesco
      )
        ? solicitud.parentesco
        : null;

    const revision = evaluarEvidencias(
      documentosAlumno,
      solicitud,
      parentesco
    );

    return {
      ...solicitud,

      vinculo_verificado:
        Boolean(parentesco) &&
        solicitud.es_responsable_principal === true &&
        revision.completo,

      documentacion_estado:
        revision.completo
          ? 'Verificada'
          : documentosAlumno.length
            ? 'Incompleta'
            : 'Sin documentos',

      documentos_faltantes:
        revision.faltantes
    };
  });
};

// ==========================================
// 1. OBTENER TODAS LAS SOLICITUDES
// ADMINISTRADOR Y SECRETARÍA
// ==========================================

const obtenerSolicitudes = async (req, res) => {
  try {
    const resultado = await db.query(
      `SELECT
         s.*,

         a.primer_nombre,
         a.segundo_nombre,
         a.apellido_paterno,
         a.apellido_materno,
         a.numero_documento,
         a.grado AS grado_solicitado,

         p.nombres AS nombres_apoderado,
         p.apellidos AS apellidos_apoderado,

         pe.nombre_periodo,

         g.grado,
         g.seccion,
         g.turno,

         COALESCE(
           v.parentesco,
           'Sin verificar'
         ) AS parentesco,

         v.es_responsable_principal

       FROM solicitudes_matricula s

       JOIN alumnos a
         ON a.id_alumno = s.id_alumno

       JOIN apoderados p
         ON p.id_apoderado = s.id_apoderado

       JOIN periodos pe
         ON pe.id_periodo = s.id_periodo

       LEFT JOIN grados_secciones g
         ON g.id_aula = s.id_aula

       LEFT JOIN alumno_apoderado v
         ON v.id_alumno = s.id_alumno
        AND v.id_apoderado = s.id_apoderado

       ORDER BY
         s.fecha_solicitud DESC,
         s.id_solicitud DESC`
    );

    res.set('Cache-Control', 'no-store');

    const solicitudes =
      await agregarResumenDocumental(
        db,
        resultado.rows
      );

    return res.json(solicitudes);

  } catch (error) {
    console.error(
      'Error consultando solicitudes:',
      error
    );

    return res.status(500).json({
      error:
        'No se pudieron consultar las solicitudes.'
    });
  }
};

// ==========================================
// 2. CREAR SOLICITUD INTERNAMENTE
// ADMINISTRADOR Y SECRETARÍA
// ==========================================

const crearSolicitud = async (req, res) => {
  const {
    id_alumno,
    id_apoderado,
    id_periodo,
    id_aula,
    tipo_matricula
  } = req.body || {};

  const alumno = idValido(id_alumno);
  const apoderado = idValido(id_apoderado);
  const periodo = idValido(id_periodo);

  const aula =
    id_aula == null || id_aula === ''
      ? null
      : idValido(id_aula);

  if (
    !alumno ||
    !apoderado ||
    !periodo ||
    (
      id_aula != null &&
      id_aula !== '' &&
      !aula
    ) ||
    !TIPOS.includes(tipo_matricula)
  ) {
    return res.status(400).json({
      error: 'Datos de matrícula inválidos.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');

    const existeAlumno = await cliente.query(
      `SELECT id_alumno, grado
       FROM alumnos
       WHERE id_alumno = $1
       FOR UPDATE`,
      [alumno]
    );

    if (!existeAlumno.rows.length) {
      return denegar(
        cliente,
        res,
        404,
        'El estudiante no existe.'
      );
    }

    const existeApoderado = await cliente.query(
      `SELECT id_apoderado
       FROM apoderados
       WHERE id_apoderado = $1`,
      [apoderado]
    );

    if (!existeApoderado.rows.length) {
      return denegar(
        cliente,
        res,
        404,
        'El apoderado no existe.'
      );
    }

    const periodoActivo = await cliente.query(
      `SELECT 1
       FROM periodos
       WHERE id_periodo = $1
         AND estado = 'Activo'`,
      [periodo]
    );

    if (!periodoActivo.rows.length) {
      return denegar(
        cliente,
        res,
        409,
        'El periodo escolar no está activo.'
      );
    }

    if (aula) {
      const aulaExiste = await cliente.query(
        `SELECT grado
         FROM grados_secciones
         WHERE id_aula = $1`,
        [aula]
      );

      if (
        !aulaExiste.rows.length ||
        aulaExiste.rows[0].grado !==
          existeAlumno.rows[0].grado
      ) {
        return denegar(
          cliente,
          res,
          400,
          'El aula no corresponde al grado del estudiante.'
        );
      }
    }

    const duplicada = await cliente.query(
      `SELECT 1
       FROM solicitudes_matricula
       WHERE id_alumno = $1
         AND id_periodo = $2
         AND estado <> 'rechazada'
       LIMIT 1`,
      [alumno, periodo]
    );

    if (duplicada.rows.length) {
      return denegar(
        cliente,
        res,
        409,
        'Ya existe una solicitud para este estudiante y periodo.'
      );
    }

    const resultado = await cliente.query(
      `INSERT INTO solicitudes_matricula
       (
         id_alumno,
         id_apoderado,
         id_periodo,
         id_aula,
         tipo_matricula,
         estado
       )
       VALUES (
         $1, $2, $3, $4, $5, 'pendiente'
       )
       RETURNING *`,
      [
        alumno,
        apoderado,
        periodo,
        aula,
        tipo_matricula
      ]
    );

    const solicitud = resultado.rows[0];

    await cliente.query(
      `INSERT INTO historial_solicitud
       (
         id_solicitud,
         id_usuario,
         estado_anterior,
         estado_nuevo,
         observacion
       )
       VALUES (
         $1, $2, NULL, 'pendiente', $3
       )`,
      [
        solicitud.id_solicitud,
        req.usuario.id_usuario,
        'Solicitud registrada por el personal.'
      ]
    );

    await cliente.query('COMMIT');

    return res.status(201).json({
      mensaje: 'Solicitud registrada correctamente.',
      solicitud
    });

  } catch (error) {
    return errorSQL(
      cliente,
      res,
      error,
      'No se pudo registrar la solicitud.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 3. REVISAR U OBSERVAR SOLICITUD
// ==========================================

const revisarSolicitud = async (req, res) => {
  const id = idValido(req.params.id);

  const {
    estado,
    observacion
  } = req.body || {};

  const motivo = texto(observacion, 1000);

  if (
    !id ||
    !['en_revision', 'observada'].includes(
      estado
    )
  ) {
    return res.status(400).json({
      error: 'Solicitud o estado inválido.'
    });
  }

  if (
    estado === 'observada' &&
    !motivo
  ) {
    return res.status(400).json({
      error:
        'Indica el motivo de la observación.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');

    const resultado = await cliente.query(
      `SELECT estado
       FROM solicitudes_matricula
       WHERE id_solicitud = $1
       FOR UPDATE`,
      [id]
    );

    if (!resultado.rows.length) {
      return denegar(
        cliente,
        res,
        404,
        'Solicitud no encontrada.'
      );
    }

    const anterior = resultado.rows[0].estado;

    if (!ABIERTOS.includes(anterior)) {
      return denegar(
        cliente,
        res,
        409,
        'Esta solicitud ya tiene una decisión final.'
      );
    }

    if (
      anterior === estado &&
      estado === 'en_revision' &&
      !motivo
    ) {
      return denegar(
        cliente,
        res,
        409,
        'La solicitud ya está en revisión.'
      );
    }

    const actualizada = await cliente.query(
      `UPDATE solicitudes_matricula
       SET estado = $1,
           observacion = $2,
           fecha_revision = NOW()
       WHERE id_solicitud = $3
       RETURNING *`,
      [
        estado,
        motivo || null,
        id
      ]
    );

    await cliente.query(
      `INSERT INTO historial_solicitud
       (
         id_solicitud,
         id_usuario,
         estado_anterior,
         estado_nuevo,
         observacion
       )
       VALUES ($1, $2, $3, $4, $5)`,
      [
        id,
        req.usuario.id_usuario,
        anterior,
        estado,
        motivo || null
      ]
    );

    await cliente.query('COMMIT');

    return res.json({
      mensaje: 'Solicitud actualizada.',
      solicitud: actualizada.rows[0]
    });

  } catch (error) {
    return errorSQL(
      cliente,
      res,
      error,
      'No se pudo actualizar la solicitud.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 4. VERIFICAR VÍNCULO DEL APODERADO
// ==========================================

const verificarVinculo = async (req, res) => {
  const id = idValido(req.params.id);

  const parentesco = texto(
    req.body?.parentesco,
    60
  );

  if (
    !id ||
    !PARENTESCOS.includes(parentesco)
  ) {
    return res.status(400).json({
      error:
        'Selecciona un parentesco válido.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');

    const resultado = await cliente.query(
      `SELECT
         id_alumno,
         id_apoderado,
         tipo_matricula,
         estado
       FROM solicitudes_matricula
       WHERE id_solicitud = $1
       FOR UPDATE`,
      [id]
    );

    if (!resultado.rows.length) {
      return denegar(
        cliente,
        res,
        404,
        'Solicitud no encontrada.'
      );
    }

    const solicitud = resultado.rows[0];

    if (!ABIERTOS.includes(solicitud.estado)) {
      return denegar(
        cliente,
        res,
        409,
        'No puedes modificar un trámite finalizado.'
      );
    }

    // Comprobar documentos revisados.

    const evaluacion =
      await evaluarUnaSolicitud(
        cliente,
        solicitud,
        parentesco
      );

    if (!evaluacion.completo) {
      return denegar(
        cliente,
        res,
        409,
        'Documentación pendiente de validar: ' +
          evaluacion.faltantes.join(', ')
      );
    }

    // Registrar el parentesco acreditado.

    await cliente.query(
      `INSERT INTO alumno_apoderado
       (
         id_alumno,
         id_apoderado,
         parentesco,
         es_responsable_principal
       )
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (
         id_alumno,
         id_apoderado
       )
       DO UPDATE SET
         parentesco = EXCLUDED.parentesco,
         es_responsable_principal = TRUE`,
      [
        solicitud.id_alumno,
        solicitud.id_apoderado,
        parentesco
      ]
    );

    await cliente.query(
      `INSERT INTO historial_solicitud
       (
         id_solicitud,
         id_usuario,
         estado_anterior,
         estado_nuevo,
         observacion
       )
       VALUES ($1, $2, $3, $3, $4)`,
      [
        id,
        req.usuario.id_usuario,
        solicitud.estado,
        `Vínculo revisado por personal: ${parentesco}.`
      ]
    );

    await cliente.query('COMMIT');

    return res.json({
      mensaje:
        'Vínculo del apoderado registrado como verificado.'
    });

  } catch (error) {
    return errorSQL(
      cliente,
      res,
      error,
      'No se pudo verificar el vínculo.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 5. APROBAR MATRÍCULA
// ==========================================


const aprobarSolicitud = async (req, res) => {
  const id = idValido(req.params.id);
  const idAula = idValido(req.body?.id_aula);

  if (!id || !idAula) {
    return res.status(400).json({
      error: 'Indica una solicitud y un aula válidas.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();
    await cliente.query('BEGIN');

    // 1. Bloquear la solicitud para evitar
    // aprobaciones simultáneas.
    const resultado = await cliente.query(
      `SELECT
         id_solicitud,
         id_alumno,
         id_apoderado,
         id_periodo,
         tipo_matricula,
         estado
       FROM solicitudes_matricula
       WHERE id_solicitud = $1
       FOR UPDATE`,
      [id]
    );

    if (!resultado.rows.length) {
      return denegar(
        cliente, res, 404,
        'Solicitud no encontrada.'
      );
    }

    const solicitud = resultado.rows[0];

    if (!ABIERTOS.includes(solicitud.estado)) {
      return denegar(
        cliente, res, 409,
        'Esta solicitud ya tiene una decisión final.'
      );
    }

    // 2. Confirmar que el periodo de la solicitud
    // continúa activo. El bloqueo también evita
    // que se cambie de periodo durante la aprobación.
    const periodo = await cliente.query(
      `SELECT id_periodo
       FROM periodos
       WHERE id_periodo = $1
         AND estado = 'Activo'
       FOR SHARE`,
      [solicitud.id_periodo]
    );

    if (!periodo.rows.length) {
      return denegar(
        cliente, res, 409,
        'El periodo de esta solicitud no está activo.'
      );
    }

    // 3. Comprobar parentesco verificado.
    const vinculo = await cliente.query(
      `SELECT parentesco
       FROM alumno_apoderado
       WHERE id_alumno = $1
         AND id_apoderado = $2
         AND es_responsable_principal = TRUE
         AND parentesco IN (
           'Padre',
           'Madre',
           'Tutor',
           'Otro familiar'
         )`,
      [
        solicitud.id_alumno,
        solicitud.id_apoderado
      ]
    );

    if (!vinculo.rows.length) {
      return denegar(
        cliente, res, 409,
        'Primero verifica el vínculo del apoderado.'
      );
    }

    // 4. Comprobar la documentación.
    const evaluacion = await evaluarUnaSolicitud(
      cliente,
      solicitud,
      vinculo.rows[0].parentesco
    );

    if (!evaluacion.completo) {
      return denegar(
        cliente, res, 409,
        'Faltan documentos validados: ' +
          evaluacion.faltantes.join(', ')
      );
    }

    // 5. Bloquear al estudiante.
    const alumno = await cliente.query(
      `SELECT id_alumno, grado, id_aula
       FROM alumnos
       WHERE id_alumno = $1
       FOR UPDATE`,
      [solicitud.id_alumno]
    );

    if (!alumno.rows.length) {
      return denegar(
        cliente, res, 404,
        'El estudiante no existe.'
      );
    }

    // 6. Evitar otra matrícula aprobada
    // para el mismo estudiante y año.
    //
    // No bloquear por alumnos.id_aula:
    // esa columna puede contener el aula
    // correspondiente a un año anterior.
    const otraAprobada = await cliente.query(
      `SELECT id_solicitud
       FROM solicitudes_matricula
       WHERE id_alumno = $1
         AND id_periodo = $2
         AND id_solicitud <> $3
         AND estado = 'aprobada'
       LIMIT 1`,
      [
        solicitud.id_alumno,
        solicitud.id_periodo,
        id
      ]
    );

    if (otraAprobada.rows.length) {
      return denegar(
        cliente, res, 409,
        'El estudiante ya está matriculado en este periodo.'
      );
    }

    // 7. Consultar y bloquear la configuración
    // del aula para este periodo específico.
    const aula = await cliente.query(
      `SELECT
         ps.id_periodo,
         ps.id_aula,
         ps.turno,
         ps.capacidad,
         ps.habilitada,
         g.grado,
         g.seccion
       FROM periodo_secciones ps
       INNER JOIN grados_secciones g
         ON g.id_aula = ps.id_aula
       WHERE ps.id_periodo = $1
         AND ps.id_aula = $2
       FOR UPDATE OF ps`,
      [
        solicitud.id_periodo,
        idAula
      ]
    );

    if (!aula.rows.length) {
      return denegar(
        cliente, res, 404,
        'Esta sección no está configurada para el periodo solicitado.'
      );
    }

    const seccion = aula.rows[0];

    if (seccion.habilitada !== true) {
      return denegar(
        cliente, res, 409,
        'Esta sección no está habilitada.'
      );
    }

    // 8. Comprobar que coincidan los grados.
    if (seccion.grado !== alumno.rows[0].grado) {
      return denegar(
        cliente, res, 409,
        'El grado del aula no coincide con el estudiante.'
      );
    }

    // 9. El turno ahora es propio de cada año.
    if (!TURNOS.includes(seccion.turno)) {
      return denegar(
        cliente, res, 409,
        'Configura el turno Mañana o Tarde para este periodo.'
      );
    }

    const capacidad = Number(seccion.capacidad);

    if (
      !Number.isSafeInteger(capacidad) ||
      capacidad < 1 ||
      capacidad > 30
    ) {
      return denegar(
        cliente, res, 409,
        'La capacidad de la sección debe estar entre 1 y 30.'
      );
    }

    // 10. Contar únicamente las matrículas
    // aprobadas en el mismo periodo y aula.
    const ocupacion = await cliente.query(
      `SELECT
         COUNT(DISTINCT id_alumno)::INTEGER AS matriculados
       FROM solicitudes_matricula
       WHERE id_periodo = $1
         AND id_aula = $2
         AND estado = 'aprobada'`,
      [
        solicitud.id_periodo,
        idAula
      ]
    );

    const matriculados = Number(
      ocupacion.rows[0].matriculados
    );

    if (matriculados >= capacidad) {
      return denegar(
        cliente, res, 409,
        'La sección no tiene vacantes disponibles.'
      );
    }

    // 11. Aprobar la solicitud y asignar aula.
    // Esta solicitud conserva su periodo, de
    // manera que el historial de años anteriores
    // no se pierde.
    const actualizada = await cliente.query(
      `UPDATE solicitudes_matricula
       SET estado = 'aprobada',
           id_aula = $1,
           observacion = NULL,
           fecha_revision = NOW()
       WHERE id_solicitud = $2
       RETURNING *`,
      [idAula, id]
    );

    // 12. Actualizar la ficha actual del alumno.
    // El historial por año permanece guardado
    // en solicitudes_matricula.
    await cliente.query(
      `UPDATE alumnos
       SET estado = 'Aprobada',
           id_aula = $1
       WHERE id_alumno = $2`,
      [
        idAula,
        solicitud.id_alumno
      ]
    );

    // 13. Compatibilidad temporal con los módulos
    // que todavía leen grados_secciones.matriculados.
    //
    // Refleja la ocupación del periodo activo.
    // La fuente real de vacantes es la consulta
    // por id_periodo e id_aula.
    await cliente.query(
      `UPDATE grados_secciones
       SET matriculados = (
         SELECT COUNT(DISTINCT s.id_alumno)::INTEGER
         FROM solicitudes_matricula s
         WHERE s.id_periodo = $1
           AND s.id_aula = $2
           AND s.estado = 'aprobada'
       )
       WHERE id_aula = $2`,
      [
        solicitud.id_periodo,
        idAula
      ]
    );

    // 14. Registrar la operación en el historial.
    await cliente.query(
      `INSERT INTO historial_solicitud
       (
         id_solicitud,
         id_usuario,
         estado_anterior,
         estado_nuevo,
         observacion
       )
       VALUES ($1, $2, $3, 'aprobada', $4)`,
      [
        id,
        req.usuario.id_usuario,
        solicitud.estado,
        `Matrícula aprobada. Periodo ${solicitud.id_periodo}, ` +
          `sección ${seccion.grado} ${seccion.seccion}, ` +
          `turno ${seccion.turno}.`
      ]
    );

    await cliente.query('COMMIT');

    return res.status(200).json({
      mensaje: 'Matrícula aprobada y vacante asignada.',
      solicitud: actualizada.rows[0],
      aula: {
        id_aula: idAula,
        grado: seccion.grado,
        seccion: seccion.seccion,
        turno: seccion.turno,
        capacidad,
        matriculados: matriculados + 1,
        vacantes: capacidad - matriculados - 1
      }
    });

  } catch (error) {
    return errorSQL(
      cliente,
      res,
      error,
      'No se pudo aprobar la solicitud.'
    );
  } finally {
    if (cliente) {
      cliente.release();
    }
  }
};


// ==========================================
// 6. RECHAZAR SOLICITUD
// ==========================================

const rechazarSolicitud = async (req, res) => {
  const id = idValido(req.params.id);

  const motivo = texto(
    req.body?.observacion,
    1000
  );

  if (!id || !motivo) {
    return res.status(400).json({
      error:
        'Indica la solicitud y el motivo del rechazo.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');

    const resultado = await cliente.query(
      `SELECT estado
       FROM solicitudes_matricula
       WHERE id_solicitud = $1
       FOR UPDATE`,
      [id]
    );

    if (!resultado.rows.length) {
      return denegar(
        cliente,
        res,
        404,
        'Solicitud no encontrada.'
      );
    }

    const anterior = resultado.rows[0].estado;

    if (!ABIERTOS.includes(anterior)) {
      return denegar(
        cliente,
        res,
        409,
        'La solicitud ya tiene una decisión final.'
      );
    }

    const actualizada = await cliente.query(
      `UPDATE solicitudes_matricula

       SET estado = 'rechazada',
           observacion = $1,
           fecha_revision = NOW()

       WHERE id_solicitud = $2

       RETURNING *`,
      [motivo, id]
    );

    await cliente.query(
      `INSERT INTO historial_solicitud
       (
         id_solicitud,
         id_usuario,
         estado_anterior,
         estado_nuevo,
         observacion
       )

       VALUES (
         $1,
         $2,
         $3,
         'rechazada',
         $4
       )`,
      [
        id,
        req.usuario.id_usuario,
        anterior,
        motivo
      ]
    );

    await cliente.query('COMMIT');

    return res.json({
      mensaje: 'Solicitud rechazada.',
      solicitud: actualizada.rows[0]
    });

  } catch (error) {
    return errorSQL(
      cliente,
      res,
      error,
      'No se pudo rechazar la solicitud.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 7. PERFIL DEL APODERADO
// ==========================================

const miPerfil = async (req, res) => {
  try {
    const perfil = await obtenerApoderado(
      db,
      req.usuario.id_usuario
    );

    if (!perfil) {
      return res.status(403).json({
        error:
          'Cuenta no vinculada a un apoderado.'
      });
    }

    res.set('Cache-Control', 'no-store');

    return res.json(perfil);

  } catch (error) {
    console.error(
      'Error consultando perfil:',
      error
    );

    return res.status(500).json({
      error: 'No se pudo consultar tu perfil.'
    });
  }
};

// ==========================================
// 8. MIS SOLICITUDES - APODERADO
// ==========================================

const misSolicitudes = async (req, res) => {
  try {
    const perfil = await obtenerApoderado(
      db,
      req.usuario.id_usuario
    );

    if (!perfil) {
      return res.status(403).json({
        error:
          'Cuenta de apoderado sin vincular.'
      });
    }

    const resultado = await db.query(
      `SELECT
         s.id_solicitud,
         s.id_alumno,
         s.id_apoderado,
         s.tipo_matricula,
         s.estado,
         s.observacion,
         s.fecha_solicitud,
         s.fecha_revision,

         a.primer_nombre,
         a.segundo_nombre,
         a.apellido_paterno,
         a.apellido_materno,
         a.numero_documento,
         a.grado,

         pe.nombre_periodo,

         g.seccion,
         g.turno,

         COALESCE(
           v.parentesco,
           'Sin verificar'
         ) AS parentesco,

         v.es_responsable_principal

       FROM solicitudes_matricula s

       JOIN alumnos a
         ON a.id_alumno = s.id_alumno

       JOIN periodos pe
         ON pe.id_periodo = s.id_periodo

       LEFT JOIN grados_secciones g
         ON g.id_aula = s.id_aula

       LEFT JOIN alumno_apoderado v
         ON v.id_alumno = s.id_alumno
        AND v.id_apoderado = s.id_apoderado

       WHERE s.id_apoderado = $1

       ORDER BY s.id_solicitud DESC`,
      [perfil.id_apoderado]
    );

    res.set('Cache-Control', 'no-store');

    const solicitudes =
      await agregarResumenDocumental(
        db,
        resultado.rows
      );

    return res.json(solicitudes);

  } catch (error) {
    console.error(
      'Error consultando solicitudes del apoderado:',
      error
    );

    return res.status(500).json({
      error:
        'No se pudieron consultar tus solicitudes.'
    });
  }
};

// ==========================================
// 9. REGISTRAR SOLICITUD - APODERADO
// ==========================================

const registrarSolicitud = async (req, res) => {
  const datos = req.body || {};

  const primerNombre = texto(
    datos.primer_nombre,
    60
  );

  const segundoNombre = texto(
    datos.segundo_nombre,
    60
  );

  const paterno = texto(
    datos.apellido_paterno,
    60
  );

  const materno = texto(
    datos.apellido_materno,
    60
  );

  const dni = texto(
    datos.numero_documento,
    16
  );

  const grado = datos.grado;
  const tipo = datos.tipo_matricula;
  const nacimiento = datos.fecha_nacimiento;

  if (
    !TIPOS.includes(tipo) ||
    !GRADOS.includes(grado)
  ) {
    return res.status(400).json({
      error:
        'Tipo de matrícula o grado no válido.'
    });
  }

  if (!/^\d{8}$/.test(dni)) {
    return res.status(400).json({
      error: 'El DNI debe tener 8 dígitos.'
    });
  }

  if (
    [
      primerNombre,
      paterno,
      materno
    ].some(nombre => nombre.length < 2)
  ) {
    return res.status(400).json({
      error:
        'Completa los nombres y apellidos del estudiante.'
    });
  }

  if (!fechaValida(nacimiento)) {
    return res.status(400).json({
      error:
        'Fecha de nacimiento inválida.'
    });
  }

  let cliente;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');

    const apoderado = await obtenerApoderado(
      cliente,
      req.usuario.id_usuario
    );

    if (!apoderado) {
      return denegar(
        cliente,
        res,
        403,
        'Tu cuenta necesita vinculación por Secretaría.'
      );
    }

    const periodo = await cliente.query(
      `SELECT id_periodo

       FROM periodos

       WHERE estado = 'Activo'

       ORDER BY id_periodo DESC
       LIMIT 1`
    );

    if (!periodo.rows.length) {
      return denegar(
        cliente,
        res,
        409,
        'No existe un periodo escolar activo.'
      );
    }

    const idPeriodo =
      periodo.rows[0].id_periodo;

    // Evitar altas simultáneas del mismo DNI.

    await cliente.query(
      `SELECT pg_advisory_xact_lock(
         hashtext($1::text)
       )`,
      [dni]
    );

    const encontrado = await cliente.query(
      `SELECT id_alumno, grado

       FROM alumnos

       WHERE numero_documento = $1

       FOR UPDATE`,
      [dni]
    );

    let idAlumno;

    if (encontrado.rows.length) {
      idAlumno = encontrado.rows[0].id_alumno;

      const vinculo = await cliente.query(
        `SELECT 1

         FROM alumno_apoderado

         WHERE id_alumno = $1
           AND id_apoderado = $2`,
        [
          idAlumno,
          apoderado.id_apoderado
        ]
      );

      if (!vinculo.rows.length) {
        return denegar(
          cliente,
          res,
          403,
          'Secretaría debe verificar primero el vínculo con este estudiante.'
        );
      }

      if (
        encontrado.rows[0].grado !== grado
      ) {
        return denegar(
          cliente,
          res,
          409,
          'Secretaría debe confirmar el cambio de grado del estudiante.'
        );
      }

    } else {
      const nuevo = await cliente.query(
        `INSERT INTO alumnos
         (
           primer_nombre,
           segundo_nombre,
           apellido_paterno,
           apellido_materno,
           tipo_documento,
           numero_documento,
           fecha_nacimiento,
           grado,
           estado,
           apo_nombres,
           apo_apellidos,
           apo_dni,
           apo_telefono,
           apo_correo
         )

         VALUES (
           $1, $2, $3, $4,
           'DNI',
           $5, $6, $7,
           'En proceso',
           $8, $9, $10, $11, $12
         )

         RETURNING id_alumno`,
        [
          primerNombre,
          segundoNombre || null,
          paterno,
          materno,
          dni,
          nacimiento,
          grado,
          apoderado.nombres,
          apoderado.apellidos,
          apoderado.numero_documento,
          apoderado.telefono,
          apoderado.correo
        ]
      );

      idAlumno = nuevo.rows[0].id_alumno;

      await cliente.query(
        `INSERT INTO alumno_apoderado
         (
           id_alumno,
           id_apoderado,
           parentesco,
           es_responsable_principal
         )

         VALUES (
           $1,
           $2,
           'Por verificar',
           FALSE
         )`,
        [
          idAlumno,
          apoderado.id_apoderado
        ]
      );
    }

    // Evitar solicitudes duplicadas.

    const duplicada = await cliente.query(
      `SELECT 1

       FROM solicitudes_matricula

       WHERE id_alumno = $1
         AND id_periodo = $2
         AND estado <> 'rechazada'

       LIMIT 1`,
      [
        idAlumno,
        idPeriodo
      ]
    );

    if (duplicada.rows.length) {
      return denegar(
        cliente,
        res,
        409,
        'Ya existe una solicitud para este estudiante en el periodo activo.'
      );
    }

    const resultado = await cliente.query(
      `INSERT INTO solicitudes_matricula
       (
         id_alumno,
         id_apoderado,
         id_periodo,
         id_aula,
         tipo_matricula,
         estado
       )

       VALUES (
         $1,
         $2,
         $3,
         NULL,
         $4,
         'pendiente'
       )

       RETURNING
         id_solicitud,
         id_alumno,
         id_periodo,
         tipo_matricula,
         estado`,
      [
        idAlumno,
        apoderado.id_apoderado,
        idPeriodo,
        tipo
      ]
    );

    const solicitud = resultado.rows[0];

    await cliente.query(
      `INSERT INTO historial_solicitud
       (
         id_solicitud,
         id_usuario,
         estado_anterior,
         estado_nuevo,
         observacion
       )

       VALUES (
         $1,
         $2,
         NULL,
         'pendiente',
         $3
       )`,
      [
        solicitud.id_solicitud,
        req.usuario.id_usuario,
        'Solicitud enviada por el apoderado desde el portal.'
      ]
    );

    await cliente.query('COMMIT');

    return res.status(201).json({
      mensaje:
        'Solicitud recibida. Pendiente de revisión por Secretaría.',
      solicitud,
      numero_seguimiento:
        solicitud.id_solicitud
    });

  } catch (error) {
    return errorSQL(
      cliente,
      res,
      error,
      'No se pudo registrar la solicitud.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {
  obtenerSolicitudes,
  crearSolicitud,
  revisarSolicitud,
  verificarVinculo,
  aprobarSolicitud,
  rechazarSolicitud,
  miPerfil,
  misSolicitudes,
  registrarSolicitud
};
