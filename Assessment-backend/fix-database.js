const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

const fixDatabase = async () => {
    const client = await pool.connect();
    try {
        console.log('🔌 Connected to database...');
        
        // Add the missing resume_link column to students table
        console.log('📝 Adding missing resume_link column to students table...');
        await client.query(`
            ALTER TABLE students 
            ADD COLUMN IF NOT EXISTS resume_link VARCHAR(500);
        `);
        
        console.log('✅ Successfully added resume_link column');
        
        // Verify the column was added
        const studentsCheck = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'students' AND table_schema = 'public' AND column_name = 'resume_link';
        `);
        
        if (studentsCheck.rows.length > 0) {
            console.log('✅ Resume_link column confirmed in students table');
        } else {
            console.log('❌ Resume_link column not found after addition');
        }
        
    } catch (error) {
        console.error('❌ Error fixing database:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
};

fixDatabase();