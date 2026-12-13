from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr

app = FastAPI(title="Form Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class FormData(BaseModel):
    name: str
    email: EmailStr
    age: int
    message: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/submit")
def submit(data: FormData):
    return {"status": "success", "data": data.model_dump()}
