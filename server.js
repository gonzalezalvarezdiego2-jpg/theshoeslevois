const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const path = require('path');

const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config(); // Cargar variables de entorno

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*', // En producción, especifica tu dominio
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use(express.static(__dirname));

// Conexión a MongoDB
let db;

async function connectToMongoDB() {
    try {
        // URL para producción (Render) o desarrollo local
        const mongoURI = process.env.MONGODB_URI || 
                         process.env.MONGODB_URL || 
                         'mongodb://localhost:27017';
        
        const client = new MongoClient(mongoURI);
        await client.connect();
        
        // Nombre de la base de datos
        const dbName = process.env.DB_NAME || 'TheshoeslevoisDiego';
        db = client.db(dbName);
        
        console.log('✅ Conectado a MongoDB correctamente');
        console.log('📊 Base de datos:', dbName);
        
    } catch (error) {
        console.error('❌ Error conectando a MongoDB:', error);
        // No detener la aplicación en producción
        if (process.env.NODE_ENV === 'production') {
            console.log('⚠️  Continuando sin conexión a MongoDB');
        } else {
            throw error;
        }
    }
}

// ... el resto de tu código del server.js sigue igual ...

// Rutas de la API

// Obtener todos los productos
app.get('/api/productos', async (req, res) => {
    try {
        const productos = await db.collection('productos').find().toArray();
        res.json(productos);
    } catch (error) {
        console.error('Error obteniendo productos:', error);
        res.status(500).json({ error: 'Error al obtener productos' });
    }
});

// Obtener un producto por ID
app.get('/api/productos/:id', async (req, res) => {
    try {
        const producto = await db.collection('productos').findOne({ _id: new ObjectId(req.params.id) });
        if (!producto) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        res.json(producto);
    } catch (error) {
        console.error('Error obteniendo producto:', error);
        res.status(500).json({ error: 'Error al obtener producto' });
    }
});

// Crear un nuevo producto
app.post('/api/productos', async (req, res) => {
    try {
        const producto = req.body;
        
        // Validaciones básicas
        if (!producto.nombre || !producto.marca || !producto.precio) {
            return res.status(400).json({ error: 'Faltan campos obligatorios' });
        }
        
        const result = await db.collection('productos').insertOne(producto);
        res.status(201).json({ 
            _id: result.insertedId,
            ...producto
        });
    } catch (error) {
        console.error('Error creando producto:', error);
        res.status(500).json({ error: 'Error al crear producto' });
    }
});

// Actualizar un producto
app.put('/api/productos/:id', async (req, res) => {
    try {
        const result = await db.collection('productos').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: req.body }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        
        res.json({ message: 'Producto actualizado correctamente' });
    } catch (error) {
        console.error('Error actualizando producto:', error);
        res.status(500).json({ error: 'Error al actualizar producto' });
    }
});

// Actualizar stock de un producto
app.put('/api/productos/:id/stock', async (req, res) => {
    try {
        const { stock } = req.body;
        
        if (stock === undefined || stock < 0) {
            return res.status(400).json({ error: 'Stock inválido' });
        }
        
        const result = await db.collection('productos').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: { stock: stock } }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        
        res.json({ message: 'Stock actualizado correctamente' });
    } catch (error) {
        console.error('Error actualizando stock:', error);
        res.status(500).json({ error: 'Error al actualizar stock' });
    }
});

// Eliminar un producto
app.delete('/api/productos/:id', async (req, res) => {
    try {
        const result = await db.collection('productos').deleteOne({ 
            _id: new ObjectId(req.params.id) 
        });
        
        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        
        res.json({ message: 'Producto eliminado correctamente' });
    } catch (error) {
        console.error('Error eliminando producto:', error);
        res.status(500).json({ error: 'Error al eliminar producto' });
    }
});

