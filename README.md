# Behavioural Anomaly Detection in a Logistics Management System (RC-ABAC + Isolation Forest)

An Isolation-Forest-based **Logistics Management System (LMS)** that embeds **Role-Centric Attribute-Based Access Control (RC-ABAC)** and continuous post-authentication behavioural telemetry to detect internal privilege abuse (the *"bored but curious employee"*) in real time without disrupting routine logistics operations.

---

## Table of Contents
- [Overview & Problem Statement](#overview--problem-statement)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [9-Feature Session Vector & Scoring Pipeline](#9-feature-session-vector--scoring-pipeline)
- [Model Training & Evaluation Metrics](#model-training--evaluation-metrics)
- [Local Setup & Installation](#local-setup--installation)
- [Running the System](#running-the-system)
- [Demo Accounts & Testing Workflow](#demo-accounts--testing-workflow)
- [System Limitations](#system-limitations)

---

## Overview & Problem Statement

Traditional static authorization frameworks such as **Role-Based Access Control (RBAC)** verify user identity at login but remain blind to user behaviour and operational context afterward. In logistics environments, an authenticated insider can exploit legitimate credentials to browse high-value cargo or stock records outside their assigned **Area of Responsibility (AOR)** or outside standard working hours (`07:00–18:00 EAT`). Meanwhile, legacy rule-based SIEM tools rely on static thresholds that produce false-positive rates of up to **12.9%**, causing severe administrator alert fatigue.

This platform implements a **Zero Trust, soft-boundary RC-ABAC architecture** paired with an unsupervised **Isolation Forest** microservice:
* **Non-Disruptive Telemetry:** Out-of-scope or cross-role requests are permitted at the edge by `RcAbacGuard` while quietly flagging context violations (`is_outside_assigned_aor`, `is_outside_working_hours`, `is_curious_behavior`).
* **Real-Time Scoring & Triage:** Session logs are aggregated into a **9-dimensional numerical session vector**, scored asynchronously via FastAPI (`0–100` empirical percentile scale), and pushed over **Socket.IO** to an explainable Administrator Security Dashboard.
* **Human-in-the-Loop Containment:** Administrators inspect the exact triggering independent variables (*Request Frequency*, *Temporal Window*, *AOR Match*) and can either **Adjust User AOR**, **Dismiss Alert**, or **Revoke Session** (forcing an immediate `401` lockout logged in `admin_action_log`).

---

## System Architecture

```text
+-----------------------------------------------------------------------+
|                         CLIENT TIER (Vue.js 3)                        |
|  - Operational Modules: Cargo Dispatch & Warehouse Inventory          |
|  - Admin Security Dashboard (Live Socket.IO Feed & Detail Modal)      |
+-----------------------------------+-----------------------------------+
                                    | HTTPS REST (JWT Bearer) + Socket.IO
                                    v
+-----------------------------------------------------------------------+
|                     APPLICATION TIER (NestJS v10)                     |
|  - RcAbacGuard (Soft-boundary context & role evaluation)              |
|  - AuditInterceptor (Post-response telemetry & 9-feature aggregation) |
|  - Session Management (15-min idle timeout, 1-min client heartbeat)   |
+-------------------+-----------------------------------+---------------+
                    | Parameterized SQL (TypeORM)       | HTTP POST JSON
                    v                                   v
+-----------------------------------+   +-------------------------------+
|     DATA TIER (PostgreSQL 16)     |   |  AI MICROSERVICE (FastAPI)    |
|  - user, role, session            |   |  - POST /api/v1/score         |
|  - dispatch, inventory            |   |  - GET  /health               |
|  - audit_log, anomaly_score       |   |  - Isolation Forest (.joblib) |
|  - admin_action_log (RLS enabled) |   |  - Percentile Rank (0 - 100)  |
+-----------------------------------+   +-------------------------------+
```

---

## Technology Stack

| Layer | Technology | Version | Role |
| :--- | :--- | :--- | :--- |
| **Frontend** | Vue.js + Vite | `v3.4.19` | Reactive operational interfaces & zero-refresh Security Dashboard |
| **Backend API** | NestJS (Node.js) | `v10.3.2` (`Node v20.11.0`) | JWT authentication, `RcAbacGuard`, `AuditInterceptor`, Socket.IO gateway |
| **Database** | PostgreSQL | `v16.2` | ACID relational persistence, Row-Level Security (RLS), audit trail |
| **ML Microservice** | Python + FastAPI + Uvicorn | `Python 3.12.2` / `FastAPI v0.110.0` | Asynchronous `/api/v1/score` inference service |
| **ML Engine** | Scikit-learn + Pandas | `v1.4.1` | Unsupervised Isolation Forest (`n_estimators=300`, `contamination=0.005`) |

---

## Repository Structure

```text
Behavioural-Anomaly-Detection-IS-Project-II/
├── backend/              # NestJS REST API, RC-ABAC guards, AuditInterceptor & Socket.IO gateway
├── frontend/             # Vue.js 3 client (Cargo, Inventory, Admin Security Dashboard & Activity Log)
├── logistics-system/     # Python FastAPI scoring microservice & serialized model artifacts
├── training/             # Offline CMU CERT (r1 & r2) preprocessing & model training scripts
├── .env.example          # Environment variable template (secrets excluded via .gitignore)
└── README.md             # Project documentation & reproducibility guide
```

---

## 9-Feature Session Vector & Scoring Pipeline

After each HTTP response, the NestJS `AuditInterceptor` persists the event to `audit_log` and aggregates the active session's telemetry into a **9-dimensional numerical feature vector**:

1. `session_duration` — Elapsed session time in minutes (mathematically clamped to a minimum of `1.0` minute to prevent false-positive frequency spikes right after login).
2. `is_outside_working_hours` — Binary flag (`1` if request occurs outside `07:00–18:00 EAT`, else `0`).
3. `assigned_aor` — Encoded operational zone (`Nairobi West`, `Nairobi East`, `Nairobi Central`).
4. `frequency_per_minute` — Session request count divided by clamped `session_duration`.
5. `cargo_access_count` — Total requests targeting `/records/cargo` within the session.
6. `is_curious_behavior` — Binary flag (`1` if a user accesses resources outside their primary role scope or assigned AOR).
7. `role_Dispatcher` — One-hot encoded role indicator.
8. `role_Inventory_Manager` — One-hot encoded role indicator.
9. `role_Administrator` — One-hot encoded role indicator.

### Risk Score Calibration & Threshold Tiers
FastAPI inverts the Isolation Forest's raw `decision_function` output and computes an **empirical percentile rank (`0–100`)** against the 645,285-session training distribution:

| Risk Tier | Percentile Score Range | System Behaviour |
| :--- | :--- | :--- |
| **Low** | `< 75.0` | Suppressed from live dashboard alerts; logged silently in PostgreSQL. |
| **Medium** | `75.0 – 92.4` | Pushed via Socket.IO to the Administrator Dashboard (amber badge) for review. |
| **High** | `>= 92.5` | Highlighted in red on the live feed; triggers immediate high-priority triage. |

---

## Model Training & Evaluation Metrics

Because public logistics datasets labelling internal curiosity are unavailable, the model was trained offline on **Carnegie Mellon University (CMU) CERT Insider Threat Dataset** releases `r1` and `r2` (`645,285` engineered in-scope sessions) with job roles mapped to logistics personas and workstations mapped to Nairobi County AOR subnets.

### Offline Validation Results (CMU CERT `r1` & `r2` — `645,285` Sessions)
* **True Positives (TP):** `1` (Labelled insider campaign `ONS0995` placed strictly above the `92.5` High-risk cutoff)
* **False Negatives (FN):** `0`
* **True Negatives (TN):** `596,888`
* **False Positives (FP):** `48,396`

| Metric | Value | Notes |
| :--- | :--- | :--- |
| **Recall (Sensitivity)** | **100.00%** | Zero missed insider threats (`ONS0995` incident window captured in top percentile). |
| **Accuracy** | **92.5001%** | Evaluated across all 645,285 sessions. |
| **False-Positive Rate (FPR)** | **7.50%** | Significant reduction compared to the **12.9%** rule-based SIEM baseline. |
| **Precision / F1-Score** | `0.0021%` / `0.0041%` | Reflects extreme class imbalance (1 labelled campaign in 645,285 sessions). |

---

## Local Setup & Installation

### Prerequisites
* **Node.js** `v20.11.0+` and **npm**
* **Python** `3.12+` (`pip` and `venv`)
* **PostgreSQL** `16+` running locally

### 1. Clone the Repository & Configure Environment
```bash
git clone <repository-url>
cd Behavioural-Anomaly-Detection-IS-Project-II
cp .env.example .env
```
Update `.env` with your local PostgreSQL connection credentials, `JWT_SECRET`, and FastAPI URL (`http://localhost:8000`).

### 2. Start the Python FastAPI Scoring Microservice
Ensure the pre-trained model artifacts (`isolation_forest_model.joblib` and reference score distribution) are placed in `logistics-system/`.
```bash
cd logistics-system
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install fastapi uvicorn scikit-learn pandas joblib numpy
uvicorn main:app --port 8000 --reload
```
Verify the scoring engine is loaded:
```bash
curl http://localhost:8000/health
```

### 3. Start the NestJS Backend API
On first startup, TypeORM synchronizes the PostgreSQL schema and seeds the default roles, Nairobi AOR workstations, inventory items, and demo accounts.
```bash
cd ../backend
npm install
npm run start:dev
```
The REST API and Socket.IO gateway initialize on `http://localhost:3000`.

### 4. Start the Vue.js Frontend Client
```bash
cd ../frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Demo Accounts & Testing Workflow

All demo accounts share the password: `Password!`

| Email | Role | Assigned AOR | Default Landing Module |
| :--- | :--- | :--- | :--- |
| `admin@demo.ke` | Administrator | Nairobi Central | `/admin/dashboard` (Real-Time Security Feed) |
| `dispatcher@demo.ke` | Dispatcher | Nairobi West | `/cargo` (Cargo Dispatch & Trip Scheduling) |
| `inventory@demo.ke` | Inventory Manager | Nairobi West | `/inventory` (Warehouse Stock Management) |

### Reproducing an End-to-End Insider Anomaly Detection
1. **Monitor Feed:** Sign in as `admin@demo.ke` in Browser Window 1 to view the live Security Dashboard.
2. **Simulate Out-of-AOR Access:** In a separate incognito/browser window, sign in as `dispatcher@demo.ke` (`Assigned AOR: Nairobi West`) while selecting an unauthorized workstation (`PC-305 / Eastlands` or `PC-250 / Nairobi East`).
3. **Generate Telemetry:** Browse `/cargo` and update trip statuses. `RcAbacGuard` allows the workflow while logging `is_outside_assigned_aor = true` in PostgreSQL.
4. **Inspect & Revoke:** Watch the flagged session appear automatically on the Administrator's dashboard without a page refresh. Click **View Details** to inspect the red-highlighted variable breakdown and click **Revoke Session** with a written justification to immediately terminate the dispatcher's session (`401 Unauthorized`).

---

## System Limitations
* **Synthetic Baseline Calibration:** Thresholds (`75.0` and `92.5`) were calibrated on domain-mapped CMU CERT logs; production deployments should periodically retrain the Isolation Forest model on local organizational audit archives.
* **Single-Host Prototype Configuration:** The current build targets a local multi-process deployment (`localhost`) with user-selectable workstation context for demonstration purposes.
```

You can copy this directly into your repository's root `README.md`. Let me know if you want to adjust the GitHub clone URL or add a section on the offline Colab preprocessing scripts!