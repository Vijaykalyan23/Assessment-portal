const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

const checkSchema = async () => {
    const client = await pool.connect();
    try {
        console.log('🔍 Checking questions table structure...');
        
        const result = await client.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns 
            WHERE table_name = 'questions' AND table_schema = 'public' 
            ORDER BY ordinal_position
        `);
        
        console.log('Questions table columns:');
        result.rows.forEach(row => {
            console.log(`  - ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
        });
        
        // Check for correct answer column variations
        const correctAnswerColumn = result.rows.find(row => 
            row.column_name.includes('correct') || 
            row.column_name.includes('answer') ||
            row.column_name.includes('solution')
        );
        
        if (correctAnswerColumn) {
            console.log(`✅ Found answer column: ${correctAnswerColumn.column_name}`);
        } else {
            console.log('❌ No correct answer column found');
        }
        
        // Sample a question to see the data structure
        const sampleResult = await client.query('SELECT * FROM questions LIMIT 1');
        if (sampleResult.rows.length > 0) {
            console.log('\n📄 Sample question structure:');
            console.log(JSON.stringify(sampleResult.rows[0], null, 2));
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
};

checkSchema();