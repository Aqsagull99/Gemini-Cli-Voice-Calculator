from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
import uvicorn
import logging

logging.basicConfig(level=logging.INFO)

app = FastAPI()

@app.get("/api/calculate")
def calculate(query: str):
    logging.info(f"Received query: {query}")
    try:
        # A simple, insecure way to evaluate math expressions.
        # For a real-world application, a proper parser would be needed.
        result = eval(query)
        return {"result": result}
    except Exception as e:
        logging.error(f"Error evaluating query '{query}': {e}")
        return {"error": str(e)}

app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
