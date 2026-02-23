const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

const inspectDatabase = async () => {
    const client = await pool.connect();
    try {
        console.log('🔌 Connected to database...');
        
        // Check if database exists and what tables are in it
        const result = await client.query(`
            SELECT tablename, schemaname 
            FROM pg_tables 
            WHERE schemaname = 'public'
            ORDER BY tablename;
        `);
        
        if (result.rows.length === 0) {
            console.log('📭 No tables found in the database. Ready for fresh setup.');
        } else {
            console.log('📊 Existing tables found:');
            result.rows.forEach(row => {
                console.log(`  - ${row.schemaname}.${row.tablename}`);
            });
            
            // Check students table structure if it exists
            const studentsCheck = await client.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = 'students' AND table_schema = 'public'
                ORDER BY ordinal_position;
            `);
            
            if (studentsCheck.rows.length > 0) {
                console.log('\n👩‍🎓 Students table structure:');
                studentsCheck.rows.forEach(row => {
                    console.log(`  - ${row.column_name}: ${row.data_type}`);
                });
            }
        }
        
    } catch (error) {
        console.error('❌ Error inspecting database:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
};

inspectDatabase();