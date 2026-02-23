const { pool } = require('./config/db');

async function verifyNRIITStudents() {
    try {
        console.log('🔍 Verifying NRIIT students in database...\n');
        
        // Get all NRIIT students
        const result = await pool.query(`
            SELECT 
                s.id,
                s.full_name,
                s.email, 
                s.roll_number,
                s.institute,
                s.phone,
                s.course,
                s.specialization,
                s.created_at,
                i.display_name as institute_display_name
            FROM students s
            LEFT JOIN institutes i ON s.institute = i.name
            WHERE s.institute = 'nriit'
            ORDER BY s.roll_number
        `);
        
        if (result.rows.length === 0) {
            console.log('❌ No NRIIT students found in database');
            return;
        }
        
        console.log(`✅ Found ${result.rows.length} NRIIT students:\n`);
        
        // Display detailed information
        console.log('📋 NRIIT STUDENT DATABASE RECORDS:');
        console.log('═'.repeat(120));
        console.log('| ID | Name                    | Email                           | Roll Number   | Course                    | Specialization            |');
        console.log('═'.repeat(120));
        
        result.rows.forEach(student => {
            console.log(`| ${String(student.id).padEnd(2)} | ${student.full_name.padEnd(23)} | ${student.email.padEnd(31)} | ${student.roll_number.padEnd(13)} | ${(student.course || 'N/A').padEnd(25)} | ${(student.specialization || 'N/A').padEnd(25)} |`);
        });
        
        console.log('═'.repeat(120));
        
        // Show institute information
        if (result.rows.length > 0) {
            console.log(`\n🏫 Institute: ${result.rows[0].institute_display_name || 'NRIIT'}`);
            console.log(`📧 Email Domain: @nriit.edu.in`);
            console.log(`🔐 Default Password: nriit@2024`);
        }
        
        // Show summary statistics
        const courses = [...new Set(result.rows.map(s => s.course).filter(Boolean))];
        const specializations = [...new Set(result.rows.map(s => s.specialization).filter(Boolean))];
        
        console.log('\n📊 SUMMARY STATISTICS:');
        console.log(`• Total Students: ${result.rows.length}`);
        console.log(`• Courses: ${courses.join(', ')}`);
        console.log(`• Specializations: ${specializations.join(', ')}`);
        
        console.log('\n🚀 Students are ready to login and take assessments!');
        
        return result.rows;
        
    } catch (error) {
        console.error('❌ Error verifying NRIIT students:', error);
        throw error;
    }
}

// Run verification if script is executed directly
if (require.main === module) {
    verifyNRIITStudents()
        .then(() => {
            console.log('\n✅ Verification completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 Verification failed:', error);
            process.exit(1);
        });
}

module.exports = { verifyNRIITStudents };