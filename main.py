from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import requests
import os
from llm_service import generate_appliance_response

app = FastAPI(title="AI Home Appliance Recommender")

from typing import Optional, List, Dict

# Data model for the chatbot payload
class ChatRequest(BaseModel):
    query: str
    history: Optional[List[Dict[str, str]]] = []

class ChatResponse(BaseModel):
    response: str

# API Endpoint to fetch Energy Star Top Appliances from the public SODA API
@app.get("/api/appliances")
def get_energy_star_appliances(category: str = "fridges"):
    """
    Fetches live data from the EPA ENERGY STAR API based on category.
    Includes solid fallbacks to protect the frontend layout.
    """
    try:
        if category == "fridges":
            url = "https://data.energystar.gov/resource/p5st-her9.json?$limit=8"
        elif category == "dishwashers":
            url = "https://data.energystar.gov/resource/n42t-v33d.json?$limit=8"
        elif category == "washers":
            url = "https://data.energystar.gov/resource/bghd-e2wu.json?$limit=8"
        else:
            url = "https://data.energystar.gov/resource/p5st-her9.json?$limit=8"

        response = requests.get(url, timeout=3)
        response.raise_for_status()
        data = response.json()
        
        appliances = []
        for item in data:
            appliances.append({
                "brand": item.get("brand_name", "Unknown Brand"),
                "model": item.get("model_number", "Unknown Model"),
                "type": item.get("product_class", category.capitalize()),
                "volume": item.get("total_volume_ft3", item.get("water_use_gallons_cycle", "N/A")),
                "energy_kwh": item.get("energy_use_kwh_year_kwh_yr", item.get("estimated_annual_energy_use_kwh_yr", "N/A")),
                "features": item.get("defrost_type", item.get("heater_type", ""))
            })
        if not appliances:
            raise ValueError("Empty data returned")
            
        return {"appliances": appliances}
    except Exception as e:
        print(f"EPA API failed for {category}: {e}. Falling back to default list.")
        # Specific fallbacks per category
        if category == "dishwashers":
            fallback = [
                {"brand": "Bosch", "model": "SHPM65Z55N", "type": "Built-In", "volume": "2.9 gal/cycle", "energy_kwh": "269"},
                {"brand": "Miele", "model": "G 7106 SCU", "type": "Built-In", "volume": "2.2 gal/cycle", "energy_kwh": "230"},
                {"brand": "KitchenAid", "model": "KDTE204KPS", "type": "Built-In", "volume": "3.5 gal/cycle", "energy_kwh": "270"},
                {"brand": "LG", "model": "LDFN4542S", "type": "Built-In", "volume": "2.9 gal/cycle", "energy_kwh": "258"},
                {"brand": "Whirlpool", "model": "WDT730PAHZ", "type": "Built-In", "volume": "3.5 gal/cycle", "energy_kwh": "270"},
                {"brand": "Samsung", "model": "DW80R5060US", "type": "Built-In", "volume": "3.2 gal/cycle", "energy_kwh": "265"},
                {"brand": "GE Profile", "model": "PDT715SYNFS", "type": "Built-In", "volume": "3.2 gal/cycle", "energy_kwh": "240"},
                {"brand": "Beko", "model": "DUT25401X", "type": "Built-In", "volume": "2.4 gal/cycle", "energy_kwh": "234"}
            ]
        elif category == "washers":
            fallback = [
                {"brand": "LG", "model": "WM4000HWA", "type": "Front Load", "volume": "4.5 ft³", "energy_kwh": "105"},
                {"brand": "Samsung", "model": "WF45R6100AP", "type": "Front Load", "volume": "4.5 ft³", "energy_kwh": "95"},
                {"brand": "Electrolux", "model": "EFLS627UTT", "type": "Front Load", "volume": "4.4 ft³", "energy_kwh": "85"},
                {"brand": "Maytag", "model": "MHW8630HC", "type": "Front Load", "volume": "5.0 ft³", "energy_kwh": "120"},
                {"brand": "GE", "model": "GFW850SPNRS", "type": "Front Load", "volume": "5.0 ft³", "energy_kwh": "158"},
                {"brand": "Whirlpool", "model": "WFW9620HC", "type": "Front Load", "volume": "5.0 ft³", "energy_kwh": "135"},
                {"brand": "Bosch", "model": "WAW285H2UC", "type": "Compact Front Load", "volume": "2.2 ft³", "energy_kwh": "84"},
                {"brand": "Miele", "model": "WWH860", "type": "Compact Front Load", "volume": "2.2 ft³", "energy_kwh": "90"}
            ]
        else: # fridges
            fallback = [
                {"brand": "Samsung", "model": "RF28R7351SR", "type": "French Door", "volume": "27.7", "energy_kwh": "711"},
                {"brand": "LG", "model": "LFXS26973D", "type": "French Door", "volume": "26.2", "energy_kwh": "708"},
                {"brand": "Whirlpool", "model": "WRX735SDHZ", "type": "French Door", "volume": "24.5", "energy_kwh": "685"},
                {"brand": "GE Profile", "model": "PFE28KYNFS", "type": "French Door", "volume": "27.7", "energy_kwh": "724"},
                {"brand": "Bosch", "model": "B36CT80SNS", "type": "French Door", "volume": "21.0", "energy_kwh": "570"},
                {"brand": "Frigidaire", "model": "FRFS2823AS", "type": "French Door", "volume": "27.8", "energy_kwh": "725"},
                {"brand": "KitchenAid", "model": "KRFC300ESS", "type": "French Door", "volume": "20.0", "energy_kwh": "618"},
                {"brand": "Hisense", "model": "HRF266N6CSE", "type": "French Door", "volume": "26.6", "energy_kwh": "710"}
            ]
        return {"appliances": fallback}

# API Endpoint to interact with the Gemini AI
@app.post("/api/chat", response_model=ChatResponse)
def chat_with_ai(request: ChatRequest):
    """
    Receives a user query and returns a response from the domain-restricted AI.
    """
    if not request.query:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
        
    ai_text = generate_appliance_response(request.query, request.history)
    return ChatResponse(response=ai_text)

# Mount the static directory to serve HTML, CSS, JS
app.mount("/static", StaticFiles(directory="static"), name="static")

# Serve the index.html on the root path
@app.get("/")
def serve_index():
    return FileResponse("static/index.html")
    
if __name__ == "__main__":
    import uvicorn
    # Start the local server
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
