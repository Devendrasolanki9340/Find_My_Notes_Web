# Installation, Execution & Testing Documentation

## 1. Running the Frontend Application (`01_Frontend_App`)
```bash
cd 01_Frontend_App
npm install
npm run dev
```
Open the local Vite URL (typically `http://localhost:5173`). You can register a new student account or click **Demo Student Login** / **Demo Admin Login** for immediate evaluation.

## 2. Running the Backend API Server (`02_Backend_and_Database`)
```bash
cd 02_Backend_and_Database
npm install
npm start
```
The Express server initializes `find_my_notes.db` automatically from `schema.sql` and listens on `http://localhost:5000`.

## 3. Functional Test Cases
| Test ID | Module | Test Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| TC-01 | Authentication | Register new student with valid details | Account created and session started | Verified |
| TC-02 | Discovery | Filter by Branch `IT`, Sem `5`, Category `PYQs` | Only matching approved notes displayed | Verified |
| TC-03 | Upload Validation | Attempt to upload non-PDF or >10 MB file | Upload rejected with clear error message | Verified |
| TC-04 | PDF Upload & View | Upload valid `.pdf` and click Preview PDF | File saved and rendered inside split-pane viewer | Verified |
| TC-05 | Download | Click Download PDF on any note card | Valid `.pdf` file downloads to device | Verified |
| TC-06 | Admin Moderation | Login as Admin and approve/delete a note | Status updates immediately across portal | Verified |
