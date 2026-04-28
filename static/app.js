document.addEventListener("DOMContentLoaded", () => {
    
    let currentCategory = "fridges";
    let chatHistory = []; // Unified memory state

    // --- API Data Fetching ---
    async function fetchAppliances(category) {
        const grid = document.getElementById("applianceGrid");
        const badge = document.getElementById("currentCategoryBadge");
        
        // Update UI
        badge.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        grid.innerHTML = `<div class="loading-spinner" id="gridLoading"></div>`;

        try {
            const res = await fetch(`/api/appliances?category=${category}`);
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();
            
            grid.innerHTML = "";

            data.appliances.forEach(app => {
                const card = document.createElement("div");
                card.className = "appliance-card";
                card.innerHTML = `
                    <div class="card-brand">${app.brand}</div>
                    <div class="card-model">${app.model}</div>
                    <div class="card-stats">
                        <div class="stat-val">Pwr/Water: <span>${parseFloat(app.energy_kwh).toFixed(0)} /yr</span></div>
                        <div class="stat-val">Cap: <span>${app.volume}</span></div>
                    </div>
                `;
                grid.appendChild(card);
            });

        } catch (e) {
            grid.innerHTML = `<div style="text-align:center; color: var(--text-secondary); padding: 2rem; border: 1px solid var(--border-color); border-radius: 12px; margin: 1rem;">Unable to connect to the appliance catalog. Please try again.</div>`;
            console.error(e);
        }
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
            // Fetch AI Response (sending stateless memory context)
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    query: text,
                    history: chatHistory 
                })
            });

            if (!res.ok) throw new Error("API Error");
            const data = await res.json();
            
            // Remove typing indicator 
            removeElement(typingId);
            
            // Parse & display
            const parsedHtml = marked.parse(data.response);
            appendMessage("ai", parsedHtml, true);
            
            // Add to session memory so the AI remembers this next time!
            chatHistory.push({ role: "user", text: text });
            chatHistory.push({ role: "model", text: data.response });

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
