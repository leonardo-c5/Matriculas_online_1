
'use strict';

const db = require('../config/database');

const GRADOS = [
  '1° Sec',
  '2° Sec',
  '3° Sec',
  '4° Sec',
  '5° Sec'
];

const TURNOS = ['Mañana', 'Tarde'];
const CAPACIDAD_MAXIMA = 30;

// ==========================================
// VALIDACIONES
// ==========================================

const idValido = (valor) => {
  const numero = Number(valor);

  return Number.isSafeInteger(numero) &&
    numero > 0 &&
    numero <= 2147483647;
};

const normalizarSeccion = (valor) =>
  typeof valor === 'string'
    ? valor.trim().toUpperCase()
    : '';

const normalizarTurno = (valor) => {
  if (
    valor === null ||
    valor === undefined ||
    valor === ''
  ) {
    return null;
  }

  return typeof valor === 'string'
    ? valor.trim() || null
    : valor;
};

const capacidadValida = (valor) => {
  if (
    valor === null ||
    valor === undefined ||
    typeof valor === 'boolean'
  ) {
    return false;
  }

  if (
    typeof valor === 'string' &&
    !/^\d+$/.test(valor.trim())
  ) {
    return false;
  }

  const n = Number(valor);

  return Number.isInteger(n) &&
    n >= 1 &&
    n <= CAPACIDAD_MAXIMA;
};

const manejarError = (res, error, mensaje) => {
  console.error(mensaje, error);

  if (error.code === '23505') {
    return res.status(409).json({
      error:
        'Ya existe una sección con esa combinación de grado y letra.'
    });
  }

  if (
    error.code === '23514' ||
    error.code === '23502'
  ) {
    return res.status(400).json({
      error:
        'La configuración no cumple las reglas de la base de datos.'
    });
  }

  return res.status(500).json({
    error: mensaje
  });
};

// ==========================================
// 1. CONSULTAR GRADOS Y SECCIONES
// GET /api/grados
// ==========================================

// Sin parámetro: periodo activo.
// Con ?id_periodo=2: periodo seleccionado.

const obtenerGrados = async (req, res) => {
  const solicitado = req.query?.id_periodo;

  if (
    solicitado !== undefined &&
    !idValido(solicitado)
  ) {
    return res.status(400).json({
      error: 'Periodo inválido.'
    });
  }

  try {
    const resultado = await db.query(
      `SELECT
         g.id_aula,
         g.grado,
         g.seccion,
         ps.id_periodo,
         ps.turno,
         ps.capacidad,
         ps.habilitada,

         COUNT(
           DISTINCT s.id_alumno
         )::INTEGER AS matriculados,

         (
           ps.capacidad -
           COUNT(DISTINCT s.id_alumno)
         )::INTEGER AS vacantes

       FROM public.grados_secciones g

       JOIN public.periodo_secciones ps
         ON ps.id_aula = g.id_aula

       JOIN public.periodos p
         ON p.id_periodo = ps.id_periodo

       LEFT JOIN public.solicitudes_matricula s
         ON s.id_periodo = ps.id_periodo
        AND s.id_aula = ps.id_aula
        AND s.estado = 'aprobada'

       WHERE
         (
           $1::INTEGER IS NOT NULL
           AND ps.id_periodo = $1
         )
         OR
         (
           $1::INTEGER IS NULL
           AND p.estado = 'Activo'
         )

       GROUP BY
         g.id_aula,
         g.grado,
         g.seccion,
         ps.id_periodo,
         ps.turno,
         ps.capacidad,
         ps.habilitada

       ORDER BY
         g.grado,
         g.seccion,
         g.id_aula`,
      [
        solicitado === undefined
          ? null
          : Number(solicitado)
      ]
    );

    return res.status(200).json(resultado.rows);

  } catch (error) {
    return manejarError(
      res,
      error,
      'No se pudieron consultar las secciones.'
    );
  }
};

// ==========================================
// 2. CREAR GRADO Y SECCIÓN
// POST /api/grados
// ==========================================

