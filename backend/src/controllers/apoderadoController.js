
'use strict';

const db = require('../config/database');

// =====================================================
// SISTEMA DE MATRÍCULAS - SAN LUIS GONZAGA
// CONTROLADOR DE APODERADOS
// =====================================================

const limpiar = (valor) => {
  return typeof valor === 'string'
    ? valor.trim()
    : '';
};

// =====================================================
// 1. OBTENER APODERADOS
// =====================================================

const obtenerApoderados = async (req, res) => {
  try {
    const resultado = await db.query(`
      SELECT
        id_apoderado,
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        telefono,
        correo,
        direccion,
        fecha_registro
      FROM public.apoderados
      ORDER BY id_apoderado DESC
    `);

    return res.status(200).json(resultado.rows);

  } catch (error) {
    console.error(
      '[APODERADOS] Error al consultar:',
      error
    );

    return res.status(500).json({
      error: 'No se pudieron obtener los apoderados.'
    });
  }
};

// =====================================================
// 2. REGISTRAR APODERADO
// =====================================================

const crearApoderado = async (req, res) => {
  try {
    const datos = req.body || {};

    const nombres = limpiar(datos.nombres);
    const apellidos = limpiar(datos.apellidos);

    const tipo_documento = limpiar(
      datos.tipo_documento
    );

    const numero_documento = String(
      datos.numero_documento ?? ''
    ).trim().toUpperCase();

    const telefono = limpiar(datos.telefono);

    const correo = limpiar(
      datos.correo
    ).toLowerCase();

    const direccion = limpiar(datos.direccion);

    // -----------------------------------------
    // Validar datos obligatorios
    // -----------------------------------------

    if (
      !nombres ||
      !apellidos ||
      !tipo_documento ||
      !numero_documento
    ) {
      return res.status(400).json({
        error:
          'Completa los nombres, apellidos y documento del apoderado.'
      });
    }

    // -----------------------------------------
    // Validar número de documento
    // -----------------------------------------

    if (tipo_documento.toUpperCase() === 'DNI') {
      if (!/^\d{8}$/.test(numero_documento)) {
        return res.status(400).json({
          error: 'El DNI debe contener 8 dígitos.'
        });
      }
    } else if (
      !/^[A-Z0-9]{6,15}$/.test(numero_documento)
    ) {
      return res.status(400).json({
        error:
          'El número de documento no tiene un formato válido.'
      });
    }

    // -----------------------------------------
    // Validar teléfono, cuando se proporcione
    // -----------------------------------------

    if (
      telefono &&
      !/^\+?[\d\s-]{7,20}$/.test(telefono)
    ) {
      return res.status(400).json({
        error: 'El teléfono no tiene un formato válido.'
      });
    }

    // -----------------------------------------
    // Validar correo electrónico
    // -----------------------------------------

    if (
      correo &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    ) {
      return res.status(400).json({
        error: 'Ingresa un correo electrónico válido.'
      });
    }

    // -----------------------------------------
    // Comprobar si el documento ya existe
    // -----------------------------------------

    const existente = await db.query(
      `
        SELECT id_apoderado
        FROM public.apoderados
        WHERE numero_documento = $1
        LIMIT 1
      `,
      [numero_documento]
    );

    if (existente.rows.length > 0) {
      return res.status(409).json({
        error:
          'Ya existe un apoderado registrado con este documento.'
      });
    }

    // -----------------------------------------
    // Registrar en PostgreSQL
    // -----------------------------------------

    const resultado = await db.query(
      `
        INSERT INTO public.apoderados (
          nombres,
          apellidos,
          tipo_documento,
          numero_documento,
          telefono,
          correo,
          direccion
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `,
      [
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        telefono || null,
        correo || null,
        direccion || null
      ]
    );

    return res.status(201).json(resultado.rows[0]);

  } catch (error) {
    console.error(
      '[APODERADOS] Error al registrar:',
      error
    );

    if (error.code === '23505') {
      return res.status(409).json({
        error:
          'El apoderado ya existe o se encontró un dato duplicado.'
      });
    }

    return res.status(500).json({
      error: 'No se pudo registrar el apoderado.'
    });
  }
};

// =====================================================
// 3. DIRECTORIO INSTITUCIONAL DE APODERADOS
// =====================================================

const obtenerDirectorio = async (req, res) => {
  try {
    const resultado = await db.query(`
      SELECT
        p.id_apoderado,
        p.nombres,
        p.apellidos,
        p.tipo_documento,
        p.numero_documento,
        p.telefono,
        p.correo,
        p.direccion,
        p.fecha_registro,

        -- Determinar si posee cuenta vinculada
        EXISTS (
          SELECT 1
          FROM public.cuentas_apoderado ca
          WHERE ca.id_apoderado = p.id_apoderado
        ) AS tiene_cuenta,

        -- Número de estudiantes relacionados
        (
          SELECT COUNT(*)::INTEGER
          FROM public.alumno_apoderado aa
          WHERE aa.id_apoderado = p.id_apoderado
        ) AS total_estudiantes,

        -- Estudiantes y relaciones registradas
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id_alumno',
                  a.id_alumno,

                'nombre_estudiante',
                  CONCAT_WS(
                    ' ',
                    a.apellido_paterno,
                    a.apellido_materno,
                    a.primer_nombre,
                    a.segundo_nombre
                  ),

                'numero_documento',
                  a.numero_documento,

                'grado',
                  a.grado,

                'parentesco',
                  aa.parentesco,

                'es_responsable_principal',
                  aa.es_responsable_principal
              )
              ORDER BY
                a.apellido_paterno,
                a.primer_nombre
            )

            FROM public.alumno_apoderado aa

            INNER JOIN public.alumnos a
              ON a.id_alumno = aa.id_alumno

            WHERE aa.id_apoderado = p.id_apoderado
          ),
          '[]'::json
        ) AS estudiantes

      FROM public.apoderados p

      ORDER BY
        p.apellidos ASC,
        p.nombres ASC,
        p.id_apoderado ASC
    `);

    return res.status(200).json(resultado.rows);

  } catch (error) {
    console.error(
      '[APODERADOS] Error en directorio:',
      error
    );

    return res.status(500).json({
      error:
        'No se pudo obtener el directorio de apoderados.'
    });
  }
};

// =====================================================
// EXPORTACIONES
// =====================================================

module.exports = {
  obtenerApoderados,
  crearApoderado,
  obtenerDirectorio
};
