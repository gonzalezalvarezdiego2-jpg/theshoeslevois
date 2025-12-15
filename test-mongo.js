const { MongoClient } = require('mongodb');

const uri = "mongodb+srv://Diegogonzalez19:Diego15062008@cluster0.m1ulm1o.mongodb.net/TheshoeslevoisDiego?appName=Cluster0";

async function test() {
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        console.log('✅ Conectado a MongoDB Atlas');
        
        // Listar bases de datos
        const databases = await client.db().admin().listDatabases();
        console.log('Bases de datos:', databases.databases.map(db => db.name));
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await client.close();
    }
}

test();