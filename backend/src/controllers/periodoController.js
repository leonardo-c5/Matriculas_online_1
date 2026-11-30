
'use strict';

const db = require('../config/database');

const idValido = (valor) => {
  const n = Number(valor);
  return Number.isSafeInteger(n) &&
    n > 0 &&
    n <= 2147483647;
};

const fechaValida = (valor) => {
  if (
    typeof valor !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(valor)
  ) return false;

  const fecha = new Date(`${valor}T00:00:00Z`);

  return !Number.isNaN(fecha.getTime()) &&
    fecha.toISOString().slice(0, 10) === valor;
};

// ==========================================
// CONSULTAR PERIODOS
// ==========================================

const obtenerPeriodos = async (req, res) => {
  try {
    const resultado = await db.query(
      `SELECT *
       FROM public.periodos
       ORDER BY id_periodo DESC`
    );

    return res.status(200).json(resultado.rows);
  } catch (error) {
    console.error('Error consultando periodos:', error);
    return res.status(500).json({
      error: 'No se pudieron consultar los periodos.'
    });
  }
};

// ==========================================
// REGISTRAR PERIODO
// ==========================================

const crearPeriodo = async (req, res) => {
  const {
    nombre_periodo,
    fecha_inicio,
    fecha_fin
  } = req.body || {};

  const nombre = typeof nombre_periodo === 'string'
    ? nombre_periodo.trim()
    : '';

  if (nombre.length < 4 || nombre.length > 100) {
    return res.status(400).json({
      error: 'Ingresa un nombre de periodo válido.'
    });
  }

  if (
    !fechaValida(fecha_inicio) ||
    !fechaValida(fecha_fin) ||
    fecha_fin < fecha_inicio
  ) {
    return res.status(400).json({
      error: 'Verifica las fechas del periodo.'
    });
  }

  let cliente;
  let enTransaccion = false;

  try {
    cliente = await db.connect();
    await cliente.query('BEGIN');
    enTransaccion = true;

    // Serializar la gestión institucional de periodos.
    await cliente.query(
      'SELECT pg_advisory_xact_lock(20260001)'
    );

    const existente = await cliente.query(
      `SELECT id_periodo
       FROM public.periodos
       WHERE LOWER(TRIM(nombre_periodo)) = LOWER($1)
       LIMIT 1`,
      [nombre]
    );

    if (existente.rows.length) {
      await cliente.query('ROLLBACK');
      enTransaccion = false;

      return res.status(409).json({
        error: 'Ya existe un periodo con ese nombre.'
      });
    }

    const creado = await cliente.query(
      `INSERT INTO public.periodos
        (nombre_periodo, fecha_inicio, fecha_fin, estado)
       VALUES ($1, $2, $3, 'Cerrado')
       RETURNING *`,
      [nombre, fecha_inicio, fecha_fin]
    );

    const periodo = creado.rows[0];

    // Preparar las secciones del nuevo año.
    // Sus turnos se configuran posteriormente.
    // No se heredan las matrículas anteriores.
    await cliente.query(
      `INSERT INTO public.periodo_secciones
        (id_periodo, id_aula, turno, capacidad, habilitada)
       SELECT
         $1,
         g.id_aula,
         NULL,
         g.capacidad,
         TRUE
       FROM public.grados_secciones g`,
      [periodo.id_periodo]
    );

    await cliente.query('COMMIT');
    enTransaccion = false;

    return res.status(201).json({
      mensaje: 'Periodo creado. Configura sus turnos antes de activarlo.',
      periodo,
      ...periodo
    });
  } catch (error) {
    if (cliente && enTransaccion) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    console.error('Error creando periodo:', error);

    return res.status(
      error.code === '23505' ? 409 : 500
    ).json({
      error: error.code === '23505'
        ? 'El periodo ya está registrado.'
        : 'No se pudo registrar el periodo.'
    });
  } finally {
    if (cliente) cliente.release();
  }
};

// ==========================================
// ACTIVAR PERIODO SIN PERDER MATRÍCULAS
// ==========================================