const crearGrado = async (req, res) => {
  const datos = req.body || {};

  const grado = datos.grado;

  const seccion = normalizarSeccion(
    datos.seccion
  );

  const turno = normalizarTurno(
    datos.turno
  );

  const capacidad =
    datos.capacidad == null ||
    datos.capacidad === ''
      ? CAPACIDAD_MAXIMA
      : datos.capacidad;

  if (!GRADOS.includes(grado)) {
    return res.status(400).json({
      error: 'Selecciona un grado válido.'
    });
  }

  if (!/^[A-Z]$/.test(seccion)) {
    return res.status(400).json({
      error:
        'La sección debe ser una letra de A a Z.'
    });
  }

  if (
    turno !== null &&
    !TURNOS.includes(turno)
  ) {
    return res.status(400).json({
      error:
        'El turno debe ser Mañana, Tarde o quedar sin definir.'
    });
  }

  if (!capacidadValida(capacidad)) {
    return res.status(400).json({
      error:
        'La capacidad debe estar entre 1 y 30.'
    });
  }

  let cliente;
  let transaccion = false;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');
    transaccion = true;

    // Evitar conflictos con la creación
    // simultánea de periodos académicos.
    await cliente.query(
      'SELECT pg_advisory_xact_lock(20260001)'
    );

    // No permitir duplicar el mismo grado
    // y letra de sección.
    const repetida = await cliente.query(
      `SELECT id_aula
       FROM public.grados_secciones
       WHERE grado = $1
         AND seccion = $2
       LIMIT 1`,
      [grado, seccion]
    );

    if (repetida.rows.length) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(409).json({
        error:
          'Ese grado y sección ya están registrados.'
      });
    }

    // Crear aula base.
    const creada = await cliente.query(
      `INSERT INTO public.grados_secciones
       (
         grado,
         seccion,
         turno,
         capacidad,
         matriculados
       )
       VALUES ($1, $2, $3, $4, 0)

       RETURNING
         id_aula,
         grado,
         seccion,
         turno,
         capacidad,
         matriculados`,
      [
        grado,
        seccion,
        turno,
        Number(capacidad)
      ]
    );

    const aula = creada.rows[0];

    // Registrar una configuración
    // independiente para cada periodo.
    //
    // Solo el periodo activo recibe
    // el turno configurado actualmente.
    await cliente.query(
      `INSERT INTO public.periodo_secciones
       (
         id_periodo,
         id_aula,
         turno,
         capacidad,
         habilitada
       )

       SELECT
         p.id_periodo,
         $1,
         CASE
           WHEN p.estado = 'Activo'
             THEN $2
           ELSE NULL
         END,
         $3,
         TRUE

       FROM public.periodos p`,
      [
        aula.id_aula,
        turno,
        Number(capacidad)
      ]
    );

    await cliente.query('COMMIT');
    transaccion = false;

    return res.status(201).json({
      mensaje:
        'Sección registrada en los periodos existentes.',
      aula
    });

  } catch (error) {
    if (cliente && transaccion) {
      await cliente.query('ROLLBACK')
        .catch(console.error);
    }

    return manejarError(
      res,
      error,
      'No se pudo registrar la sección.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 3. ACTUALIZAR GRADO Y SECCIÓN
// PUT /api/grados/:id
// ==========================================

// Recibe id_periodo opcional en el body.
//
// Sin id_periodo: actualiza el año activo.
// Con id_periodo: actualiza el año indicado.

const actualizarGrado = async (req, res) => {
  if (!idValido(req.params.id)) {
    return res.status(400).json({
      error:
        'Identificador de sección inválido.'
    });
  }

  const id = Number(req.params.id);
  const datos = req.body || {};

  const contiene = (clave) =>
    Object.prototype.hasOwnProperty.call(
      datos,
      clave
    );

  if (
    contiene('id_periodo') &&
    !idValido(datos.id_periodo)
  ) {
    return res.status(400).json({
      error:
        'Identificador de periodo inválido.'
    });
  }

  let cliente;
  let transaccion = false;

  try {
    cliente = await db.connect();

    await cliente.query('BEGIN');
    transaccion = true;

    // Consultar el periodo solicitado
    // y protegerlo durante la edición.
    const periodo = await cliente.query(
      `SELECT id_periodo, estado
       FROM public.periodos

       WHERE
         (
           $1::INTEGER IS NOT NULL
           AND id_periodo = $1
         )
         OR
         (
           $1::INTEGER IS NULL
           AND estado = 'Activo'
         )

       FOR SHARE`,
      [
        contiene('id_periodo')
          ? Number(datos.id_periodo)
          : null
      ]
    );

    if (periodo.rows.length !== 1) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(409).json({
        error:
          'Selecciona un periodo válido o activa un año escolar.'
      });
    }

    const periodoElegido = periodo.rows[0];

    // Bloquear primero la configuración
    // del periodo, como hace la aprobación.
    const ps = await cliente.query(
      `SELECT
         id_periodo,
         id_aula,
         turno,
         capacidad,
         habilitada

       FROM public.periodo_secciones

       WHERE id_periodo = $1
         AND id_aula = $2

       FOR UPDATE`,
      [
        periodoElegido.id_periodo,
        id
      ]
    );

    if (!ps.rows.length) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(404).json({
        error:
          'El aula no está configurada para ese periodo.'
      });
    }

    // Bloquear aula base.
    const base = await cliente.query(
      `SELECT
         id_aula,
         grado,
         seccion,
         turno,
         capacidad,
         matriculados

       FROM public.grados_secciones

       WHERE id_aula = $1

       FOR UPDATE`,
      [id]
    );

    if (!base.rows.length) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(404).json({
        error: 'La sección no existe.'
      });
    }

    const anterior = base.rows[0];
    const config = ps.rows[0];

    const grado = contiene('grado')
      ? datos.grado
      : anterior.grado;

    const seccion = contiene('seccion')
      ? normalizarSeccion(datos.seccion)
      : anterior.seccion;

    const turno = contiene('turno')
      ? normalizarTurno(datos.turno)
      : config.turno;

    const capacidad = contiene('capacidad')
      ? datos.capacidad
      : config.capacidad;

    const habilitada = contiene('habilitada')
      ? datos.habilitada
      : config.habilitada;

    // Validaciones de configuración.
    if (
      !GRADOS.includes(grado) ||
      !/^[A-Z]$/.test(seccion)
    ) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(400).json({
        error:
          'El grado o sección es inválido.'
      });
    }

    if (
      turno !== null &&
      !TURNOS.includes(turno)
    ) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(400).json({
        error:
          'El turno debe ser Mañana o Tarde.'
      });
    }

    if (
      !capacidadValida(capacidad) ||
      typeof habilitada !== 'boolean'
    ) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(400).json({
        error:
          'Capacidad o disponibilidad inválida.'
      });
    }

    // Grado y letra pertenecen a la
    // estructura compartida del colegio.
    const cambioBase =
      grado !== anterior.grado ||
      seccion !== anterior.seccion;

    if (cambioBase) {
      const vinculados = await cliente.query(
        `SELECT

           EXISTS (
             SELECT 1
             FROM public.alumnos
             WHERE id_aula = $1
           ) AS tiene_alumnos,

           EXISTS (
             SELECT 1
             FROM public.solicitudes_matricula
             WHERE id_aula = $1
           ) AS tiene_solicitudes`,
        [id]
      );

      if (
        vinculados.rows[0].tiene_alumnos ||
        vinculados.rows[0].tiene_solicitudes
      ) {
        await cliente.query('ROLLBACK');
        transaccion = false;

        return res.status(409).json({
          error:
            'No puedes cambiar el grado o la letra: existen expedientes vinculados.'
        });
      }

      const repetida = await cliente.query(
        `SELECT id_aula
         FROM public.grados_secciones

         WHERE grado = $1
           AND seccion = $2
           AND id_aula <> $3

         LIMIT 1`,
        [
          grado,
          seccion,
          id
        ]
      );

      if (repetida.rows.length) {
        await cliente.query('ROLLBACK');
        transaccion = false;

        return res.status(409).json({
          error:
            'Ya existe esa sección para el grado seleccionado.'
        });
      }
    }

    // Contar matrículas aprobadas SOLO
    // en el periodo que se está editando.
    const ocupacion = await cliente.query(
      `SELECT
         COUNT(
           DISTINCT id_alumno
         )::INTEGER AS total

       FROM public.solicitudes_matricula

       WHERE id_periodo = $1
         AND id_aula = $2
         AND estado = 'aprobada'`,
      [
        periodoElegido.id_periodo,
        id
      ]
    );

    const ocupados = Number(
      ocupacion.rows[0].total
    );

    // No reducir capacidad si existen
    // más alumnos matriculados.
    if (Number(capacidad) < ocupados) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(409).json({
        error:
          `No puedes reducir la capacidad: hay ${ocupados} matrículas aprobadas.`
      });
    }

    // Proteger una sección ocupada.
    if (!habilitada && ocupados > 0) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(409).json({
        error:
          'No puedes deshabilitar una sección con matrículas aprobadas.'
      });
    }

    // Evitar modificar el turno histórico
    // de matrículas ya aprobadas.
    if (
      config.turno !== turno &&
      ocupados > 0
    ) {
      await cliente.query('ROLLBACK');
      transaccion = false;

      return res.status(409).json({
        error:
          'No puedes cambiar el turno de una sección con matrículas aprobadas.'
      });
    }

    // Guardar los datos de ESTE periodo.
    const actualizada = await cliente.query(
      `UPDATE public.periodo_secciones

       SET
         turno = $1,
         capacidad = $2,
         habilitada = $3

       WHERE id_periodo = $4
         AND id_aula = $5

       RETURNING
         id_periodo,
         id_aula,
         turno,
         capacidad,
         habilitada`,
      [
        turno,
        Number(capacidad),
        habilitada,
        periodoElegido.id_periodo,
        id
      ]
    );

    // Grado y letra son compartidos.
    //
    // Turno, capacidad y matriculados
    // del aula base reflejan únicamente
    // el periodo actualmente activo.
    await cliente.query(
      `UPDATE public.grados_secciones

       SET
         grado = $1,
         seccion = $2,

         turno = CASE
           WHEN $3 THEN $4
           ELSE turno
         END,

         capacidad = CASE
           WHEN $3 THEN $5
           ELSE capacidad
         END,

         matriculados = CASE
           WHEN $3 THEN $6
           ELSE matriculados
         END

       WHERE id_aula = $7`,
      [
        grado,
        seccion,
        periodoElegido.estado === 'Activo',
        turno,
        Number(capacidad),
        ocupados,
        id
      ]
    );

    await cliente.query('COMMIT');
    transaccion = false;

    return res.status(200).json({
      mensaje:
        'Configuración de la sección actualizada para el periodo seleccionado.',

      aula: {
        id_aula: id,
        grado,
        seccion,
        ...actualizada.rows[0],
        matriculados: ocupados,
        vacantes:
          Number(capacidad) - ocupados
      }
    });

  } catch (error) {
    if (cliente && transaccion) {
      await cliente.query('ROLLBACK')
        .catch(console.error);
    }

    return manejarError(
      res,
      error,
      'No se pudo actualizar la sección.'
    );

  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// 4. ASIGNACIÓN ANTIGUA DESHABILITADA
// ==========================================

const asignarVacante = (req, res) => {
  return res.status(410).json({
    error:
      'Ruta deshabilitada. Aprueba el expediente desde /api/matriculas/:id/aprobar.'
  });
};

// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {
  obtenerGrados,
  crearGrado,
  actualizarGrado,
  asignarVacante
};
