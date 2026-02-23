const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

const addMetadataColumns = async () => {
    const client = await pool.connect();
    try {
        console.log('🔌 Connected to database...');
        
        // Add created_by and updated_by columns to tests table
        console.log('📝 Adding metadata columns to tests table...');
        
        await client.query(`
            ALTER TABLE tests 
            ADD COLUMN IF NOT EXISTS created_by VARCHAR(255) DEFAULT 'admin',
            ADD COLUMN IF NOT EXISTS updated_by VARCHAR(255) DEFAULT 'admin';
        `);
        
        console.log('✅ Successfully added created_by and updated_by columns to tests table');
        
        // Update existing records to have proper metadata
        const updateResult = await client.query(`
            UPDATE tests 
            SET created_by = 'admin', updated_by = 'admin'
            WHERE created_by IS NULL OR updated_by IS NULL;
        `);
        
        console.log(`✅ Updated ${updateResult.rowCount} existing test records with default metadata`);
        
        // Verify the columns were added
        const columnsCheck = await client.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'tests' AND table_schema = 'public' 
            AND column_name IN ('created_by', 'updated_by')
            ORDER BY column_name;
        `);
        
        if (columnsCheck.rows.length === 2) {
            console.log('✅ Metadata columns confirmed in tests table:');
            columnsCheck.rows.forEach(row => {
                console.log(`  - ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable}, default: ${row.column_default})`);
            });
        } else {
            console.log('❌ Not all metadata columns found after addition');
        }
        
    } catch (error) {
        console.error('❌ Error adding metadata columns:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
};

addMetadataColumns();