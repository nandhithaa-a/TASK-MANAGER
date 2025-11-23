TaskFlow: Minimal Aesthetic Task Manager

A complete, full-stack Task Manager application designed with a minimal, premium Muted Navy & Cream aesthetic. This project demonstrates seamless integration between a modern Python backend and a vanilla JavaScript frontend, focusing on efficient data handling and date-based organization.

Key Features:

1. Aesthetic UI: Clean, light, and modern interface using a Muted Navy & Cream color palette for a premium user experience.
2. Full CRUD Operations: Users can Create, Read, Update (Mark Complete), and Delete tasks.
3. Date-Based Filtering: Tasks can be filtered by status (All, Completed) and due date (Today, Upcoming, or via a Calendar Picker).
4. Data Persistence: Tasks are stored securely on the backend using a persistent JSON file (easily upgradeable to PostgreSQL/SQLite).

Tech Stack:

1. Backend API -> FastAPI (Python) 
2. Data Models -> Pydantic
3. Frontend UI -> HTML5 & CSS3 
4. Client-Side Logic -> Vanilla JavaScript (`fetch()` API) 
5. Cross-Origin -> FastAPI CORSMiddleware

Installation and Local Setup:

Prerequisites

1.  Python 3.8+
2.  VS Code (Recommended) with the Live Server extension.

Step 1: Clone the Repository

bash
git clone [YOUR_REPOSITORY_URL]
cd task_manager