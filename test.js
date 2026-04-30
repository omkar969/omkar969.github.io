const fs = require('fs');
let GEMINI_API_KEY = "";
try {
    const envFile = fs.readFileSync('.env', 'utf8');
    const match = envFile.match(/GEMINI_API_KEY="?(.*?)"?(\n|$)/);
    if (match) GEMINI_API_KEY = match[1];
} catch(e) {
    console.error("Could not read .env file", e);
}

async function test() {
    const payload = {
        contents: [{ role: "user", parts: [{ text: "Hello" }] }]
    };

    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        console.log(JSON.stringify(data, null, 2));
    } catch (e) {
        console.error("Fetch failed:", e);
    }
}

test();
