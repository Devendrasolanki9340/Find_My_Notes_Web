# System Architecture, Database Design & UML Diagrams

## 1. Three-Tier Architecture
- **Presentation Tier:** React + Tailwind CSS responsive interface (`01_Frontend_App`).
- **Application Tier:** Node.js + Express REST API with JWT authentication and Multer PDF upload validation (`02_Backend_and_Database`).
- **Data Tier:** Relational database (`users`, `notes`, `bookmarks`) + local PDF file storage (`uploads/`).

## 2. Data Dictionary
### Table: `users`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | INTEGER | PRIMARY KEY | Unique user identifier |
| `full_name` | VARCHAR(120) | NOT NULL | Student or faculty full name |
| `email` | VARCHAR(150) | UNIQUE, NOT NULL | Login email address |
| `password_hash` | VARCHAR(255) | NOT NULL | Salted bcrypt password hash |
| `enrollment_no` | VARCHAR(40) | NULLABLE | RGPV enrollment number |
| `role` | VARCHAR(20) | DEFAULT 'STUDENT' | `STUDENT` or `ADMIN` |
| `branch` | VARCHAR(60) | NULLABLE | Engineering branch (IT, CSE, etc.) |
| `semester` | INTEGER | NULLABLE | Current semester (1–8) |

### Table: `notes`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `note_id` | INTEGER | PRIMARY KEY | Unique note identifier |
| `title` | VARCHAR(200) | NOT NULL | Descriptive document title |
| `branch` | VARCHAR(60) | NOT NULL | Target engineering branch |
| `semester` | INTEGER | NOT NULL | Target semester (1–8) |
| `subject` | VARCHAR(120) | NOT NULL | Subject name |
| `unit_no` | INTEGER | NOT NULL | Syllabus unit (1–5) |
| `category` | VARCHAR(60) | NOT NULL | Handwritten, Faculty, University, or PYQs |
| `file_name` | VARCHAR(255) | NOT NULL | Original uploaded PDF filename |
| `file_size_bytes` | INTEGER | NOT NULL | Size in bytes (max 10 MB) |
| `status` | VARCHAR(20) | DEFAULT 'APPROVED' | `PENDING`, `APPROVED`, or `REJECTED` |
| `uploaded_by` | INTEGER | FOREIGN KEY | References `users(user_id)` |

## 3. E-R Diagram (Mermaid)
```mermaid
erDiagram
    USERS ||--o{ NOTES : uploads
    USERS ||--o{ BOOKMARKS : saves
    NOTES ||--o{ BOOKMARKS : bookmarked_in
```

## 4. Use Case & Activity Flow
- **Student Actor:** Register -> Login -> Browse/Filter Notes -> Preview/Download PDF -> Bookmark -> Upload PDF -> Edit/Delete Own Uploads.
- **Admin Actor:** Login -> View Platform Metrics -> Inspect Pending/Approved Notes -> Approve or Delete Notes.
