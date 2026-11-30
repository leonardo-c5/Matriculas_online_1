
'use strict';

const express = require('express');
const router = express.Router();

const apoderadoController = require(
  '../controllers/apoderadoController'
);

const verificarToken = require(
  '../middleware/authMiddleware'
);

const permitirRoles = require(
  '../middleware/roleMiddleware'
);

// ==========================================
// AUTENTICACIÓN OBLIGATORIA
// ==========================================

router.use(verificarToken);

// ==========================================
// DIRECTORIO INSTITUCIONAL
// Administrador y Secretaría
// ==========================================

router.get(
  '/directorio',
  permitirRoles('Administrador', 'Secretaria'),
  apoderadoController.obtenerDirectorio
);

// ==========================================
// CONSULTAR APODERADOS
// Administrador y Secretaría
// ==========================================

router.get(
  '/',
  permitirRoles('Administrador', 'Secretaria'),
  apoderadoController.obtenerApoderados
);

// ==========================================
// REGISTRAR APODERADO
// Administrador y Secretaría
// ==========================================

router.post(
  '/',
  permitirRoles('Administrador', 'Secretaria'),
  apoderadoController.crearApoderado
);

module.exports = router;
