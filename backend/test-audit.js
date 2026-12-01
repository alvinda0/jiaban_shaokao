/**
 * Quick test untuk audit log system
 * Run: node test-audit.js
 */

const http = require('http');

// Test 1: Create public order (tanpa login) - akan tercatat sebagai "customer"
function testPublicOrder() {
  console.log('\n=== TEST 1: Public Order (No Login) ===');
  
  const data = JSON.stringify({
    store_id: 1,
    table_id: 1,
    order_type: 'dine_in',
    customer_name: 'Budi',
    items: [
      { product_id: 1, qty: 2 }
    ]
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/orders',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length,
      'User-Agent': 'Chrome/120.0'
    }
  };

  const req = http.request(options, (res) => {
    let responseData = '';
    res.on('data', (chunk) => { responseData += chunk; });
    res.on('end', () => {
      console.log('Response Status:', res.statusCode);
      console.log('✓ Public order created (akan tercatat sebagai "customer")');
    });
  });

  req.on('error', (error) => {
    console.error('Error:', error.message);
  });

  req.write(data);
  req.end();
}

// Test 2: Cek audit logs untuk melihat customer
function testViewAuditLogs() {
  console.log('\n=== TEST 2: View Audit Logs (dengan token admin) ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/audit-logs?username=customer&resourceType=orders&limit=10',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer YOUR_ADMIN_TOKEN_HERE'
    }
  };

  const req = http.request(options, (res) => {
    let responseData = '';
    res.on('data', (chunk) => { responseData += chunk; });
    res.on('end', () => {
      console.log('Response Status:', res.statusCode);
      if (res.statusCode === 200) {
        try {
          const logs = JSON.parse(responseData);
          console.log('\n✓ Customer Orders:');
          logs.data.forEach(log => {
            console.log(`  - ${log.username} (${log.device_type}) ${log.ip_address}`);
            console.log(`    Action: ${log.action} | Resource: ${log.resource_type}`);
            console.log(`    Time: ${log.created_at}\n`);
          });
        } catch (e) {
          console.log('Response:', responseData);
        }
      }
    });
  });

  req.on('error', (error) => {
    console.error('Error:', error.message);
  });

  req.end();
}

// Test 3: Filter by IP address
function testFilterByIP() {
  console.log('\n=== TEST 3: Filter Audit Logs by IP Address ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/audit-logs/ip/127.0.0.1?limit=10',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer YOUR_ADMIN_TOKEN_HERE'
    }
  };

  const req = http.request(options, (res) => {
    let responseData = '';
    res.on('data', (chunk) => { responseData += chunk; });
    res.on('end', () => {
      console.log('Response Status:', res.statusCode);
      if (res.statusCode === 200) {
        try {
          const logs = JSON.parse(responseData);
          console.log(`\n✓ Found ${logs.data.length} records from IP`);
          console.log(`  IP: ${logs.ipAddress}`);
        } catch (e) {
          console.log('Response:', responseData);
        }
      }
    });
  });

  req.on('error', (error) => {
    console.error('Error:', error.message);
  });

  req.end();
}

// Run tests
console.log('🚀 Audit Log System Tests\n');
console.log('Prerequisites:');
console.log('1. Database migration sudah dijalankan');
console.log('2. Server running di localhost:3000');
console.log('3. Untuk test 2 & 3: ganti YOUR_ADMIN_TOKEN_HERE dengan token admin\n');

testPublicOrder();

setTimeout(() => {
  testViewAuditLogs();
}, 1000);

setTimeout(() => {
  testFilterByIP();
}, 2000);

console.log('\n💡 Tips:');
console.log('- Lihat database directly: SELECT * FROM audit_logs WHERE username = \'customer\';');
console.log('- Check device detection: SELECT DISTINCT device_type FROM audit_logs;');
console.log('- View all actions: SELECT action, COUNT(*) FROM audit_logs GROUP BY action;');
