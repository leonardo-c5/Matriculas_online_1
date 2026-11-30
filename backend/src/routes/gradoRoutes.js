
const express = require('express');
const router = express.Router();

const gradoController = require('../controllers/gradoController');

const verificarToken = require('../middleware/authMiddleware');
const permitirRoles = require('../middleware/roleMiddleware');

// Consultar secciones
router.get(
  '/',
  gradoController.obtenerGrados
);

// Crear sección
router.post(
  '/',
  verificarToken,
  permitirRoles('Administrador'),
  gradoController.crearGrado
);

// Ruta antigua: responde HTTP 410
router.put(
  '/asignar',
  verificarToken,
  permitirRoles('Administrador', 'Secretaria'),
  gradoController.asignarVacante
);

// Editar sección
router.put(
  '/:id',
  verificarToken,
  permitirRoles('Administrador'),
  gradoController.actualizarGrado
);

module.exports = router;
