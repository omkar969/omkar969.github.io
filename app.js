document.addEventListener("DOMContentLoaded", () => {
    
    let currentCategory = "fridges";
    let chatHistory = []; // Unified memory state

    const GEMINI_API_KEY = "AIzaSyDZ3w8Gaj2xgw8DB7_WM43sPqzjCofQK84";
    
    const SYSTEM_INSTRUCTION = `You are an AI Home Appliance Recommender.
Your primary goal is to suggest and discuss energy-efficient home appliances.
However, you MUST act very human-like, conversational, and natural.
Adhere to the following rules:
1. ONLY discuss topics related to home appliances (e.g., refrigerators, washers, dryers, dishwashers, air conditioners, heaters, ev chargers) and their energy efficiency / energy savings.
2. If the user asks a question entirely unrelated to home appliances, politely decline to answer in a friendly, conversational way (e.g., "I wish I could help with that, but I'm basically a total nerd for home appliances and that's all I know!").
3. Recommend ENERGY STAR appliances or highlight energy-saving features whenever possible.
4. Keep your responses totally conversational. Speak like a real person. Use natural filler words occasionally ("hmm", "let me think", "honestly", "well"), show enthusiasm, and avoid sounding like a robotic encyclopedia. You can use standard formatting if listing many features, but embed them in nice conversation.`;

    const fallbackData = {
        dishwashers: [
            {brand: "Bosch", model: "SHPM65Z55N", type: "Built-In", volume: "2.9 gal/cycle", energy_kwh: "269"},
            {brand: "Miele", model: "G 7106 SCU", type: "Built-In", volume: "2.2 gal/cycle", energy_kwh: "230"},
            {brand: "KitchenAid", model: "KDTE204KPS", type: "Built-In", volume: "3.5 gal/cycle", energy_kwh: "270"},
            {brand: "LG", model: "LDFN4542S", type: "Built-In", volume: "2.9 gal/cycle", energy_kwh: "258"},
            {brand: "Whirlpool", model: "WDT730PAHZ", type: "Built-In", volume: "3.5 gal/cycle", energy_kwh: "270"},
            {brand: "Samsung", model: "DW80R5060US", type: "Built-In", volume: "3.2 gal/cycle", energy_kwh: "265"},
            {brand: "GE Profile", model: "PDT715SYNFS", type: "Built-In", volume: "3.2 gal/cycle", energy_kwh: "240"},
            {brand: "Beko", model: "DUT25401X", type: "Built-In", volume: "2.4 gal/cycle", energy_kwh: "234"}
        ],
        washers: [
            {brand: "LG", model: "WM4000HWA", type: "Front Load", volume: "4.5 ft³", energy_kwh: "105"},
            {brand: "Samsung", model: "WF45R6100AP", type: "Front Load", volume: "4.5 ft³", energy_kwh: "95"},
            {brand: "Electrolux", model: "EFLS627UTT", type: "Front Load", volume: "4.4 ft³", energy_kwh: "85"},
            {brand: "Maytag", model: "MHW8630HC", type: "Front Load", volume: "5.0 ft³", energy_kwh: "120"},
            {brand: "GE", model: "GFW850SPNRS", type: "Front Load", volume: "5.0 ft³", energy_kwh: "158"},
            {brand: "Whirlpool", model: "WFW9620HC", type: "Front Load", volume: "5.0 ft³", energy_kwh: "135"},
            {brand: "Bosch", model: "WAW285H2UC", type: "Compact Front Load", volume: "2.2 ft³", energy_kwh: "84"},
            {brand: "Miele", model: "WWH860", type: "Compact Front Load", volume: "2.2 ft³", energy_kwh: "90"}
        ],
        fridges: [
            {brand: "Samsung", model: "RF28R7351SR", type: "French Door", volume: "27.7", energy_kwh: "711"},
            {brand: "LG", model: "LFXS26973D", type: "French Door", volume: "26.2", energy_kwh: "708"},
            {brand: "Whirlpool", model: "WRX735SDHZ", type: "French Door", volume: "24.5", energy_kwh: "685"},
            {brand: "GE Profile", model: "PFE28KYNFS", type: "French Door", volume: "27.7", energy_kwh: "724"},
            {brand: "Bosch", model: "B36CT80SNS", type: "French Door", volume: "21.0", energy_kwh: "570"},
            {brand: "Frigidaire", model: "FRFS2823AS", type: "French Door", volume: "27.8", energy_kwh: "725"},
            {brand: "KitchenAid", model: "KRFC300ESS", type: "French Door", volume: "20.0", energy_kwh: "618"},
            {brand: "Hisense", model: "HRF266N6CSE", type: "French Door", volume: "26.6", energy_kwh: "710"}
        ]
    };

    // --- API Data Fetching ---
    async function fetchAppliances(category) {
        const grid = document.getElementById("applianceGrid");
        const badge = document.getElementById("currentCategoryBadge");
        
        // Update UI
        badge.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        grid.innerHTML = `<div class="loading-spinner" id="gridLoading"></div>`;

        let url = "https://data.energystar.gov/resource/p5st-her9.json?$limit=8";
        if (category === "dishwashers") url = "https://data.energystar.gov/resource/n42t-v33d.json?$limit=8";
        else if (category === "washers") url = "https://data.energystar.gov/resource/bghd-e2wu.json?$limit=8";

        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();
            
            const appliances = data.map(item => ({
                brand: item.brand_name || "Unknown Brand",
                model: item.model_number || "Unknown Model",
                type: item.product_class || category.charAt(0).toUpperCase() + category.slice(1),
                volume: item.total_volume_ft3 || item.water_use_gallons_cycle || "N/A",
                energy_kwh: item.energy_use_kwh_year_kwh_yr || item.estimated_annual_energy_use_kwh_yr || "N/A"
            }));

            if (!appliances.length) throw new Error("Empty data returned");
            renderGrid(appliances);

        } catch (e) {
            console.error("EPA API failed, falling back:", e);
            renderGrid(fallbackData[category] || fallbackData.fridges);
        }
    }

    function renderGrid(appliances) {
        const grid = document.getElementById("applianceGrid");
        grid.innerHTML = "";

        appliances.forEach(app => {
            const card = document.createElement("div");
            card.className = "appliance-card";
            let kwh = parseFloat(app.energy_kwh);
            kwh = isNaN(kwh) ? app.energy_kwh : kwh.toFixed(0);
            card.innerHTML = `
                <div class="card-brand">${app.brand}</div>
                <div class="card-model">${app.model}</div>
                <div class="card-stats">
                    <div class="stat-val">Pwr/Water: <span>${kwh} /yr</span></div>
                    <div class="stat-val">Cap: <span>${app.volume}</span></div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    // --- Tab Listeners ---
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            // Remove active from all
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            // Add active to clicked
            e.target.classList.add("active");
            
            // Fetch category
            currentCategory = e.target.getAttribute("data-cat");
            fetchAppliances(currentCategory);
        });
    });

    // --- Chat Logic ---
    const chatInput = document.getElementById("chatInput");
    const sendBtn = document.getElementById("sendBtn");
    const chatWindow = document.getElementById("chatWindow");

    async function sendMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        // Append UI
        appendMessage("user", text);
        chatInput.value = "";
        
        // Show typing indicator
        const typingId = appendTypingIndicator();

        try {
            const contents = chatHistory.map(msg => ({
                role: msg.role === "user" ? "user" : "model",
                parts: [{ text: msg.text }]
            }));
            contents.push({ role: "user", parts: [{ text: text }] });

            const payload = {
                systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
                contents: contents,
                generationConfig: { temperature: 0.7 }
            };

            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error?.message || "API Error");
            }
            
            const data = await res.json();
            const responseText = data.candidates[0].content.parts[0].text;
            
            // Remove typing indicator 
            removeElement(typingId);
            
            // Parse & display
            const parsedHtml = marked.parse(responseText);
            appendMessage("ai", parsedHtml, true);
            
            // Add to session memory so the AI remembers this next time!
            chatHistory.push({ role: "user", text: text });
            chatHistory.push({ role: "model", text: responseText });

            // Keep memory reasonably sized to prevent massive payloads
            if (chatHistory.length > 10) chatHistory = chatHistory.slice(chatHistory.length - 10);

        } catch (e) {
            removeElement(typingId);
            appendMessage("ai", "I'm currently unable to process your request. Please verify your connection or API configuration.");
            console.error(e);
        }
    }

    function appendMessage(sender, content, isHtml = false) {
        const msgDiv = document.createElement("div");
        msgDiv.className = `message ${sender}-message`;
        
        const avatar = document.createElement("div");
        avatar.className = "avatar";
        if (sender === "user") {
            avatar.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
        } else {
            avatar.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>`;
        }

        const bubble = document.createElement("div");
        bubble.className = "bubble";
        
        if (isHtml) {
            bubble.innerHTML = content;
        } else {
            bubble.textContent = content;
        }

        msgDiv.appendChild(avatar);
        msgDiv.appendChild(bubble);
        chatWindow.appendChild(msgDiv);
        
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function appendTypingIndicator() {
        const id = "typing-" + Date.now();
        const msgDiv = document.createElement("div");
        msgDiv.className = `message ai-message`;
        msgDiv.id = id;
        
        const avatar = document.createElement("div");
        avatar.className = "avatar";
        avatar.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>`;

        const bubble = document.createElement("div");
        bubble.className = "bubble";
        bubble.innerHTML = `<span style="font-style: italic; opacity: 0.7; color: var(--text-secondary);">Typing...</span>`;

        msgDiv.appendChild(avatar);
        msgDiv.appendChild(bubble);
        chatWindow.appendChild(msgDiv);
        chatWindow.scrollTop = chatWindow.scrollHeight;
        
        return id;
    }

    function removeElement(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    // Event Listeners
    sendBtn.addEventListener("click", sendMessage);
    chatInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") sendMessage();
    });

    // Init First Load
    fetchAppliances("fridges");
});
