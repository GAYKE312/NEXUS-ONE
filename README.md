# NEXUS ONE — Enterprise Resource Planning (ERP) & AI Copilot Suite



**NEXUS ONE** is a full-stack enterprise operations platform built to unify **Organizations, Workforce Management, Real-Time Attendance, Projects, CRM, Finance, Analytics, and AI Copilot** into a single role-based web application.



---



## Architecture & Tech Stack



### Frontend (`apps/web`)

- **Framework:** React 19 + TypeScript + Vite

- **UI & Icons:** Custom Responsive Enterprise Dashboard, Lucide React

- **State & Auth:** Stateless JWT session management with Role-Based UI rendering (`ADMIN`, `HR`, `VIEWER`)



### Backend (`apps/backend`)

- **Framework:** Java 21 + Spring Boot 3.5.7

- **Security:** Spring Security + Stateless JWT Authentication + BCrypt Password Hashing + Method/HTTP-Verb RBAC

- **Data Layer:** Spring Data JPA + JDBC Template (Multi-Database Support) + MySQL

- **API Documentation:** OpenAPI 3 / Swagger UI (`/swagger-ui.html`)

- **Deployment:** Linux `systemd` background service (`nexus-backend.service`)



---



## Core Modules



1. **Command Center Dashboard:** Real-time metrics across organizations, workforce, daily check-ins, active projects, CRM leads, and net finance balance.

2. **Organizations Management:** Full CRUD, industry/city filtering, team size tracking, and partner/active status management.

3. **Employees & Company Workforce:** Core employee directory plus multi-company workforce table with sorting, pagination, multi-criteria filtering, and CSV export.

4. **Attendance Management:** Daily employee check-in/check-out tracking with duplicate-entry prevention and monthly attendance queries.

5. **Projects, CRM & Finance:** End-to-end project tracking, customer lead pipeline (`LEAD` to `WON`), and income/expense financial ledger.

6. **AI Copilot & Analytics:** Built-in AI assistant interface and business performance analytics.

7. **Notifications & Account Settings:** Real-time activity feed with unread counters, profile management, and secure password updates.



---



## Quick Start



### 1. Backend Setup (Spring Boot)

```bash

cd apps/backend

mvn clean package -DskipTests

java -jar target/nexus-one-backend-1.0.0.jar

```

- **API Base URL:** `http://localhost:8080`

- **Swagger API Docs:** `http://localhost:8080/swagger-ui.html`



### 2. Frontend Setup (React + Vite)

```bash

cd apps/web

npm install

npm run dev

```

- **Web App URL:** `http://localhost:5173`



---



## Author

**Hemant Gayake**  

Email: `hemantgayake@gmail.com`



