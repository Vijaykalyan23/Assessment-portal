const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

const testFeatures = async () => {
    const client = await pool.connect();
    try {
        console.log('🔌 Connected to database...');
        
        // 1. Check if we have any existing tests
        console.log('\n📊 Checking existing tests...');
        const testsResult = await client.query(`
            SELECT 
                t.id,
                t.title,
                t.status,
                t.created_by,
                t.updated_by,
                t.created_at,
                t.updated_at,
                COUNT(q.id) as question_count
            FROM tests t
            LEFT JOIN questions q ON t.id = q.test_id
            GROUP BY t.id, t.title, t.status, t.created_by, t.updated_by, t.created_at, t.updated_at
            ORDER BY t.created_at DESC
            LIMIT 5
        `);
        
        if (testsResult.rows.length === 0) {
            console.log('❌ No tests found in database. Creating a sample test...');
            
            // Create a sample test for testing
            const newTestResult = await client.query(`
                INSERT INTO tests (title, description, duration, status, created_by, updated_by)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id, title
            `, [
                'Sample Test for Feature Testing',
                'This is a test created to verify the new Admin Dashboard features',
                60,
                'published',
                'admin@example.com',
                'admin@example.com'
            ]);
            
            const testId = newTestResult.rows[0].id;
            console.log(`✅ Created sample test with ID: ${testId}`);
            
            // Add sample questions
            const sampleQuestions = [
                {
                    text: 'What is 2 + 2?',
                    option_a: '3',
                    option_b: '4',
                    option_c: '5',
                    option_d: '6',
                    correct_answer: 'b'
                },
                {
                    text: 'What is the capital of France?',
                    option_a: 'Berlin',
                    option_b: 'Madrid',
                    option_c: 'Paris',
                    option_d: 'Rome',
                    correct_answer: 'c'
                }
            ];
            
            for (const q of sampleQuestions) {
                await client.query(`
                    INSERT INTO questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                `, [testId, q.text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_answer]);
            }
            
            console.log(`✅ Added ${sampleQuestions.length} sample questions`);
        } else {
            console.log(`✅ Found ${testsResult.rows.length} existing tests:`);
            testsResult.rows.forEach((test, index) => {
                console.log(`   ${index + 1}. "${test.title}" (ID: ${test.id}, Status: ${test.status}, Questions: ${test.question_count})`);
                console.log(`      Created by: ${test.created_by || 'N/A'} on ${new Date(test.created_at).toLocaleDateString()}`);
                console.log(`      Updated by: ${test.updated_by || 'N/A'} on ${new Date(test.updated_at).toLocaleDateString()}`);
            });
        }
        
        // 2. Verify metadata columns exist
        console.log('\n📋 Verifying metadata columns...');
        const columnsResult = await client.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'tests' AND table_schema = 'public' 
            AND column_name IN ('created_by', 'updated_by')
            ORDER BY column_name
        `);
        
        if (columnsResult.rows.length === 2) {
            console.log('✅ Metadata columns confirmed:');
            columnsResult.rows.forEach(col => {
                console.log(`   - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
            });
        } else {
            console.log('❌ Metadata columns missing or incomplete');
        }
        
        // 3. Test if we can get test data for admin attempt
        console.log('\n🎯 Testing admin attempt data retrieval...');
        const testForAttempt = await client.query(`
            SELECT 
                t.id,
                t.title,
                t.duration,
                COUNT(q.id) as total_questions
            FROM tests t
            LEFT JOIN questions q ON t.id = q.test_id
            WHERE t.status = 'published'
            GROUP BY t.id, t.title, t.duration
            HAVING COUNT(q.id) > 0
            LIMIT 1
        `);
        
        if (testForAttempt.rows.length > 0) {
            const test = testForAttempt.rows[0];
            console.log(`✅ Found attemptable test: "${test.title}" with ${test.total_questions} questions`);
            
            // Get the questions for this test
            const questionsResult = await client.query(`
                SELECT id, question_text, option_a, option_b, option_c, option_d, correct_answer
                FROM questions
                WHERE test_id = $1
                ORDER BY created_at ASC
                LIMIT 3
            `, [test.id]);
            
            console.log(`✅ Retrieved ${questionsResult.rows.length} questions for testing`);
            questionsResult.rows.forEach((q, index) => {
                console.log(`   ${index + 1}. ${q.question_text} (Answer: ${q.correct_answer})`);
            });
        } else {
            console.log('❌ No published tests with questions found for admin attempt testing');
        }
        
        console.log('\n🎉 Feature testing data verification complete!');
        console.log('\n📝 Summary of features to test in browser:');
        console.log('   1. ✅ Bulk Delete: Select multiple tests and use "Delete Selected" button');
        console.log('   2. ✅ Admin Attempt: Click "Attempt Exam" from test dropdown menu');
        console.log('   3. ✅ Test Metadata: Click "Creator Info" from test dropdown menu');
        
        console.log('\n🌐 Frontend URL: http://localhost:5174');
        console.log('🔗 Backend URL: http://localhost:5001');
        
    } catch (error) {
        console.error('❌ Error during feature testing:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
};

testFeatures();