import json
from typing import List, Optional
from pydantic import BaseModel, Field
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware 

# CONFIGURATION 

DATABASE_FILE = "database.json"

app = FastAPI(title="Minimal TaskFlow API", version="1.0.0")

# CORS Configuration (Required for Frontend Communication)
origins = [
    "http://localhost:5500", "http://127.0.0.1:5500", 
    "http://localhost:8080", "http://127.0.0.1:8080", 
    "null" # When opening index.html directly
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"],
)


# DATA MODEL (Pydantic) 

class Task(BaseModel):
    id: int = Field(..., description="The unique identifier of the task.")
    text: str = Field(..., description="The content of the task.", min_length=1)
    completed: bool = Field(default=False, description="Whether the task is completed.")
    # Crucial for date filtering
    due_date: Optional[str] = Field(None, description="The optional due date (YYYY-MM-DD).") 

class TaskCreate(BaseModel):
    text: str = Field(..., description="The content of the task.", min_length=1)
    due_date: Optional[str] = Field(None, description="The optional due date (YYYY-MM-DD).")

class TaskUpdate(BaseModel):
    text: Optional[str] = Field(None, description="The new content of the task.")
    completed: Optional[bool] = Field(None, description="The new completion status of the task.")
    due_date: Optional[str] = Field(None, description="The new optional due date (YYYY-MM-DD).")


# HELPER FUNCTIONS FOR JSON I/O

def read_db() -> List[Task]:
    """Reads all tasks from the local JSON database file."""
    try:
        with open(DATABASE_FILE, "r") as f:
            data = json.load(f)
            # Ensure compatibility with Pydantic models (handling missing due_date on old data)
            validated_tasks = []
            for t_data in data:
                if 'due_date' not in t_data: t_data['due_date'] = None
                validated_tasks.append(Task(**t_data))
            return validated_tasks
            
    except FileNotFoundError:
        return []
    except json.JSONDecodeError:
        print(f"Warning: {DATABASE_FILE} is empty or corrupt. Starting fresh.")
        return []

def write_db(tasks: List[Task]):
    """Writes the list of Task objects back to the JSON file."""
    data = [task.model_dump() for task in tasks] 
    with open(DATABASE_FILE, "w") as f:
        json.dump(data, f, indent=4)


# API ENDPOINTS (CRUD)

@app.get("/tasks", response_model=List[Task])
def read_tasks():
    """Reads and returns all tasks from the database."""
    return read_db()

@app.post("/tasks", response_model=Task, status_code=201)
def create_task(task: TaskCreate):
    """Creates a new task and adds it to the database."""
    tasks = read_db()
    
    new_id = 1
    if tasks:
        new_id = max(t.id for t in tasks) + 1
    
    new_task = Task(
        id=new_id, 
        text=task.text, 
        completed=False,
        due_date=task.due_date # Included
    )
    
    tasks.append(new_task)
    write_db(tasks)
    
    return new_task

@app.put("/tasks/{task_id}", response_model=Task)
def update_task(task_id: int, updated_data: TaskUpdate):
    """Updates an existing task by its ID."""
    tasks = read_db()
    
    try:
        task_index = next(i for i, t in enumerate(tasks) if t.id == task_id)
    except StopIteration:
        raise HTTPException(status_code=404, detail=f"Task with ID {task_id} not found")

    existing_task = tasks[task_index]
    update_data = updated_data.model_dump(exclude_unset=True) 
    updated_task = existing_task.model_copy(update=update_data)
    
    tasks[task_index] = updated_task
    write_db(tasks)

    return updated_task

@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    """Deletes a task by its ID."""
    tasks = read_db()
    
    tasks_before_delete = len(tasks)
    tasks = [t for t in tasks if t.id != task_id]
    
    if len(tasks) == tasks_before_delete:
        raise HTTPException(status_code=404, detail=f"Task with ID {task_id} not found")
        
    write_db(tasks)
    return