const activarPeriodo = async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    return res.status(400).json({
      error: 'Identificador de periodo inválido.'
    });
  }

  let cliente;
  let enTransaccion = false;

  try {
    cliente = await db.connect();
    await cliente.query('BEGIN');
    enTransaccion = true;

    // Misma exclusión que la creación de periodos.
    await cliente.query(
      'SELECT pg_advisory_xact_lock(20260001)'
    );

    // Bloquear periodos en orden fijo para evitar
    // cambios simultáneos durante la aprobación.
    const periodos = await cliente.query(
      `SELECT *
       FROM public.periodos
       ORDER BY id_periodo
       FOR UPDATE`
    );

    const destino = periodos.rows.find(
      p => Number(p.id_periodo) === id
    );

    if (!destino) {
      await cliente.query('ROLLBACK');
      enTransaccion = false;

      return res.status(404).json({
        error: 'El periodo no existe.'
      });
    }

    const actual = periodos.rows.find(
      p => p.estado === 'Activo'
    );

    if (destino.estado === 'Activo') {
      await cliente.query('COMMIT');
      enTransaccion = false;

      return res.status(200).json({
        mensaje: 'El periodo ya está activo.',
        periodo: destino,
        ...destino
      });
    }

    // Función para detener una operación sin
    // dejar actualizaciones incompletas.
    const cancelar = async (mensaje) => {
      await cliente.query('ROLLBACK');
      enTransaccion = false;

      return res.status(409).json({
        error: mensaje
      });
    };

    // 1. No cerrar un año si aún existen
    // solicitudes pendientes de resolución.
    if (actual) {
      const pendientes = await cliente.query(
        `SELECT COUNT(*)::INTEGER AS total
         FROM public.solicitudes_matricula
         WHERE id_periodo = $1
           AND estado IN (
             'pendiente',
             'en_revision',
             'observada'
           )`,
        [actual.id_periodo]
      );

      if (pendientes.rows[0].total > 0) {
        return cancelar(
          'El periodo actual tiene solicitudes sin resolver. ' +
          'Debes atenderlas antes de cambiar de año.'
        );
      }

      // 2. Detectar contadores antiguos inconsistentes
      // antes de sobrescribirlos con el nuevo periodo.
      const diferencias = await cliente.query(
        `SELECT g.id_aula
         FROM public.grados_secciones g
         LEFT JOIN public.solicitudes_matricula s
           ON s.id_aula = g.id_aula
          AND s.id_periodo = $1
          AND s.estado = 'aprobada'
         GROUP BY g.id_aula, g.matriculados
         HAVING COALESCE(g.matriculados, 0)
             <> COUNT(DISTINCT s.id_alumno)
         LIMIT 1`,
        [actual.id_periodo]
      );

      if (diferencias.rows.length) {
        return cancelar(
          'Se encontraron diferencias entre los contadores ' +
          'de aulas y las matrículas aprobadas. ' +
          'Debes revisarlas antes de activar otro periodo.'
        );
      }
    }

    // 3. Confirmar que todas las aulas existentes
    // tengan configuración para el nuevo periodo.
    const faltantes = await cliente.query(
      `SELECT COUNT(*)::INTEGER AS total
       FROM public.grados_secciones g
       WHERE NOT EXISTS (
         SELECT 1
         FROM public.periodo_secciones ps
         WHERE ps.id_periodo = $1
           AND ps.id_aula = g.id_aula
       )`,
      [id]
    );

    if (faltantes.rows[0].total > 0) {
      return cancelar(
        'El nuevo periodo no tiene todas las secciones configuradas.'
      );
    }

    // 4. Comprobar los turnos y capacidades
    // de las secciones habilitadas.
    const configuracion = await cliente.query(
      `SELECT
         COUNT(*)::INTEGER AS total,
         COUNT(*) FILTER (
           WHERE habilitada IS TRUE
         )::INTEGER AS habilitadas,
         COUNT(*) FILTER (
           WHERE habilitada IS TRUE
             AND (
               turno IS NULL
               OR turno NOT IN ('Mañana', 'Tarde')
               OR capacidad IS NULL
               OR capacidad < 1
               OR capacidad > 30
             )
         )::INTEGER AS incompletas
       FROM public.periodo_secciones
       WHERE id_periodo = $1`,
      [id]
    );

    const config = configuracion.rows[0];

    if (!config.total || !config.habilitadas) {
      return cancelar(
        'El periodo debe tener secciones habilitadas.'
      );
    }

    if (config.incompletas > 0) {
      return cancelar(
        'Configura el turno y la capacidad de todas ' +
        'las secciones habilitadas antes de activar el periodo.'
      );
    }

    // 5. Evitar activar un periodo con más
    // estudiantes aprobados que cupos disponibles.
    const exceso = await cliente.query(
      `SELECT ps.id_aula
       FROM public.periodo_secciones ps
       WHERE ps.id_periodo = $1
         AND (
           SELECT COUNT(DISTINCT s.id_alumno)
           FROM public.solicitudes_matricula s
           WHERE s.id_periodo = ps.id_periodo
             AND s.id_aula = ps.id_aula
             AND s.estado = 'aprobada'
         ) > ps.capacidad
       LIMIT 1`,
      [id]
    );

    if (exceso.rows.length) {
      return cancelar(
        'Hay una sección con matrículas superiores ' +
        'a su capacidad configurada.'
      );
    }

    // 6. Bloquear las configuraciones del año.
    await cliente.query(
      `SELECT id_aula
       FROM public.periodo_secciones
       WHERE id_periodo = $1
       ORDER BY id_aula
       FOR UPDATE`,
      [id]
    );

    // 7. Cerrar el periodo anterior y activar el nuevo.
    await cliente.query(
      `UPDATE public.periodos
       SET estado = 'Cerrado'
       WHERE estado = 'Activo'`
    );

    const actualizado = await cliente.query(
      `UPDATE public.periodos
       SET estado = 'Activo'
       WHERE id_periodo = $1
       RETURNING *`,
      [id]
    );

    // 8. Sincronizar la vista general de aulas.
    //
    // Estos valores representan el año activo.
    // El historial de todos los años sigue
    // conservándose en solicitudes_matricula
    // y periodo_secciones.
    await cliente.query(
      `UPDATE public.grados_secciones g
       SET
         turno = ps.turno,
         capacidad = ps.capacidad,
         matriculados = (
           SELECT COUNT(DISTINCT s.id_alumno)::INTEGER
           FROM public.solicitudes_matricula s
           WHERE s.id_periodo = $1
             AND s.id_aula = g.id_aula
             AND s.estado = 'aprobada'
         )
       FROM public.periodo_secciones ps
       WHERE ps.id_periodo = $1
         AND ps.id_aula = g.id_aula`,
      [id]
    );

    await cliente.query('COMMIT');
    enTransaccion = false;

    const periodo = actualizado.rows[0];

    return res.status(200).json({
      mensaje:
        'Periodo activado. Las matrículas anteriores se conservaron.',
      periodo,
      ...periodo
    });
  } catch (error) {
    if (cliente && enTransaccion) {
      await cliente.query('ROLLBACK').catch(console.error);
    }

    console.error('Error activando periodo:', error);

    return res.status(500).json({
      error: 'No se pudo activar el periodo académico.'
    });
  } finally {
    if (cliente) cliente.release();
  }
};

module.exports = {
  obtenerPeriodos,
  crearPeriodo,
  activarPeriodo
};