app.post('/api/clientes/login', async (req, res) => {
    const { telefono, cp } = req.body;

    try {
        const cliente = await db.collection('clientes').findOne({ telefono, cp });

        if (!cliente) {
            return res.status(400).json({ error: "Datos incorrectos" });
        }

        res.json(cliente);

    } catch (error) {
        console.error("Error en login:", error);
        res.status(500).json({ error: "Error interno" });
    }
});
// Ruta de login con teléfono y dirección
app.post('/api/clientes/login-alt', async (req, res) => {
    try {
        const { telefono, direccion } = req.body;
        
        console.log('📞 Intento de login con:', { telefono, direccion });
        
        if (!telefono || !direccion) {
            return res.status(400).json({ error: 'Teléfono y dirección son requeridos' });
        }
        
        // Limpiar teléfono (solo números)
        const telefonoLimpio = telefono.toString().replace(/\D/g, '');
        
        console.log('🔍 Buscando cliente con teléfono limpio:', telefonoLimpio);
        
        // OPCIÓN 1: Método más simple - obtener todos y filtrar
        const todosClientes = await db.collection('clientes').find({}).toArray();
        
        // Buscar cliente cuyo teléfono (limpio) coincida
        const cliente = todosClientes.find(c => {
            const telCliente = c.telefono.toString().replace(/\D/g, '');
            return telCliente === telefonoLimpio;
        });
        
        if (!cliente) {
            console.log('❌ Cliente no encontrado por teléfono');
            return res.status(400).json({ error: 'Teléfono incorrecto' });
        }
        
        console.log('✅ Cliente encontrado por teléfono:', cliente.nombre);
        console.log('📭 Dirección en BD:', cliente.direccion);
        console.log('📭 Dirección ingresada:', direccion);
        
        // Verificar dirección (más flexible)
        const direccionBD = cliente.direccion ? 
            cliente.direccion.toLowerCase().trim().replace(/\s+/g, ' ') : '';
        const direccionIngresada = direccion.toLowerCase().trim().replace(/\s+/g, ' ');
        
        // Coincidencia más flexible
        const direccionBDNormalizada = direccionBD.replace(/[^a-z0-9]/g, '');
        const direccionIngresadaNormalizada = direccionIngresada.replace(/[^a-z0-9]/g, '');
        
        if (direccionBDNormalizada.includes(direccionIngresadaNormalizada) || 
            direccionIngresadaNormalizada.includes(direccionBDNormalizada)) {
            console.log('✅ Login exitoso para:', cliente.nombre);
            res.json(cliente);
        } else {
            console.log('❌ Dirección no coincide');
            console.log('Normalizada BD:', direccionBDNormalizada);
            console.log('Normalizada ingresada:', direccionIngresadaNormalizada);
            return res.status(400).json({ error: 'Dirección incorrecta' });
        }
        
    } catch (error) {
        console.error('💥 Error en login-alt:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});
// Agrega esto también, para probar con GET desde el navegador
app.get('/api/clientes/login-alt-test', (req, res) => {
    console.log("✅ Ruta GET de prueba accedida");
    res.json({
        message: "GET funciona correctamente",
        timestamp: new Date().toISOString()
    });
});
// Agrega esta ruta también (antes o después de la ruta login-alt):
app.get('/api/clientes/all', async (req, res) => {
    try {
        const clientes = await db.collection('clientes').find({}).toArray();
        res.json(clientes);
    } catch (error) {
        console.error('Error obteniendo clientes:', error);
        res.status(500).json({ error: 'Error al obtener clientes' });
    }
});

// Obtener todos los clientes
app.get('/api/clientes', async (req, res) => {
    try {
        const clientes = await db.collection('clientes').find().toArray();
        res.json(clientes);
    } catch (error) {
        console.error('Error obteniendo clientes:', error);
        res.status(500).json({ error: 'Error al obtener clientes' });
    }
});

// Registrar un cliente
app.post('/api/clientes', async (req, res) => {
    try {
        const cliente = req.body;

        if (!cliente.nombre || !cliente.apellidos || !cliente.cp || !cliente.telefono || !cliente.direccion) {
            return res.status(400).json({ error: 'Todos los campos son obligatorios' });
        }

        const result = await db.collection('clientes').insertOne(cliente);

        res.status(201).json({
            _id: result.insertedId,
            ...cliente
        });

    } catch (error) {
        console.error('Error registrando cliente:', error);
        res.status(500).json({ error: 'Error al registrar cliente' });
    }
});
// Ruta para ver todos los clientes (debug)
app.get('/api/clientes/debug', async (req, res) => {
    try {
        const clientes = await db.collection('clientes').find({}).toArray();
        
        const clientesConTelLimpio = clientes.map(c => ({
            ...c,
            telefonoOriginal: c.telefono,
            telefonoLimpio: c.telefono.toString().replace(/\D/g, '')
        }));
        
        res.json(clientesConTelLimpio);
    } catch (error) {
        console.error('Error obteniendo clientes debug:', error);
        res.status(500).json({ error: 'Error al obtener clientes' });
    }
});
// Guardar compra en historial
app.post('/api/historial', async (req, res) => {
    try {
        const compra = req.body;

        compra.fecha = new Date();

        const result = await db.collection('historial').insertOne(compra);

        res.status(201).json({
            _id: result.insertedId,
            ...compra
        });

    } catch (error) {
        console.error("Error guardando historial:", error);
        res.status(500).json({ error: "Error interno" });
    }
});

app.get('/api/historial/:clienteId', async (req, res) => {
    try {
        const historial = await db.collection('historial')
            .find({ clienteId: req.params.clienteId })
            .toArray();

        res.json(historial);

    } catch (error) {
        console.error("Error obteniendo historial:", error);
        res.status(500).json({ error: "Error interno" });
    }
});
// Ruta de prueba para verificar que la API funciona
app.get('/api', (req, res) => {
    res.json({
        message: 'API de The Shoes Levois funcionando correctamente',
        endpoints: {
            getAll: 'GET /api/productos',
            getOne: 'GET /api/productos/:id',
            create: 'POST /api/productos',
            update: 'PUT /api/productos/:id',
            updateStock: 'PUT /api/productos/:id/stock',
            delete: 'DELETE /api/productos/:id'
        }
    });
});

// Manejar rutas no encontradas
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});
// Ruta principal - servir el HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});
// Manejo de errores
app.use((error, req, res, next) => {
    console.error('Error del servidor:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
});

// Iniciar servidor
app.listen(PORT, async () => {
    console.log(`=================================`);
    console.log(`🚀 Servidor The Shoes Levois`);
    console.log(`📡 Ejecutándose en: http://localhost:${PORT}`);
    console.log(`🗄️  Base de datos: ${dbName}`);
    console.log(`=================================`);
    await connectToMongoDB();
});