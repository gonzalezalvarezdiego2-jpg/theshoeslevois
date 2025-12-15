const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use(express.static(__dirname));

// Conexión a MongoDB
let db;
let mongoClient;

async function connectToMongoDB() {
    try {
        console.log('🔗 Intentando conectar a MongoDB...');
        
        const mongoURI = process.env.MONGODB_URI || 
                        process.env.DATABASE_URL || 
                        'mongodb://localhost:27017/theshoeslevois';
        
        console.log('📡 URI de MongoDB configurada:', !!mongoURI);
        
        if (!mongoURI) {
            console.log('⚠️  Sin URI de MongoDB, usando modo sin BD');
            return false;
        }
        
        const client = new MongoClient(mongoURI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 5000,
        });
        
        await client.connect();
        console.log('✅ Conectado a MongoDB');
        
        // Nombre de la base de datos
        let dbName = 'theshoeslevois';
        if (mongoURI.includes('mongodb+srv://')) {
            const parts = mongoURI.split('/');
            if (parts.length > 3) {
                const lastPart = parts[parts.length - 1];
                dbName = lastPart.split('?')[0] || 'theshoeslevois';
            }
        }
        
        db = client.db(dbName);
        mongoClient = client;
        
        console.log(`📊 Usando base de datos: ${dbName}`);
        
        return true;
        
    } catch (error) {
        console.error('❌ Error conectando a MongoDB:', error.message);
        return false;
    }
}

// Ruta de salud
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        database: db ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

// Obtener todos los productos
app.get('/api/productos', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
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
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
        const producto = await db.collection('productos').findOne({ 
            _id: new ObjectId(req.params.id) 
        });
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
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
        const producto = req.body;
        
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
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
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

// Actualizar stock
app.put('/api/productos/:id/stock', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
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
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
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

// Login cliente
app.post('/api/clientes/login-alt', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
        
        const { telefono, direccion } = req.body;
        
        if (!telefono || !direccion) {
            return res.status(400).json({ error: 'Teléfono y dirección son requeridos' });
        }
        
        const cliente = await db.collection('clientes').findOne({
            telefono: telefono.toString().trim()
        });
        
        if (!cliente) {
            return res.status(400).json({ error: 'Cliente no encontrado' });
        }
        
        const direccionBD = cliente.direccion ? cliente.direccion.toLowerCase().trim() : '';
        const direccionIngresada = direccion.toLowerCase().trim();
        
        if (direccionBD.includes(direccionIngresada) || direccionIngresada.includes(direccionBD)) {
            res.json(cliente);
        } else {
            return res.status(400).json({ error: 'Dirección incorrecta' });
        }
        
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener todos los clientes
app.get('/api/clientes', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
        const clientes = await db.collection('clientes').find().toArray();
        res.json(clientes);
    } catch (error) {
        console.error('Error obteniendo clientes:', error);
        res.status(500).json({ error: 'Error al obtener clientes' });
    }
});

// Registrar cliente
app.post('/api/clientes', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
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

// Guardar historial
app.post('/api/historial', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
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

// Obtener historial
app.get('/api/historial/:clienteId', async (req, res) => {
    try {
        if (!db) {
            return res.status(503).json({ error: 'Base de datos no disponible' });
        }
        const historial = await db.collection('historial')
            .find({ clienteId: req.params.clienteId })
            .toArray();
        res.json(historial);
    } catch (error) {
        console.error("Error obteniendo historial:", error);
        res.status(500).json({ error: "Error interno" });
    }
});

// Ruta principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Servir otras páginas
app.get('/:page', (req, res) => {
    const page = req.params.page;
    const validPages = ['login-alt', 'login', 'registro', 'panel'];
    
    if (validPages.includes(page)) {
        res.sendFile(path.join(__dirname, `${page}.html`));
    } else {
        res.status(404).send('Página no encontrada');
    }
});

// Ruta de prueba
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'API funcionando',
        database: db ? 'conectada' : 'no conectada'
    });
});

// Manejar rutas no encontradas
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Iniciar servidor
async function startServer() {
    console.log('🚀 Iniciando servidor...');
    await connectToMongoDB();
    
    app.listen(PORT, () => {
        console.log(`=================================`);
        console.log(`✅ Servidor The Shoes Levois`);
        console.log(`📡 Puerto: ${PORT}`);
        console.log(`🌍 URL: http://localhost:${PORT}`);
        console.log(`🗄️  BD: ${db ? 'Conectada' : 'No conectada'}`);
        console.log(`=================================`);
    });
}

startServer().catch(error => {
    console.error('❌ Error al iniciar servidor:', error);
    process.exit(1);
});