'use strict';

const express = require('express');
const router = express.Router();

const periodoController = require(
  '../controllers/periodoController'
);

const verificarToken = require(
  '../middleware/authMiddleware'
);

const permitirRoles = require(
  '../middleware/roleMiddleware'
);

// ==========================================
// CONSULTA PÚBLICA DE PERIODOS
// ==========================================

// Se mantiene pública para conservar
// la compatibilidad con el frontend.

router.get(
  '/',
  periodoController.obtenerPeriodos
);

// ==========================================
// OPERACIONES PROTEGIDAS
// ==========================================

// Las siguientes rutas requieren
// una sesión autenticada.

router.use(verificarToken);

// Crear un periodo académico.
// Acceso exclusivo del Administrador.

router.post(
  '/',
  permitirRoles('Administrador'),
  periodoController.crearPeriodo
);

// Activar un periodo académico.
// Acceso exclusivo del Administrador.

router.put(
  '/:id/activar',
  permitirRoles('Administrador'),
  periodoController.activarPeriodo
);

module.exports = router;