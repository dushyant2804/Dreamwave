from pydantic import BaseModel, EmailStr, Field

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class SaveRequest(BaseModel):
    save_name: str = Field(default="My Story", max_length=100)
    payload: dict

class MemoryCreate(BaseModel):
    character_id: str = Field(min_length=1, max_length=80)
    memory_type: str = Field(default="event", max_length=40)
    content: str = Field(min_length=1, max_length=2000)
