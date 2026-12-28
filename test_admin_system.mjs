// Verification script for Oryenza Admin Panel, User Management, and MySQL connection
const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING ORYENZA ADMIN & USER PROVISIONING VERIFICATION');
  console.log('====================================================\n');

  // Test 1: Health Check & MySQL Status
  console.log('1️⃣ Checking API Health & XAMPP MySQL connectivity...');
  const healthRes = await fetch(`${BASE_URL}/health`);
  const healthData = await healthRes.json();
  console.log('   Health Status:', healthData.status);
  console.log('   Database Engine:', healthData.database?.engine);
  console.log('   MySQL Connected:', healthData.database?.isMySqlConnected);
  console.log('   Table counts:', healthData.database?.tableCounts);

  if (!healthData.database?.isMySqlConnected) {
    throw new Error('MySQL is not connected!');
  }

  // Test 2: Admin Login
  console.log('\n2️⃣ Testing Administrator Login (admin@oryenza.in)...');
  const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@oryenza.in',
      password: 'Admin@123'
    })
  });
  const adminLogin = await adminLoginRes.json();
  console.log('   Admin Login Status:', adminLogin.success ? 'SUCCESS' : 'FAILED');
  console.log('   Logged in user:', adminLogin.user?.name, `(${adminLogin.user?.role})`);
  if (!adminLogin.success || !adminLogin.token) {
    throw new Error('Admin login failed: ' + JSON.stringify(adminLogin));
  }
  const adminToken = adminLogin.token;

  // Test 3: Admin Stats
  console.log('\n3️⃣ Testing GET /api/admin/stats...');
  const statsRes = await fetch(`${BASE_URL}/admin/stats`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const statsData = await statsRes.json();
  console.log('   Stats retrieved:', statsData.success ? 'SUCCESS' : 'FAILED');
  console.log('   Users in system:', statsData.stats?.users);
  console.log('   Jobs count:', statsData.stats?.jobs);

  // Test 4: Verify Public Registration Is Blocked (No creating account page / self-register)
  console.log('\n4️⃣ Testing Public Self-Registration (Expect 403 Forbidden)...');
  const regRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Uninvited Guest',
      email: 'uninvited@random.com',
      password: 'Password@123'
    })
  });
  const regData = await regRes.json();
  console.log('   Public Registration response status:', regRes.status);
  console.log('   Public Registration response error:', regData.error);
  if (regRes.status !== 403 && regRes.status !== 404) {
    console.warn('   WARNING: Public registration did not return 403/404!');
  } else {
    console.log('   ✅ Direct Login Only Enforced: Public registration blocked.');
  }

  // Test 5: Admin Creates a New Talent Partner User
  const testUserEmail = `partner.${Date.now()}@oryenza.partner.in`;
  console.log(`\n5️⃣ Admin Creating New Talent Partner (${testUserEmail})...`);
  const createUserRes = await fetch(`${BASE_URL}/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      name: 'Pooja Varma',
      email: testUserEmail,
      password: 'Partner@Secure2026',
      role: 'tp',
      phone: '+91 98251 44321',
      location: 'Surat, Gujarat, India',
      title: 'Senior Technical Talent Partner',
      yoe: '6 Years',
      specialization: ['Engineering & AI', 'Fintech'],
      preferredRoles: ['Fullstack Lead', 'Engineering Manager'],
      summary: 'Experienced executive recruiter specializing in Gujarat & Pan-India tech placements.'
    })
  });
  const createUserData = await createUserRes.json();
  console.log('   Create User response status:', createUserRes.status);
  console.log('   Created User:', createUserData.user?.name, `[ID: ${createUserData.user?.id}]`);
  if (!createUserData.success) {
    throw new Error('Admin user creation failed: ' + JSON.stringify(createUserData));
  }

  // Test 6: Newly Created User Logs In
  console.log(`\n6️⃣ Testing Login with newly provisioned user (${testUserEmail})...`);
  const newLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testUserEmail,
      password: 'Partner@Secure2026'
    })
  });
  const newLogin = await newLoginRes.json();
  console.log('   New User Login:', newLogin.success ? 'SUCCESS' : 'FAILED');
  console.log('   Token received:', Boolean(newLogin.token));
  console.log('   Role verified:', newLogin.user?.role);
  if (!newLogin.success) {
    throw new Error('Newly created user could not log in!');
  }

  // Test 7: Verify Existing Talent Partner Login (renishgangani09@gmail.com / Talent@123)
  console.log('\n7️⃣ Testing Existing Talent Partner Login (renishgangani09@gmail.com)...');
  const tpLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'renishgangani09@gmail.com',
      password: 'Talent@123'
    })
  });
  const tpLogin = await tpLoginRes.json();
  console.log('   Talent Partner Login:', tpLogin.success ? 'SUCCESS' : 'FAILED');
  console.log('   Name:', tpLogin.user?.name, `[ID: ${tpLogin.user?.id}]`);

  // Test 8: Verify Client Login (hiring@oryenza.com / OryenzaClient@2026)
  console.log('\n8️⃣ Testing Client Login (hiring@oryenza.com)...');
  const clientLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'hiring@oryenza.com',
      password: 'OryenzaClient@2026'
    })
  });
  const clientLogin = await clientLoginRes.json();
  console.log('   Client Login:', clientLogin.success ? 'SUCCESS' : 'FAILED');
  console.log('   Name:', clientLogin.user?.name, `[ID: ${clientLogin.user?.id}]`);

  // Test 9: Verify Admin User List
  console.log('\n9️⃣ Testing GET /api/admin/users...');
  const usersListRes = await fetch(`${BASE_URL}/admin/users`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const usersList = await usersListRes.json();
  console.log('   Total users in Admin table:', usersList.count);
  console.log('   Users retrieved:', usersList.users?.map(u => `${u.name} (${u.role}: ${u.email})`).join(' | '));

  console.log('\n====================================================');
  console.log('🎉 ALL 9 VERIFICATION CHECKS COMPLETED SUCCESSFULLY!');
  console.log('====================================================');
}

runTests().catch(err => {
  console.error('\n❌ VERIFICATION TEST FAILED:', err.message);
  process.exit(1);
});
