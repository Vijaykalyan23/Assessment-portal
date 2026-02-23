const { pool } = require('./config/db');
const admin = require('firebase-admin');

// Sample student data for NRIIT
const NRIIT_STUDENTS = [
    {
        full_name: 'Arjun Sharma', 
        email: 'arjun.sharma@nriit.edu.in',
        roll_number: 'NRIIT2024001',
        phone: '+91-9876543210',
        course: 'Computer Science Engineering',
        specialization: 'Software Development',
        resume_link: 'https://drive.google.com/file/d/sample-arjun-resume'
    },
    {
        full_name: 'Priya Patel',
        email: 'priya.patel@nriit.edu.in', 
        roll_number: 'NRIIT2024002',
        phone: '+91-9876543211',
        course: 'Information Technology',
        specialization: 'Web Development',
        resume_link: 'https://drive.google.com/file/d/sample-priya-resume'
    },
    {
        full_name: 'Rohit Kumar',
        email: 'rohit.kumar@nriit.edu.in',
        roll_number: 'NRIIT2024003', 
        phone: '+91-9876543212',
        course: 'Computer Science Engineering',
        specialization: 'Data Science',
        resume_link: 'https://drive.google.com/file/d/sample-rohit-resume'
    },
    {
        full_name: 'Sneha Reddy',
        email: 'sneha.reddy@nriit.edu.in',
        roll_number: 'NRIIT2024004',
        phone: '+91-9876543213', 
        course: 'Electronics and Communication',
        specialization: 'IoT Development',
        resume_link: 'https://drive.google.com/file/d/sample-sneha-resume'
    },
    {
        full_name: 'Vikash Singh',
        email: 'vikash.singh@nriit.edu.in',
        roll_number: 'NRIIT2024005',
        phone: '+91-9876543214',
        course: 'Computer Science Engineering', 
        specialization: 'Machine Learning',
        resume_link: 'https://drive.google.com/file/d/sample-vikash-resume'
    },
    {
        full_name: 'Ananya Gupta',
        email: 'ananya.gupta@nriit.edu.in',
        roll_number: 'NRIIT2024006',
        phone: '+91-9876543215',
        course: 'Information Technology',
        specialization: 'Cybersecurity',
        resume_link: 'https://drive.google.com/file/d/sample-ananya-resume'
    },
    {
        full_name: 'Karthik Nair', 
        email: 'karthik.nair@nriit.edu.in',
        roll_number: 'NRIIT2024007',
        phone: '+91-9876543216',
        course: 'Computer Science Engineering',
        specialization: 'Mobile App Development', 
        resume_link: 'https://drive.google.com/file/d/sample-karthik-resume'
    },
    {
        full_name: 'Meera Joshi',
        email: 'meera.joshi@nriit.edu.in', 
        roll_number: 'NRIIT2024008',
        phone: '+91-9876543217',
        course: 'Information Technology',
        specialization: 'Cloud Computing',
        resume_link: 'https://drive.google.com/file/d/sample-meera-resume'
    }
];

// Default password for all students (should be changed after first login)
const DEFAULT_PASSWORD = 'nriit@2024';

