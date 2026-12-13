# System Architecture — Product Bundle Propensity Modeler

```mermaid
flowchart LR
    U["Customer / Admin Browser (React + Vite + Tailwind + Recharts)"]
    API["Node.js + Express REST API (:5000)"]
    DB[("MongoDB (:27017)")]
    ML["Python FastAPI ML & RAG Service (:8000)"]
    DATA["Raw / Processed / Exploration Data"]
    FP["MLxtend FP-Growth & Rules"]
    LR["Scikit-Learn Linear Regression"]
    FAISS["FAISS Vector Store + RAG / LLM"]

    U <-->|"REST + JWT"| API
    API <-->|"Mongoose ODM"| DB
    API <-->|"HTTP + JSON / Multipart"| ML
    ML --> DATA
    ML --> FP
    FP --> LR
    ML --> FAISS
```

## Service Responsibilities
1. **React Frontend (`client/`, port 5173):** E-commerce storefront, product catalog, interactive bundle selection with checkboxes, RAG explanation drawer, Generative AI shopping assistant, checkout/order tracking, and Admin Operations Console.
2. **Express Backend (`server/`, port 5000):** JWT authentication, bcrypt password hashing, Mongoose persistence for 12 models, cart & order lifecycle, file uploads, and ML service orchestration.
3. **Python FastAPI ML Service (`ml_service/`, port 8000):** Automatic schema mapping, EDA plot/report generation, transaction cleaning, FP-Growth association rule mining, leak-free Linear Regression revenue prediction, and FAISS RAG retrieval & explanation generation.
