
const express = require('express');
const multer = require('multer');

const router = express.Router();

const documentoController = require(
  '../controllers/documentoController'
);

const verificarToken = require(
  '../middleware/authMiddleware'
);

const permitirRoles = require(
  '../middleware/roleMiddleware'
);

// ==========================================
// CONFIGURACIÓN DE ARCHIVOS
// ==========================================

const subida = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 3 * 1024 * 1024,
    files: 1
  },

  fileFilter: (req, file, cb) => {
    const permitidos = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];

    if (!permitidos.includes(file.mimetype)) {
      return cb(
        new Error('Adjunta únicamente PDF, JPG o PNG.')
      );
    }

    cb(null, true);
  }
}).single('archivo');

const recibirArchivo = (req, res, next) => {
  subida(req, res, (error) => {
    if (!error) return next();

    return res.status(
      error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    ).json({
      error: error.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo supera el límite de 3 MB.'
        : error.message || 'No se pudo recibir el archivo.'
    });
  });
};

// ==========================================
// TODAS LAS RUTAS REQUIEREN JWT
// ==========================================

router.use(verificarToken);

// ==========================================
// PERSONAL ADMINISTRATIVO
// ==========================================

// Consultar expedientes documentales
router.get(
  '/',
  permitirRoles('Administrador', 'Secretaria'),
  documentoController.obtenerDocumentos
);

// Revisar y actualizar el estado documental
router.put(
  '/:id/estado',
  permitirRoles('Administrador', 'Secretaria'),
  documentoController.actualizarDocumento
);

// ==========================================
// APODERADO
// ==========================================

// Consultar sus propios documentos
router.get(
  '/mios',
  permitirRoles('Apoderado'),
  documentoController.misDocumentos
);

// ==========================================
// CARGA DE DOCUMENTOS
// ==========================================

router.post(
  '/cargar',
  permitirRoles(
    'Administrador',
    'Secretaria',
    'Apoderado'
  ),
  recibirArchivo,
  documentoController.cargarDocumento
);

// ==========================================
// DESCARGA PROTEGIDA
// ==========================================

router.get(
  '/:id/archivo',
  permitirRoles(
    'Administrador',
    'Secretaria',
    'Apoderado'
  ),
  documentoController.descargarDocumento
);

module.exports = router;
