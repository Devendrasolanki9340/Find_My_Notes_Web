# Software Requirement Specification (SRS) & Feasibility Analysis
**Project Title:** Find My Notes – A Student Notes Sharing Website  
**Institution:** Jawaharlal Institute of Technology (JIT), Borawan  

## 1. Problem Definition
Engineering students often rely on scattered messaging groups, unorganized drives, and unverified photocopies to find semester notes and previous year question papers (PYQs). Searching for unit-specific RGPV study materials wastes preparation time.

## 2. Proposed System
**Find My Notes** is a centralized, responsive web portal structured around the B.Tech academic hierarchy (**Branch → Semester → Subject → Category → Unit**). Students can register, upload validated PDF notes, preview documents directly in the browser, download materials, bookmark key files, and manage their submissions, while administrators moderate content.

## 3. Functional Requirements
1. **Authentication & Authorization:** Student registration, secure login, role-based access (`STUDENT` vs `ADMIN`).
2. **Hierarchical Discovery & Search:** Filter by Branch, Semester (1–8), Subject, Category (Handwritten Notes, Faculty Notes, University Notes, PYQs), and Unit (1–5), combined with keyword search and sorting.
3. **PDF Upload & Validation:** Accept `.pdf` files up to 10 MB with mandatory academic metadata.
4. **In-App Preview & Download:** Embedded split-pane PDF viewer displaying document pages alongside metadata and direct download.
5. **Library & Moderation:** Personal upload editing/deletion, bookmarking, and Admin approval/removal controls.

## 4. Non-Functional Requirements
- **Usability:** Clean educational interface accessible on mobile, tablet, and desktop screens.
- **Security:** Password hashing (`bcryptjs`), token-based API authorization (`JWT`), MIME-type and file-size validation.
- **Reliability:** Persistent relational storage (SQLite/MySQL) on the backend and IndexedDB/LocalStorage support on the client.

## 5. Feasibility Analysis
- **Technical Feasibility:** Built on standard React, Node.js, Express, and SQLite/MySQL technologies supported on standard student laptops.
- **Economic Feasibility:** Uses open-source libraries and zero licensing fees.
- **Operational Feasibility:** Intuitive academic filtering aligned directly with RGPV syllabus structures.
