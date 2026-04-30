const GEMINI_API_KEY = "AIzaSyDZ3w8Gaj2xgw8DB7_WM43sPqzjCofQK84";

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
