
'use strict';

const express = require('express');
const router = express.Router();

const db = require('../config/database');

const matriculaController = require(
  '../controllers/matriculaController'
);

const verificarToken = require(
  '../middleware/authMiddleware'
);

const permitirRoles = require(
  '../middleware/roleMiddleware'
);

// =====================================================
// SISTEMA DE MATRÍCULAS
// I.E. EMBLEMÁTICA SAN LUIS GONZAGA - ICA
// =====================================================

// Todas las rutas requieren una sesión válida.
router.use(verificarToken);

// =====================================================
// 1. PORTAL DEL APODERADO
// =====================================================

// Consultar su información personal.
router.get(
  '/perfil',
  permitirRoles('Apoderado'),
  matriculaController.miPerfil
);

// Consultar únicamente sus propias solicitudes.
router.get(
  '/mias',
  permitirRoles('Apoderado'),
  matriculaController.misSolicitudes
);

// Registrar una nueva solicitud de matrícula.
router.post(
  '/enviar',
  permitirRoles('Apoderado'),
  matriculaController.registrarSolicitud
);

// =====================================================
// 2. AUDITORÍA DEL SISTEMA
// ACCESO EXCLUSIVO DEL ADMINISTRADOR
// =====================================================

// Consultar el historial real de las matrículas.
// No permite modificar ni eliminar movimientos.
router.get(
  '/auditoria',
  permitirRoles('Administrador'),
  async (req, res) => {
    try {
      const resultado = await db.query(`
        SELECT
          h.id_historial,
          h.id_solicitud,

          COALESCE(
            u.nombres,
            'Usuario no disponible'
          ) AS responsable,

          COALESCE(
            u.rol,
            'No disponible'
          ) AS rol,

          h.estado_anterior,
          h.estado_nuevo,
          h.observacion,
          h.fecha_cambio

        FROM public.historial_solicitud h

        LEFT JOIN public.usuarios u
          ON u.id_usuario = h.id_usuario

        ORDER BY
          h.fecha_cambio DESC NULLS LAST,
          h.id_historial DESC

        LIMIT 300
      `);

      return res.status(200).json(resultado.rows);

    } catch (error) {
      console.error(
        '[AUDITORIA] Error al consultar historial:',
        error
      );

      return res.status(500).json({
        error:
          'No se pudo obtener el historial de auditoría.'
      });
    }
  }
);

// =====================================================
// 3. GESTIÓN ADMINISTRATIVA DE MATRÍCULAS
// ADMINISTRADOR Y SECRETARÍA
// =====================================================

// Consultar todas las solicitudes.
router.get(
  '/',
  permitirRoles('Administrador', 'Secretaria'),
  matriculaController.obtenerSolicitudes
);

// Registrar una solicitud desde el área administrativa.
router.post(
  '/',
  permitirRoles('Administrador', 'Secretaria'),
  matriculaController.crearSolicitud
);

// Cambiar una solicitud a revisión u observada.
router.put(
  '/:id/revision',
  permitirRoles('Administrador', 'Secretaria'),
  matriculaController.revisarSolicitud
);

// =====================================================
// 4. VERIFICACIÓN DEL VÍNCULO FAMILIAR
// =====================================================

// Registrar la verificación de parentesco o tutela.
// La revisión de los documentos corresponde
// al personal autorizado.
router.put(
  '/:id/vinculo',
  permitirRoles('Administrador', 'Secretaria'),
  matriculaController.verificarVinculo
);

// =====================================================
// 5. APROBACIÓN DE MATRÍCULAS
// =====================================================

// Aprobar solicitud y asignar una sección.
// El controlador debe validar:
// - Vinculo verificado.
// - Requisitos documentales.
// - Periodo escolar.
// - Grado y turno.
// - Disponibilidad de vacantes.
router.put(
  '/:id/aprobar',
  permitirRoles('Administrador', 'Secretaria'),
  matriculaController.aprobarSolicitud
);

// =====================================================
// 6. RECHAZO DE SOLICITUDES
// =====================================================

// Rechazar una solicitud.
// El controlador valida y registra el motivo.
router.put(
  '/:id/rechazar',
  permitirRoles('Administrador', 'Secretaria'),
  matriculaController.rechazarSolicitud
);

// =====================================================
// EXPORTACIÓN
// =====================================================

module.exports = router;
