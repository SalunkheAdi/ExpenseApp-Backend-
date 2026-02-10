const axios = require('axios');

const API_URL = 'http://localhost:5001/auth';
const testUser = {
    email: 'adityalpu01@gmail.com', // Using an email that likely exists or was registered
    password: 'password123'
};

async function testFlow() {
    const email = `test.user.${Date.now()}@example.com`;
    const password = 'password123';
    const user = { name: 'Test Flow User', email, password };

    try {
        console.log(`🔹 Registering ${email}...`);
        const regRes = await axios.post(`${API_URL}/register`, user);
        console.log('✅ Registration Successful:', regRes.status);
    } catch (error) {
        console.error('❌ Registration Failed:', error.response ? error.response.data : error.message);
        return;
    }

    try {
        console.log('🔹 Attempting Login...');
        const loginRes = await axios.post(`${API_URL}/login`, { email, password });
        console.log('✅ Login Successful:', loginRes.status);
        console.log('User:', loginRes.data.user.email);
        console.log('Has Token?', !!loginRes.headers['set-cookie']);
    } catch (error) {
        console.error('❌ Login Failed:', error.response ? error.response.data : error.message);
    }
}

testFlow();
