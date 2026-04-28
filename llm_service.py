import os
import time
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize the GenAI Client
# NOTE: To run this, you must have GEMINI_API_KEY set in your environment
try:
    client = genai.Client()
except Exception as e:
    print(f"Warning: Could not initialize Gemini GenAI client. Ensure GEMINI_API_KEY is set. Error: {e}")
    client = None

# A strict system prompt restricting the model to only discuss home appliances, but with a human-like tone.
SYSTEM_INSTRUCTION = """
You are an AI Home Appliance Recommender.
Your primary goal is to suggest and discuss energy-efficient home appliances.
However, you MUST act very human-like, conversational, and natural.
Adhere to the following rules:
1. ONLY discuss topics related to home appliances (e.g., refrigerators, washers, dryers, dishwashers, air conditioners, heaters, ev chargers) and their energy efficiency / energy savings.
2. If the user asks a question entirely unrelated to home appliances, politely decline to answer in a friendly, conversational way (e.g., "I wish I could help with that, but I'm basically a total nerd for home appliances and that's all I know!").
3. Recommend ENERGY STAR appliances or highlight energy-saving features whenever possible.
4. Keep your responses totally conversational. Speak like a real person. Use natural filler words occasionally ("hmm", "let me think", "honestly", "well"), show enthusiasm, and avoid sounding like a robotic encyclopedia. You can use standard formatting if listing many features, but embed them in nice conversation.
"""

def generate_appliance_response(user_query: str, history: list = None) -> str:
    """
    Sends the user query along with conversation history to the Gemini model.
    """
    if not client:
        return "I'm currently offline as my API key is missing. Please set the GEMINI_API_KEY in the server environment!"

    try:
        contents_list = []
        
        # Hydrate the model context from the frontend history
        if history:
            for msg in history:
                role = "user" if msg.get("role") == "user" else "model"
                contents_list.append(
                    types.Content(
                        role=role, 
                        parts=[types.Part.from_text(text=msg.get("text", ""))]
                    )
                )
                
        # Append the new user query
        contents_list.append(
            types.Content(
                role="user", 
                parts=[types.Part.from_text(text=user_query)]
            )
        )

        max_retries = 3
        for attempt in range(max_retries):
            try:
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=contents_list,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        temperature=0.7, # Increased for more natural, human-like variability
                    ),
                )
                return response.text
            except Exception as inner_e:
                # Retrying for 503 Unavailable and other temporary API issues
                if attempt < max_retries - 1:
                    time.sleep(2 ** attempt)
                    continue
                else:
                    return f"Sorry, the AI is quite busy right now and I couldn't reach it after a few tries. Please try again in a moment! (Error: {inner_e})"
    except Exception as e:
        return f"Sorry, I encountered an error while processing your request: {e}"
