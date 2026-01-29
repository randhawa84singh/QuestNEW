# QuestAI - Raspberry Pi Deployment Protocol

QuestAI is a local-first, AI-enhanced learning platform designed for edge devices.

## 1. Prerequisites (Raspberry Pi)
Ensure you have Python 3 and Node.js installed on your Raspberry Pi.
```bash
sudo apt update
sudo apt install python3-pip nodejs npm
```

## 2. Install Dependencies

**Backend (Python):**
```bash
pip3 install -r requirements.txt
```

**Frontend (Node.js):**
```bash
npm install
```

## 3. Setup Local AI (Ollama)
You must have Ollama installed on the device accessing the website (the Client), OR if accessing from the Pi itself, install on the Pi.

1.  **Install Ollama:** [https://ollama.com](https://ollama.com)
2.  **Pull the Model:**
    ```bash
    ollama pull llama3
    ```
3.  **Configure CORS:**
    To allow the web app to talk to Ollama, you must set the `OLLAMA_ORIGINS` environment variable.
    