async function createNRIITStudents() {
    const client = await pool.connect();
    
    try {
        console.log('🚀 Starting NRIIT student creation process...\n');
        
        await client.query('BEGIN');
        
        // Ensure required tables exist
        await client.query(`
            ALTER TABLE students ADD COLUMN IF NOT EXISTS institute VARCHAR(255);
            ALTER TABLE students ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
            ALTER TABLE students ADD COLUMN IF NOT EXISTS address TEXT;
            ALTER TABLE students ADD COLUMN IF NOT EXISTS course VARCHAR(100);  
            ALTER TABLE students ADD COLUMN IF NOT EXISTS specialization VARCHAR(100);
            ALTER TABLE students ADD COLUMN IF NOT EXISTS resume_link VARCHAR(500);
        `);
        
        // Create institutes table if it doesn't exist
        await client.query(`
            CREATE TABLE IF NOT EXISTS institutes (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                display_name VARCHAR(255) NOT NULL,
                created_by VARCHAR(255) DEFAULT 'admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_active BOOLEAN DEFAULT true
            )
        `);
        
        // Create or update NRIIT institute
        await client.query(`
            INSERT INTO institutes (name, display_name, created_by) 
            VALUES ($1, $2, $3)
            ON CONFLICT (name) DO UPDATE SET 
                display_name = EXCLUDED.display_name,
                is_active = true
        `, ['nriit', 'NRIIT - National Research Institute of Information Technology', 'admin']);
        
        const createdStudents = [];
        
        for (const student of NRIIT_STUDENTS) {
            try {
                // Check if student already exists
                const existingStudent = await client.query(
                    'SELECT * FROM students WHERE email = $1 OR roll_number = $2',
                    [student.email, student.roll_number]
                );
                
                if (existingStudent.rows.length > 0) {
                    console.log(`⚠️  Student ${student.full_name} (${student.email}) already exists, skipping...`);
                    continue;
                }
                
                // Create Firebase user
                let firebaseUid;
                try {
                    const firebaseUser = await admin.auth().createUser({
                        email: student.email,
                        password: DEFAULT_PASSWORD,
                        displayName: student.full_name,
                        emailVerified: true
                    });
                    firebaseUid = firebaseUser.uid;
                    console.log(`✅ Created Firebase user for ${student.full_name}: ${firebaseUid}`);
                } catch (firebaseError) {
                    if (firebaseError.code === 'auth/email-already-exists') {
                        // Get existing Firebase user
                        const existingUser = await admin.auth().getUserByEmail(student.email);
                        firebaseUid = existingUser.uid;
                        console.log(`⚠️  Firebase user already exists for ${student.email}, using existing UID: ${firebaseUid}`);
                    } else {
                        console.error(`❌ Firebase error for ${student.email}:`, firebaseError.message);
                        // Generate a mock Firebase UID for database consistency
                        firebaseUid = `mock_${student.roll_number}_${Date.now()}`;
                        console.log(`⚠️  Using mock Firebase UID: ${firebaseUid}`);
                    }
                }
                
                // Insert student into database
                const result = await client.query(`
                    INSERT INTO students (
                        firebase_uid, full_name, email, roll_number, institute, 
                        phone, address, course, specialization, resume_link
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
                    RETURNING *
                `, [
                    firebaseUid,
                    student.full_name, 
                    student.email,
                    student.roll_number,
                    'nriit', // normalized institute name
                    student.phone,
                    null, // address - will be updated by student
                    student.course,
                    student.specialization,
                    student.resume_link
                ]);
                
                const newStudent = result.rows[0];
                createdStudents.push({
                    ...newStudent,
                    password: DEFAULT_PASSWORD
                });
                
                console.log(`✅ Created database record for ${student.full_name}`);
                
            } catch (error) {
                console.error(`❌ Error creating student ${student.full_name}:`, error.message);
            }
        }
        
        await client.query('COMMIT');
        
        console.log(`\n🎉 Successfully created ${createdStudents.length} NRIIT students!\n`);
        
        // Display login credentials
        console.log('📧 STUDENT LOGIN CREDENTIALS:');
        console.log('═'.repeat(80));
        console.log('| Name                    | Email                           | Password      | Roll Number   |');
        console.log('═'.repeat(80));
        
        createdStudents.forEach(student => {
            console.log(`| ${student.full_name.padEnd(23)} | ${student.email.padEnd(31)} | ${DEFAULT_PASSWORD.padEnd(13)} | ${student.roll_number.padEnd(13)} |`);
        });
        
        console.log('═'.repeat(80));
        console.log('\n📋 IMPORTANT NOTES:');
        console.log('• All students have the same default password: ' + DEFAULT_PASSWORD);
        console.log('• Students should change their password after first login');
        console.log('• Institute: NRIIT - National Research Institute of Information Technology'); 
        console.log('• Students can login using their email and password on the platform\n');
        
        return createdStudents;
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error creating NRIIT students:', error);
        throw error;
    } finally {
        client.release();
    }
}

// Run the script
if (require.main === module) {
    createNRIITStudents()
        .then(() => {
            console.log('✅ NRIIT student creation completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 Failed to create NRIIT students:', error);
            process.exit(1);
        });
}

module.exports = { createNRIITStudents, NRIIT_STUDENTS, DEFAULT_PASSWORD };